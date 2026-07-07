import paho.mqtt.client as mqtt
import time
import json
import ssl
from dotenv import load_dotenv
import os

load_dotenv()

# Setup MQTT
client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, "metromind_simulator")

broker = "localhost"
port = 1883

client.connect(broker, port)
client.loop_start()

print("Connected to HiveMQ. Starting Traffic Simulation...")

def publish_sensor(sensor_id, value):
    payload = {"sensor_id": sensor_id, "value": value}
    # Derive zone: us1/ir1 -> zoneA, us2/ir2 -> zoneA/B?, actually we just use telemetry
    # In mqtt_service.py it listens to city/zoneA/#, city/zoneB/# etc.
    # We can just send to city/zoneA/telemetry to be safe
    client.publish("city/zoneA/telemetry", json.dumps(payload))

try:
    print("\n--- PHASE 1: Flooding North (IR) and Starving East (US) ---")
    print("This will force the Skyline to drop South & West, and UCB to choose East via Exploration!")
    for i in range(15):
        # Trigger North IR to increase car count
        publish_sensor("ir1", 0) 
        publish_sensor("ir1", 1)
        
        # East queue building up slowly
        publish_sensor("us4", max(4, 30 - i))
        
        # Keep South and West empty
        publish_sensor("us3", 35)
        publish_sensor("us2", 35)
        time.sleep(0.5)
        
    print("\n--- PHASE 2: Waiting for UCB Decision ---")
    time.sleep(10)
    
    print("\n--- PHASE 3: Flooding South (IR) ---")
    for i in range(10):
        publish_sensor("ir3", 0) 
        publish_sensor("ir3", 1)
        time.sleep(0.5)

    print("\nSimulation Complete! Check your Dashboard.")
    time.sleep(5)
finally:
    client.disconnect()
    client.loop_stop()
