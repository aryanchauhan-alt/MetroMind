import paho.mqtt.client as mqtt
import ssl
import time

def on_connect(client, userdata, flags, rc, properties=None):
    print(f"Connected with result code {rc}")
    client.subscribe("city/led/#")

def on_message(client, userdata, msg):
    print(f"{msg.topic} {msg.payload.decode()}")

client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
client.username_pw_set("metromind", "Metromind123!")
client.tls_set(cert_reqs=ssl.CERT_NONE)
client.tls_insecure_set(True)
client.on_connect = on_connect
client.on_message = on_message

print("Connecting...")
client.connect("de2f4587bb0f42d6ac76882dcfa32f62.s1.eu.hivemq.cloud", 8883, 60)
client.loop_start()

time.sleep(5)
client.loop_stop()
