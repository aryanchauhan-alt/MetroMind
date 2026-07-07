import json
import paho.mqtt.client as mqtt
import networkx as nx
from typing import Optional
import asyncio
import time
from app.config import get_settings
from app.api.routes.websocket import manager
from app.services.graph_service import GraphService
import os
import ssl
from app.services.supabase_service import supabase_client
from app.services.analytics_service import analytics_service

class MQTTService:
    def __init__(self, graph: nx.MultiDiGraph):
        self.graph = graph
        try:
            self.loop = asyncio.get_running_loop()
        except RuntimeError:
            self.loop = None
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, "metromind_backend")
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.broker_host = os.getenv("MQTT_BROKER_URL", "localhost")
        self.broker_port = int(os.getenv("MQTT_PORT", 1883))
        self.mqtt_user = os.getenv("MQTT_USERNAME", "")
        self.mqtt_pass = os.getenv("MQTT_PASSWORD", "")
        
        if self.mqtt_user and self.mqtt_pass:
            self.client.username_pw_set(self.mqtt_user, self.mqtt_pass)
            self.client.tls_set(cert_reqs=ssl.CERT_NONE)
            self.client.tls_insecure_set(True)
        
        # Traffic Controller State
        self.intent = "NORMAL"
        self.current_phase = "A"
        self.last_phase_switch = time.time()
        self.running = False
        self.phase_duration = 10.0 # seconds
        self.last_servo_state = None # To prevent spamming ESP32
        
        # UCB Learning State
        self.ucb_state = {
            "Q": {"North": 0.0, "South": 0.0, "East": 0.0, "West": 0.0},
            "N": {"North": 0, "South": 0, "East": 0, "West": 0},
            "t": 0,
            "last_green_timestamp": {
                "North": time.time(), "South": time.time(),
                "East": time.time(), "West": time.time()
            },
            "history": [],
            "current_skyline": [],
            "current_dominated": [],
            "scores": {},
            "best_road": None,
            "phase_start_q": {}
        }
        
        # Teacher Demo Mode
        self.demo_mode = False

    def _update_ucb(self, road: str, reward: float):
        n = self.ucb_state["N"][road]
        q = self.ucb_state["Q"][road]
        # Incremental average
        self.ucb_state["N"][road] = n + 1
        self.ucb_state["Q"][road] = q + (1.0 / (n + 1)) * (reward - q)

    def start(self):
        try:
            self.client.connect(self.broker_host, self.broker_port, 60)
            self.client.loop_start()
            self.running = True
            print(f"MQTT Service started on {self.broker_host}:{self.broker_port}")
            if self.loop:
                self.loop.create_task(self.traffic_controller_loop())
        except Exception as e:
            print(f"MQTT connection failed: {e}")

    def stop(self):
        self.running = False
        self.client.loop_stop()
        self.client.disconnect()
        print("MQTT Service stopped")

    def on_connect(self, client, userdata, flags, reason_code, properties):
        print(f"MQTT Connected with code {reason_code}")
        client.subscribe("city/zoneA/#")
        client.subscribe("city/zoneB/#")
        client.subscribe("city/control/#")

    def on_message(self, client, userdata, msg):
        topic = msg.topic
        try:
            payload = json.loads(msg.payload.decode())
            if topic.endswith("/telemetry"):
                self.handle_telemetry(payload)
            elif topic == "metromind/junction01/web/control":
                self.handle_buttons(payload)
            elif topic == "city/control/buttons":
                self.handle_buttons(payload)
        except json.JSONDecodeError:
            print(f"Invalid JSON received on {topic}: {msg.payload.decode()}")
        except Exception as e:
            print(f"Error handling message on {topic}: {e}")

    def handle_buttons(self, payload: dict):
        btn_id = payload.get("button_id")
        state = payload.get("state")
        
        if state == "pressed":
            if btn_id == "BTN-EMERGENCY":
                self.intent = "EMERGENCY"
            elif btn_id == "BTN-CONGESTION":
                self.intent = "CONGESTION"
            elif btn_id == "BTN-DEMO":
                self.intent = "NORMAL" if self.intent == "INITIAL" else "INITIAL"
            elif btn_id == "BTN-SIMULATE":
                self.demo_mode = not self.demo_mode
                if self.demo_mode and self.intent == "INITIAL":
                    self.intent = "NORMAL" # Auto start routing so cars spawn
            
            self.broadcast_state()

    def handle_telemetry(self, payload: dict):
        # North = 2-5, West = 4-5, South = 8-5, East = 6-5
        sensor_edge_map = {
            "us1": "2-5", "ir1": "2-5",  # North
            "us2": "4-5", "ir2": "4-5",  # West
            "us3": "8-5", "ir3": "8-5",  # South
            "us4": "6-5", "ir4": "6-5",  # East
        }

        sensor_id = payload.get("sensor_id")
        value = payload.get("value")

        if not sensor_id or value is None:
            return
            
        print(f"Received telemetry from {sensor_id}: {value}")

        edge_id = sensor_edge_map.get(sensor_id)
        if not edge_id:
            return

        source, target = map(int, edge_id.split("-"))
        if not self.graph.has_edge(source, target):
            return

        edge_data = self.graph.edges[source, target, 0]

        if "us" in sensor_id:
            edge_data["queue_length"] = float(value)
        elif "ir" in sensor_id:
            # IR sensors typically output LOW (0) when obstacle is detected
            old_presence = edge_data.get("has_presence", False)
            new_presence = (int(value) == 0)
            edge_data["has_presence"] = new_presence
            if new_presence and not old_presence:
                edge_data["car_count"] = edge_data.get("car_count", 0) + 1

        # Advanced Congestion Logic
        q_len = edge_data.get("queue_length", 999)
        has_pres = edge_data.get("has_presence", False)
        
        if has_pres and q_len < 100:
            edge_data["congestion_level"] = "high"
            edge_data["status"] = "congested"
        elif has_pres:
            edge_data["congestion_level"] = "medium"
            edge_data["status"] = "normal"
        else:
            edge_data["congestion_level"] = "low"
            edge_data["status"] = "normal"

        self.broadcast_state()

    def broadcast_state(self):
        try:
            service = GraphService(self.graph)
            graph_data = service.get_graph_data(limit=100)
            data_dict = graph_data.model_dump() if hasattr(graph_data, 'model_dump') else graph_data.dict()
            
            payload = {
                "type": "ssot_update",
                "graph": data_dict,
                "intent": self.intent,
                "phase": self.current_phase,
                "demo_mode": self.demo_mode,
                "algorithm_metrics": {
                    "skyline": self.ucb_state["current_skyline"],
                    "dominated": self.ucb_state["current_dominated"],
                    "scores": self.ucb_state["scores"],
                    "best_road": self.ucb_state["best_road"],
                    "history": self.ucb_state["history"],
                    "t": self.ucb_state["t"]
                }
            }
            if self.loop:
                asyncio.run_coroutine_threadsafe(manager.broadcast(payload), self.loop)
            self.publish_twin_state()
                
            # Log to Supabase and Analytics
            try:
                edge_N = self.graph.edges[2, 5, 0] if self.graph.has_edge(2, 5) else {}
                edge_W = self.graph.edges[4, 5, 0] if self.graph.has_edge(4, 5) else {}
                edge_S = self.graph.edges[8, 5, 0] if self.graph.has_edge(8, 5) else {}
                edge_E = self.graph.edges[6, 5, 0] if self.graph.has_edge(6, 5) else {}

                supabase_client.log_live_state({
                    "north_ir": edge_N.get("has_presence", False),
                    "south_ir": edge_S.get("has_presence", False),
                    "east_ir": edge_E.get("has_presence", False),
                    "west_ir": edge_W.get("has_presence", False),
                    "north_distance": edge_N.get("queue_length", 0),
                    "south_distance": edge_S.get("queue_length", 0),
                    "east_distance": edge_E.get("queue_length", 0),
                    "west_distance": edge_W.get("queue_length", 0),
                    "north_density": edge_N.get("queue_length", 0),
                    "south_density": edge_S.get("queue_length", 0),
                    "east_density": edge_E.get("queue_length", 0),
                    "west_density": edge_W.get("queue_length", 0),
                    "active_phase": self.current_phase,
                    "emergency_mode": self.intent == "EMERGENCY",
                    "congestion_mode": self.intent == "CONGESTION"
                })

                analytics_service.update(self, self.graph, self.intent, self.current_phase)
            except Exception as e:
                print(f"Error logging to analytics: {e}")
                
        except Exception:
            pass

    def publish_twin_state(self):
        timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        
        def get_lane_data(lane_id, edge_data):
            congestion = edge_data.get("congestion_level", "LOW").upper()
            
            green = False
            if self.current_phase == "A" and lane_id in [1, 4]: green = True
            elif self.current_phase == "B" and lane_id in [2, 3]: green = True
            elif self.current_phase == "EMERGENCY" and lane_id in [1, 4]: green = True
            
            return {
                "presence": bool(edge_data.get("has_presence", False)),
                "distance": float(edge_data.get("queue_length", 50.0)),
                "congestion": congestion,
                "green": green,
                "car_count": edge_data.get("car_count", 0)
            }

        edge_N = self.graph.edges[2, 5, 0] if self.graph.has_edge(2, 5) else {}
        edge_E = self.graph.edges[6, 5, 0] if self.graph.has_edge(6, 5) else {}
        edge_W = self.graph.edges[4, 5, 0] if self.graph.has_edge(4, 5) else {}
        edge_S = self.graph.edges[8, 5, 0] if self.graph.has_edge(8, 5) else {}

        payload = {
            "timestamp": timestamp,
            "phase": "NS_GREEN" if self.current_phase == "A" else "EW_GREEN" if self.current_phase == "B" else self.current_phase,
            "algorithm": "WELSH_POWELL",
            "city_health_score": 91,
            "emergency_mode": self.current_phase == "EMERGENCY",
            "lane1": get_lane_data(1, edge_N), # North
            "lane2": get_lane_data(2, edge_E), # East
            "lane3": get_lane_data(3, edge_W), # West
            "lane4": get_lane_data(4, edge_S)  # South
        }
        
        self.client.publish("metromind/junction01/twin/state", json.dumps(payload))

    async def traffic_controller_loop(self):
        """Actively evaluates phases and pushes hardware states"""
        blink_state = False
        while self.running:
            try:
                now = time.time()
                blink_state = not blink_state
                
                edge_N = self.graph.edges[2, 5, 0] if self.graph.has_edge(2, 5) else {}
                edge_W = self.graph.edges[4, 5, 0] if self.graph.has_edge(4, 5) else {}
                edge_S = self.graph.edges[8, 5, 0] if self.graph.has_edge(8, 5) else {}
                edge_E = self.graph.edges[6, 5, 0] if self.graph.has_edge(6, 5) else {}

                # Clearance Logic: Reduce cars for active phase
                if self.current_phase == "A":
                    edge_N["car_count"] = max(0, edge_N.get("car_count", 0) - 0.25)
                    edge_S["car_count"] = max(0, edge_S.get("car_count", 0) - 0.25)
                elif self.current_phase == "B":
                    edge_E["car_count"] = max(0, edge_E.get("car_count", 0) - 0.25)
                    edge_W["car_count"] = max(0, edge_W.get("car_count", 0) - 0.25)

                # --- DEMO MODE GENERATOR ---
                if self.demo_mode:
                    import random
                    
                    for lane, phase in [(edge_N, "A"), (edge_S, "A"), (edge_E, "B"), (edge_W, "B")]:
                        # Randomly inject cars if not green
                        if self.current_phase != phase and random.random() < 0.15: # 15% chance per tick to add a car
                            lane["car_count"] = lane.get("car_count", 0) + 1
                            
                        count = lane.get("car_count", 0)
                        
                        # Set presence immediately when a car exists so it spawns in UI
                        lane["has_presence"] = count > 0
                        
                        # Target queue: If any cars exist, front car goes to 4cm. If empty, drops back to 40cm.
                        target_queue = 4.0 if count > 0 else 40.0
                        current_queue = lane.get("queue_length", 40.0)
                        
                        if current_queue > target_queue:
                            lane["queue_length"] = max(target_queue, current_queue - 1.5) # Drive forward to stop line
                        elif current_queue < target_queue:
                            lane["queue_length"] = min(target_queue, current_queue + 4.0) # Reset when empty
                        
                        lane["congestion_level"] = "high" if count > 3 else "medium" if count > 0 else "low"
                # ---------------------------
                
                if self.intent == "INITIAL":
                    self.current_phase = "INITIAL"
                    if self.last_servo_state != "open":
                        self.client.publish("city/control/servo", '{"servo-1":"open","servo-2":"open"}')
                        self.last_servo_state = "open"
                    
                    self.client.publish("city/control/buzzer", '{"status":"silent"}')
                    if blink_state: # Only update hardware once per second to reduce traffic
                        self.set_hardware_leds("INITIAL")
                    
                elif self.intent == "EMERGENCY":
                    self.current_phase = "EMERGENCY"
                    if self.last_servo_state != "close":
                        self.client.publish("city/control/servo", '{"servo-1":"close","servo-2":"close"}')
                        self.last_servo_state = "close"
                    
                    self.client.publish("city/control/buzzer", '{"status":"emergency"}')
                    
                    # STROBE EFFECT FOR ALL LEDs
                    strobe_color = '{"color":"red"}' if blink_state else '{"color":"blue"}'
                    
                    # N/S (LED 1 & LED 4)
                    self.client.publish("city/led/zone_a/led-1", strobe_color)
                    self.client.publish("city/led/zone_c/led-4", strobe_color)
                    
                    # E/W (LED 2 & LED 3)
                    self.client.publish("city/led/zone_b/led-2", strobe_color)
                    self.client.publish("city/led/zone_c/led-3", strobe_color)

                    tft_msg = {"line1": "[ METROMIND ]", "line2": "!! AMBULANCE !!"}
                    self.client.publish("city/control/tft", json.dumps(tft_msg))
                    
                else:
                    # Normal or Congestion
                    if self.last_servo_state != "open":
                        self.client.publish("city/control/servo", '{"servo-1":"open","servo-2":"open"}')
                        self.last_servo_state = "open"
                    
                    self.client.publish("city/control/buzzer", '{"status":"silent"}')
                    
                    edge_N = self.graph.edges[2, 5, 0] if self.graph.has_edge(2, 5) else {}
                    edge_W = self.graph.edges[4, 5, 0] if self.graph.has_edge(4, 5) else {}
                    edge_S = self.graph.edges[8, 5, 0] if self.graph.has_edge(8, 5) else {}
                    edge_E = self.graph.edges[6, 5, 0] if self.graph.has_edge(6, 5) else {}

                    # Advanced Algorithmic Layer (Skyline + UCB)
                    count_N = edge_N.get("car_count", 0)
                    count_S = edge_S.get("car_count", 0)
                    count_E = edge_E.get("car_count", 0)
                    count_W = edge_W.get("car_count", 0)
                    
                    if self.intent != "INITIAL" and self.current_phase not in ["A", "B"]:
                        self.current_phase = "A"
                        self.last_phase_switch = now
                        self.ucb_state["phase_start_q"] = {"North": count_N, "South": count_S, "East": count_E, "West": count_W}
                    
                    if now - self.last_phase_switch > 5.0: # Minimum 5s cooldown
                        if count_N + count_S + count_E + count_W > 0:
                            # 1. Gather Phase States for Skyline
                            phases = {
                                "Phase A": {
                                    "q": max(count_N, count_S), # Or sum? Max represents longest queue blocking the intersection
                                    "wait": now - max(self.ucb_state["last_green_timestamp"]["North"], self.ucb_state["last_green_timestamp"]["South"]), 
                                    "id": "A"
                                },
                                "Phase B": {
                                    "q": max(count_E, count_W),
                                    "wait": now - max(self.ucb_state["last_green_timestamp"]["East"], self.ucb_state["last_green_timestamp"]["West"]),
                                    "id": "B"
                                }
                            }
                            
                            # Ensure UCB state keys for Phases exist
                            if "Phase A" not in self.ucb_state["N"]:
                                self.ucb_state["N"]["Phase A"] = 0
                                self.ucb_state["Q"]["Phase A"] = 0.0
                                self.ucb_state["N"]["Phase B"] = 0
                                self.ucb_state["Q"]["Phase B"] = 0.0
                            
                            # 2. Compute Skyline Filter (Comparing Phase A vs Phase B)
                            skyline = []
                            dominated = []
                            for p1_name, p1 in phases.items():
                                is_dominated = False
                                for p2_name, p2 in phases.items():
                                    if p1_name == p2_name: continue
                                    if p2["q"] >= p1["q"] and p2["wait"] >= p1["wait"] and (p2["q"] > p1["q"] or p2["wait"] > p1["wait"]):
                                        is_dominated = True
                                        break
                                if is_dominated:
                                    dominated.append(p1_name)
                                else:
                                    skyline.append(p1_name)
                                    
                            # 3. UCB Selection among Skyline Candidates
                            import math
                            best_phase_name = None
                            best_score = -1
                            c_param = 2.0
                            scores = {}
                            
                            for phase_name in skyline:
                                n_a = self.ucb_state["N"][phase_name]
                                q_a = self.ucb_state["Q"][phase_name]
                                if n_a == 0:
                                    score = float('inf')
                                    is_explore = True
                                else:
                                    explore_term = c_param * math.sqrt(math.log(self.ucb_state["t"] + 1) / n_a)
                                    score = q_a + explore_term
                                    is_explore = explore_term > q_a
                                scores[phase_name] = {
                                    "score": score if score != float('inf') else 999.9, 
                                    "Q": q_a, 
                                    "N": n_a, 
                                    "explore": is_explore,
                                    "q_val": phases[phase_name]["q"],
                                    "wait_val": phases[phase_name]["wait"]
                                }
                                
                                if score > best_score:
                                    best_score = score
                                    best_phase_name = phase_name
                                    
                            # Save state for UI
                            self.ucb_state["current_skyline"] = skyline
                            self.ucb_state["current_dominated"] = dominated
                            self.ucb_state["scores"] = scores
                            self.ucb_state["best_road"] = best_phase_name
                            
                            # 4. Phase Execution
                            if best_phase_name:
                                selected_phase = phases[best_phase_name]["id"]
                                
                                # Always evaluate the bandit arm played in the last 5s
                                prev_phase = self.current_phase
                                start_q = self.ucb_state.get("phase_start_q", {})
                                
                                reward_msg = ""
                                if prev_phase == "A":
                                    cleared_N = max(0, start_q.get("North", 0) - count_N)
                                    cleared_S = max(0, start_q.get("South", 0) - count_S)
                                    total_cleared = cleared_N + cleared_S
                                    self._update_ucb("Phase A", total_cleared)
                                    reward_msg = f"Phase A cleared {total_cleared:.1f} cars"
                                elif prev_phase == "B":
                                    cleared_E = max(0, start_q.get("East", 0) - count_E)
                                    cleared_W = max(0, start_q.get("West", 0) - count_W)
                                    total_cleared = cleared_E + cleared_W
                                    self._update_ucb("Phase B", total_cleared)
                                    reward_msg = f"Phase B cleared {total_cleared:.1f} cars"
                                    
                                if reward_msg:
                                    self.ucb_state["history"].append({
                                        "time": time.strftime("%H:%M:%S"),
                                        "phase": prev_phase,
                                        "reward": reward_msg
                                    })
                                    if len(self.ucb_state["history"]) > 20:
                                        self.ucb_state["history"].pop(0)

                                self.ucb_state["t"] += 1
                                
                                # Apply new phase if selected
                                if selected_phase != self.current_phase:
                                    self.current_phase = selected_phase
                                    self.set_hardware_leds(self.current_phase)
                                    if selected_phase == "A":
                                        self.ucb_state["last_green_timestamp"]["North"] = now
                                        self.ucb_state["last_green_timestamp"]["South"] = now
                                    else:
                                        self.ucb_state["last_green_timestamp"]["East"] = now
                                        self.ucb_state["last_green_timestamp"]["West"] = now
                                
                                # Reset evaluation interval
                                self.last_phase_switch = now
                                self.ucb_state["phase_start_q"] = {"North": count_N, "South": count_S, "East": count_E, "West": count_W}
                        elif count_N + count_S + count_E + count_W == 0 and now - self.last_phase_switch > 10.0:
                            # Fallback standard cycle if no traffic
                            self.current_phase = "B" if self.current_phase == "A" else "A"
                            self.last_phase_switch = now
                            self.set_hardware_leds(self.current_phase)
                    
                    if blink_state: # Only update once per second
                        self.set_hardware_leds(self.current_phase)
                
                if blink_state:
                    self.broadcast_state()
                    self.publish_tft_data()
                    
            except Exception as e:
                import traceback
                print(f"CRITICAL ERROR IN TRAFFIC LOOP: {e}")
                traceback.print_exc()

            await asyncio.sleep(0.5)
            
    def publish_tft_data(self):
        # Gather data
        edge_N = self.graph.edges[2, 5, 0] if self.graph.has_edge(2, 5) else {}
        edge_W = self.graph.edges[4, 5, 0] if self.graph.has_edge(4, 5) else {}
        edge_S = self.graph.edges[8, 5, 0] if self.graph.has_edge(8, 5) else {}
        edge_E = self.graph.edges[6, 5, 0] if self.graph.has_edge(6, 5) else {}
        
        qN = int(edge_N.get("queue_length", 999))
        qW = int(edge_W.get("queue_length", 999))
        qS = int(edge_S.get("queue_length", 999))
        qE = int(edge_E.get("queue_length", 999))
        
        pN = 1 if edge_N.get("has_presence", False) else 0
        pW = 1 if edge_W.get("has_presence", False) else 0
        pS = 1 if edge_S.get("has_presence", False) else 0
        pE = 1 if edge_E.get("has_presence", False) else 0
        
        # Format: N:dist|pres,W:dist|pres,S:dist|pres,E:dist|pres,INTENT
        msg = f"N:{qN}|{pN},W:{qW}|{pW},S:{qS}|{pS},E:{qE}|{pE},{self.intent}"
        self.client.publish("city/control/tft_data", msg)
            
    def set_hardware_leds(self, phase: str):
        if phase == "A":
            pA = '{"color":"green"}'
            pB = '{"color":"red"}'
            tft2 = "ROUTING: NORTH/SOUTH"
        elif phase == "B":
            pA = '{"color":"red"}'
            pB = '{"color":"green"}'
            tft2 = "ROUTING: EAST/WEST"
        elif phase == "EMERGENCY":
            pA = '{"color":"green"}' # North/South allowed for ambulance
            pB = '{"color":"red"}' # East/West blocked
            tft2 = "!! AMBULANCE !!"
        elif phase == "INITIAL":
            pA = '{"color":"blue"}'  
            pB = '{"color":"blue"}'
            tft2 = "WAITING TO START"
        else:
            pA = '{"color":"blue"}'; pB = '{"color":"blue"}'; tft2 = "STANDBY"
            
        # N/S (LED 1 & LED 4)
        self.client.publish("city/led/zone_a/led-1", pA)
        self.client.publish("city/led/zone_c/led-4", pA)
        
        # E/W (LED 2 & LED 3)
        self.client.publish("city/led/zone_b/led-2", pB)
        self.client.publish("city/led/zone_c/led-3", pB)

        tft_msg = {
            "line1": "[ METROMIND ]",
            "line2": tft2
        }
        self.client.publish("city/control/tft", json.dumps(tft_msg))
