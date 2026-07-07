import asyncio
import json
import time
import paho.mqtt.client as mqtt
import websockets

async def test_ssot():
    print("Testing SSOT Pipeline...")
    
    # Setup MQTT Client
    mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, "test_hardware")
    mqtt_client.connect("localhost", 1883, 60)
    mqtt_client.loop_start()
    
    async with websockets.connect("ws://localhost:8000/ws/algorithm/test_client") as ws:
        # Wait for connected message
        resp = await ws.recv()
        print("WS Connected:", resp)
        
        # Publish mock telemetry (High congestion on North road -> us1 maps to 2-5)
        print("Publishing mock telemetry: us1 = 150")
        payload = json.dumps({"sensor_id": "us1", "value": 150})
        mqtt_client.publish("city/zoneA/telemetry", payload)
        
        # Publish another one
        payload2 = json.dumps({"sensor_id": "us4", "value": 20})
        mqtt_client.publish("city/zoneA/telemetry", payload2)
        
        # Wait for SSOT update broadcast
        success = False
        start_time = time.time()
        while time.time() - start_time < 5: # 5 second timeout
            try:
                msg_str = await asyncio.wait_for(ws.recv(), timeout=1.0)
                msg = json.loads(msg_str)
                if msg.get("type") == "ssot_update":
                    graph = msg.get("graph", {})
                    edges = graph.get("edges", [])
                    
                    # Check edge 2-5 (us1)
                    edge_2_5 = next((e for e in edges if e["source"] == 2 and e["target"] == 5), None)
                    if edge_2_5:
                        print("Received SSOT update. Edge 2-5:", edge_2_5)
                        if edge_2_5.get("queue_length") == 150.0 and edge_2_5.get("status") == "congested":
                            success = True
                            break
                        else:
                            print("Missing queue_length or status!")
            except asyncio.TimeoutError:
                continue
        
        mqtt_client.loop_stop()
        mqtt_client.disconnect()
        
        if success:
            print("SUCCESS: End-to-end pipeline verified!")
            return 0
        else:
            print("FAILED: Did not receive expected SSOT update.")
            return 1

if __name__ == "__main__":
    import sys
    sys.exit(asyncio.run(test_ssot()))
