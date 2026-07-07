import paho.mqtt.client as mqtt
import time

def on_connect(client, userdata, flags, rc, properties=None):
    print(f"Connected with result code {rc}")
    client.subscribe("city/#")

def on_message(client, userdata, msg):
    print(f"[{msg.topic}] {msg.payload.decode()}")

client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
client.on_connect = on_connect
client.on_message = on_message

client.connect("localhost", 1883, 60)
client.loop_start()

print("Listening for sensor data...")
time.sleep(5)
print("Sending test ACTUATOR commands...")
# Trigger an emergency override to test LEDs, Servo, and Buzzer
client.publish("city/control/emergency", '{"status": "active"}')
time.sleep(2)
client.publish("city/control/emergency", '{"status": "inactive"}')

time.sleep(10)
client.loop_stop()
