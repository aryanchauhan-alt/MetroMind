import os, time
import paho.mqtt.publish as publish
from dotenv import load_dotenv

load_dotenv()

host = os.getenv("MQTT_BROKER_URL", "localhost")
port = int(os.getenv("MQTT_PORT", 1883))
user = os.getenv("MQTT_USERNAME", "")
pw = os.getenv("MQTT_PASSWORD", "")

auth = {"username": user, "password": pw}
tls = {"tls_version": 2} if "hivemq" in host else None

print("Triggering IR sensor on North (lane 1)...")
publish.single("city/zoneA/ir1/telemetry", '{"sensor_id":"ir1","value":0}', hostname=host, port=port, auth=auth, tls=tls)
time.sleep(1)
publish.single("city/zoneA/ir1/telemetry", '{"sensor_id":"ir1","value":1}', hostname=host, port=port, auth=auth, tls=tls)
time.sleep(1)
publish.single("city/zoneA/ir1/telemetry", '{"sensor_id":"ir1","value":0}', hostname=host, port=port, auth=auth, tls=tls)
