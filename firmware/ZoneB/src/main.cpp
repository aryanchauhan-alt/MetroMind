#include <WiFi.h>
#include <WiFiClient.h>
#include <PubSubClient.h>

// =================================================
// ZONE B (South + East Roads)
// =================================================

const char* ssid = "hello";
const char* password = "12345679";
const char* mqtt_server = "10.55.4.64";
const int mqtt_port = 1883;

WiFiClient espClient;
PubSubClient client(espClient);

// --- LOCKED GPIO MAPPINGS ---
// Sensors (South)
const int IR_3 = 13;
const int US_3_TRIG = 14;
const int US_3_ECHO = 27;

// Sensors (East)
const int IR_4 = 12;
const int US_4_TRIG = 26;
const int US_4_ECHO = 25;

// LED-2 (South Road Traffic Light)
const int LED2_R = 33;
const int LED2_G = 32;
const int LED2_B = 15; // Blue channels use 15

// LED-6 (East Road Traffic Light)


long readUltrasonic(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH, 30000); // 30ms timeout
  if (duration == 0) return -1;
  return duration * 0.034 / 2;
}

void setup_wifi() {

  Serial.println("Connecting WiFi...");

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("WiFi Connected!");

  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  
  if (String(topic) == "city/led/zone_b/led-2") {

    digitalWrite(LED2_R,
                 message.indexOf("\"color\":\"red\"") >= 0 ? LOW : HIGH);

    digitalWrite(LED2_G,
                 message.indexOf("\"color\":\"green\"") >= 0 ? LOW : HIGH);

    digitalWrite(LED2_B,
                 message.indexOf("\"color\":\"blue\"") >= 0 ? LOW : HIGH);
}
  
}

void reconnect() {

  if (client.connected()) return;

  String clientId =
    "ZoneB-" +
    String((uint32_t)(ESP.getEfuseMac() & 0xFFFFFFFF), HEX);

  Serial.print("Connecting MQTT as: ");
  Serial.println(clientId);

  if (client.connect(clientId.c_str())) {

    Serial.println("MQTT Connected");

    bool sub =
      client.subscribe("city/led/zone_b/#");

    Serial.print("Subscribe Result: ");
    Serial.println(sub);

  } else {

    Serial.print("MQTT Failed. State=");
    Serial.println(client.state());
  }
}

void setup() {
  Serial.begin(115200);

  delay(2000);

  Serial.println();

  Serial.println("===== ZONE B STARTING =====");
  // Setup Sensor Pins
  pinMode(IR_3, INPUT); pinMode(US_3_ECHO, INPUT); pinMode(US_3_TRIG, OUTPUT);
  pinMode(IR_4, INPUT); pinMode(US_4_ECHO, INPUT); pinMode(US_4_TRIG, OUTPUT);
  
  // Setup LED Pins
  pinMode(LED2_R, OUTPUT); pinMode(LED2_G, OUTPUT); pinMode(LED2_B, OUTPUT);
  digitalWrite(LED2_R, HIGH);
digitalWrite(LED2_G, HIGH);
digitalWrite(LED2_B, HIGH);
  
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void publish_telemetry() {
  char payload[100];
  
  // Read South (IR3, US3)
  int ir3_val = digitalRead(IR_3);
  long us3_val = readUltrasonic(US_3_TRIG, US_3_ECHO);
  sprintf(payload, "{\"sensor_id\":\"ir3\", \"value\":%d, \"type\":\"ir\"}", ir3_val);
  client.publish("city/zoneB/telemetry", payload);
  if (us3_val >= 0) {
    sprintf(payload, "{\"sensor_id\":\"us3\", \"value\":%ld, \"type\":\"ultrasonic\"}", us3_val);
    client.publish("city/zoneB/telemetry", payload);
  }
  
  // Read East (IR4, US4)
  int ir4_val = digitalRead(IR_4);
  long us4_val = readUltrasonic(US_4_TRIG, US_4_ECHO);
  sprintf(payload, "{\"sensor_id\":\"ir4\", \"value\":%d, \"type\":\"ir\"}", ir4_val);
  client.publish("city/zoneB/telemetry", payload);
  if (us4_val >= 0) {
    sprintf(payload, "{\"sensor_id\":\"us4\", \"value\":%ld, \"type\":\"ultrasonic\"}", us4_val);
    client.publish("city/zoneB/telemetry", payload);
  }
}

void loop() {

  reconnect();

  client.loop();

  static unsigned long lastMsg = 0;
  static unsigned long lastDebug = 0;

  unsigned long now = millis();

  if (now - lastDebug > 5000) {
    lastDebug = now;

    Serial.print("MQTT State = ");
    Serial.println(client.state());
  }

  if (now - lastMsg > 1000) {

    lastMsg = now;

    publish_telemetry();

    Serial.println("Telemetry Published");
  }
}
