#include <WiFi.h>
#include <WiFiClient.h>
#include <PubSubClient.h>

// =================================================
// ZONE A (North + West Roads)
// =================================================

const char* ssid = "hello";
const char* password = "12345679";
const char* mqtt_server = "10.55.4.64";
const int mqtt_port = 1883;

WiFiClient espClient;
PubSubClient client(espClient);

// --- LOCKED GPIO MAPPINGS ---
// Sensors (North)
const int IR_1 = 13;
const int US_1_TRIG = 14;
const int US_1_ECHO = 27;

// Sensors (West)
const int IR_2 = 12;
const int US_2_TRIG = 26;
const int US_2_ECHO = 25;

// LED-1 (North Road Traffic Light)
const int LED1_R = 33;
const int LED1_G = 32;
const int LED1_B = 15; // Blue channels use 34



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
  
  if (String(topic) == "city/led/zone_a/led-1") {

    digitalWrite(LED1_R,
                 message.indexOf("\"color\":\"red\"") >= 0 ? LOW : HIGH);

    digitalWrite(LED1_G,
                 message.indexOf("\"color\":\"green\"") >= 0 ? LOW : HIGH);

    digitalWrite(LED1_B,
                 message.indexOf("\"color\":\"blue\"") >= 0 ? LOW : HIGH);
}
}

void reconnect() {

  if (client.connected()) return;

  String clientId = "ZoneA-" + String((uint32_t)(ESP.getEfuseMac() & 0xFFFFFFFF), HEX);

  Serial.print("Connecting MQTT as: ");
  Serial.println(clientId);

  if (client.connect(clientId.c_str())) {

    Serial.println("MQTT Connected");

    bool sub = client.subscribe("city/led/zone_a/#");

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

  Serial.println("===== ZONE A STARTING =====");
  
  // Setup Sensor Pins
  pinMode(IR_1, INPUT); pinMode(US_1_ECHO, INPUT); pinMode(US_1_TRIG, OUTPUT);
  pinMode(IR_2, INPUT); pinMode(US_2_ECHO, INPUT); pinMode(US_2_TRIG, OUTPUT);
  
  // Setup LED Pins
  pinMode(LED1_R, OUTPUT); pinMode(LED1_G, OUTPUT); pinMode(LED1_B, OUTPUT);
  digitalWrite(LED1_R, HIGH);
digitalWrite(LED1_G, HIGH);
digitalWrite(LED1_B, HIGH);

  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void publish_telemetry() {
  Serial.println("Reading Sensors...");
  char payload[100];
  
  // Read North (IR1, US1)
  int ir1_val = digitalRead(IR_1);
  long us1_val = readUltrasonic(US_1_TRIG, US_1_ECHO);
  sprintf(payload, "{\"sensor_id\":\"ir1\", \"value\":%d, \"type\":\"ir\"}", ir1_val);
  client.publish("city/zoneA/telemetry", payload);
  if (us1_val >= 0) {
    sprintf(payload, "{\"sensor_id\":\"us1\", \"value\":%ld, \"type\":\"ultrasonic\"}", us1_val);
    client.publish("city/zoneA/telemetry", payload);
  }
  
  // Read West (IR2, US2)
  int ir2_val = digitalRead(IR_2);
  long us2_val = readUltrasonic(US_2_TRIG, US_2_ECHO);
  sprintf(payload, "{\"sensor_id\":\"ir2\", \"value\":%d, \"type\":\"ir\"}", ir2_val);
  client.publish("city/zoneA/telemetry", payload);
  if (us2_val >= 0) {
    sprintf(payload, "{\"sensor_id\":\"us2\", \"value\":%ld, \"type\":\"ultrasonic\"}", us2_val);
    client.publish("city/zoneA/telemetry", payload);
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
