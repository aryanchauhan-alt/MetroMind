#include <WiFi.h>
#include <WiFiClient.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <TFT_eSPI.h>
#include <ESP32Servo.h>

// =================================================
// ZONE C (Control Node + UI)
// =================================================

const char* ssid = "hello";
const char* password = "12345679";
const char* mqtt_server = "10.55.4.64";
const int mqtt_port = 1883;

WiFiClient espClient;
PubSubClient client(espClient);

// TFT
TFT_eSPI tft = TFT_eSPI();

bool isEmergency = false;

// Servos
const int SERVO_1_PIN = 13;
const int SERVO_2_PIN = 33;

Servo servo1;
Servo servo2;

// Buzzers
const int BUZZER_1 = 14;
const int BUZZER_2 = 27;

// LED-3/4 RGB
const int LED3_R = 19;
const int LED3_G = 21;
const int LED3_B = 22;

const int LED4_R = 17;
const int LED4_G = 16;
const int LED4_B = 15;

// Buttons
const int BTN_CONGESTION = 25;
const int BTN_EMERGENCY  = 26;
const int BTN_DEMO       = 32;


// =================================================
// PAGINATION GLOBALS
// =================================================
int currentPage = 0; // 0 = Traffic, 1 = System
unsigned long lastPageSwitch = 0;
bool force_redraw = true;

// Data globals for Page 0
String tft_n = "WAIT", tft_e = "WAIT", tft_s = "WAIT", tft_w = "WAIT";
String tft_intent = "INITIAL";
String global_line1 = "[ METROMIND ]";
String global_line2 = "WAITING TO START";


// =================================================
// WIFI
// =================================================

void setup_wifi() {
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setTextSize(2);
  tft.setCursor(10, 100);
  tft.print("CONNECTING TO WIFI...");
  tft.setCursor(10, 130);
  tft.print(ssid);

  WiFi.begin(ssid, password);

  int dotCount = 0;
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
    tft.print(".");
    dotCount++;
    if(dotCount > 15) {
        tft.setCursor(10, 160);
        tft.setTextColor(TFT_RED, TFT_BLACK);
        tft.print("FAILED. CHECK 2.4GHz!");
        dotCount = 0;
    }
  }

  Serial.println();
  Serial.println("WiFi Connected!");
  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());
  
  tft.fillScreen(TFT_BLACK);
  tft.setCursor(10, 100);
  tft.setTextColor(TFT_GREEN, TFT_BLACK);
  tft.print("WIFI CONNECTED!");
  delay(1000);
  tft.fillScreen(TFT_BLACK);
}

// =================================================
// TFT RENDERING FUNCTIONS
// =================================================

void drawTabBar() {
  tft.fillRect(0, 0, 320, 30, TFT_BLACK);
  tft.setTextSize(2);
  
  if (currentPage == 0) {
    tft.setTextColor(TFT_BLACK, TFT_WHITE);
    tft.setCursor(10, 6); tft.print(" TRAFFIC ");
    tft.setTextColor(TFT_DARKGREY, TFT_BLACK);
    tft.setCursor(130, 6); tft.print(" SYSTEM ");
  } else {
    tft.setTextColor(TFT_DARKGREY, TFT_BLACK);
    tft.setCursor(10, 6); tft.print(" TRAFFIC ");
    tft.setTextColor(TFT_BLACK, TFT_WHITE);
    tft.setCursor(130, 6); tft.print(" SYSTEM ");
  }
}

void updatePage0() {
  tft.setTextSize(2);
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  
  // Pad line2 so it overwrites older longer text without ghosting
  String paddedLine2 = global_line2;
  while(paddedLine2.length() < 24) paddedLine2 += " ";
  tft.setCursor(10, 40); tft.print(paddedLine2);
  
  auto parseAndDraw = [&](int x, int y, String name, String data) {
      int pipe = data.indexOf('|');
      if (pipe < 0) return;
      
      String q = data.substring(0, pipe);
      int p = data.substring(pipe+1).toInt();
      
      tft.setTextColor(TFT_WHITE, TFT_BLACK);
      tft.setCursor(x+10, y+35);
      
      String qStr = "Dist: " + q + "cm";
      while(qStr.length() < 14) qStr += " "; // Padding
      tft.print(qStr);
      
      tft.setCursor(x+10, y+60);
      if (p == 1) {
          tft.setTextColor(TFT_WHITE, TFT_RED);
          tft.print(" CONGESTED ");
      } else {
          tft.setTextColor(TFT_BLACK, TFT_GREEN);
          tft.print("   CLEAR   ");
      }
  };

  parseAndDraw(0, 70, "NORTH", tft_n);
  parseAndDraw(160, 70, "EAST", tft_e);
  parseAndDraw(0, 155, "WEST", tft_w);
  parseAndDraw(160, 155, "SOUTH", tft_s);
}

void drawPage0(bool fullClear) {
  if (fullClear) {
    tft.fillRect(0, 30, 320, 210, TFT_BLACK);
    // Draw static lines
    tft.drawLine(0, 70, 320, 70, TFT_DARKGREY);
    tft.drawLine(160, 70, 160, 240, TFT_DARKGREY);
    tft.drawLine(0, 155, 320, 155, TFT_DARKGREY);
    
    tft.setTextColor(TFT_SKYBLUE, TFT_BLACK);
    tft.setTextSize(2);
    tft.setCursor(10, 80); tft.print("NORTH");
    tft.setCursor(170, 80); tft.print("EAST");
    tft.setCursor(10, 165); tft.print("WEST");
    tft.setCursor(170, 165); tft.print("SOUTH");
  }
  updatePage0();
}

void updatePage1() {
  tft.setTextSize(2);
  
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(10, 80); 
  String rssiStr = "WiFi RSSI: " + String(WiFi.RSSI()) + " dBm    ";
  tft.print(rssiStr);
  
  tft.setCursor(10, 140);
  tft.print("MQTT: "); 
  if (client.connected()) {
    tft.setTextColor(TFT_BLACK, TFT_GREEN); tft.print(" CONNECTED ");
  } else {
    tft.setTextColor(TFT_WHITE, TFT_RED); tft.print(" OFFLINE   ");
  }
  
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(10, 170);
  String uptimeStr = "Uptime: " + String(millis() / 1000) + "s       ";
  tft.print(uptimeStr);
  
  tft.setCursor(10, 200);
  tft.print("Intent: "); 
  if (tft_intent == "EMERGENCY") tft.setTextColor(TFT_WHITE, TFT_RED);
  else tft.setTextColor(TFT_BLACK, TFT_GREEN);
  
  String intentStr = " " + tft_intent + " ";
  while(intentStr.length() < 12) intentStr += " ";
  tft.print(intentStr);
}

void drawPage1(bool fullClear) {
  if (fullClear) {
    tft.fillRect(0, 30, 320, 210, TFT_BLACK);
    tft.setTextSize(2);
    tft.setTextColor(TFT_ORANGE, TFT_BLACK);
    tft.setCursor(10, 45); tft.print("SYSTEM HEALTH");
    
    tft.setTextColor(TFT_WHITE, TFT_BLACK);
    tft.setCursor(10, 110);
    tft.print("IP: "); tft.print(WiFi.localIP());
  }
  updatePage1();
}

void redrawTFT() {
  drawTabBar();
  if (currentPage == 0) drawPage0(true);
  else drawPage1(true);
  force_redraw = false;
}


// =================================================
// MQTT CALLBACK
// =================================================

void callback(char* topic, byte* payload, unsigned int length) {

  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }

  Serial.println();
  Serial.print("Topic: ");
  Serial.println(topic);
  Serial.print("Message: ");
  Serial.println(message);

  // ==========================================
  // TFT DISPLAY
  // ==========================================

  if (String(topic) == "city/control/tft_data") {
    int c1 = message.indexOf(',');
    int c2 = message.indexOf(',', c1+1);
    int c3 = message.indexOf(',', c2+1);
    int c4 = message.indexOf(',', c3+1);
    
    if (c1 > 0 && c2 > 0 && c3 > 0 && c4 > 0) {
      tft_n = message.substring(2, c1);
      tft_w = message.substring(c1+3, c2);
      tft_s = message.substring(c2+3, c3);
      tft_e = message.substring(c3+3, c4);
      tft_intent = message.substring(c4+1);
      
      if (currentPage == 0 && !force_redraw) updatePage0();
    }
  }

  else if (String(topic) == "city/control/tft") {
    int L1 = message.indexOf("\"line1\":\"");
    int L2 = message.indexOf("\"line2\":\"");
    if (L1 >= 0 && L2 >= 0) {
      int end1 = message.indexOf("\"", L1 + 9);
      int end2 = message.indexOf("\"", L2 + 9);
      if (end1 > L1 && end2 > L2) {
        global_line1 = message.substring(L1 + 9, end1);
        global_line2 = message.substring(L2 + 9, end2);
        if (currentPage == 0 && !force_redraw) updatePage0();
      }
    }
  }

  // ==========================================
  // SERVO CONTROL
  // ==========================================

  else if (String(topic) == "city/control/servo") {
    // Open both servos simultaneously
    if (message.indexOf("\"open\"") >= 0) {
      servo1.write(90);
      servo2.write(90);
    } else {
      servo1.write(0);
      servo2.write(0);
    }
  }

  // ==========================================
  // BUZZER CONTROL
  // ==========================================

  else if (String(topic) == "city/control/buzzer") {
    if (message.indexOf("\"emergency\"") >= 0) {
      isEmergency = true;
    } else {
      isEmergency = false;
      digitalWrite(BUZZER_1, LOW);
      digitalWrite(BUZZER_2, LOW);
    }
  }

  // ==========================================
  // LED34 CONTROL
  // ==========================================

  else if (String(topic) == "city/led/zone_c/led-3") {
    digitalWrite(LED3_R, message.indexOf("\"color\":\"red\"") >= 0 ? LOW : HIGH);
    digitalWrite(LED3_G, message.indexOf("\"color\":\"green\"") >= 0 ? LOW : HIGH);
    digitalWrite(LED3_B, message.indexOf("\"color\":\"blue\"") >= 0 ? LOW : HIGH);
  }

  // ==========================================
  // LED78 CONTROL
  // ==========================================

  else if (String(topic) == "city/led/zone_c/led-4") {
    digitalWrite(LED4_R, message.indexOf("\"color\":\"red\"") >= 0 ? LOW : HIGH);
    digitalWrite(LED4_G, message.indexOf("\"color\":\"green\"") >= 0 ? LOW : HIGH);
    digitalWrite(LED4_B, message.indexOf("\"color\":\"blue\"") >= 0 ? LOW : HIGH);
  }
}

// =================================================
// MQTT RECONNECT
// =================================================

void reconnect() {
  if (client.connected()) return;

  String clientId = "ZoneC-" + String((uint32_t)(ESP.getEfuseMac() & 0xFFFFFFFF), HEX);
  Serial.print("Connecting MQTT as: ");
  Serial.println(clientId);

  if (client.connect(clientId.c_str())) {
    Serial.println("MQTT Connected");
    client.subscribe("city/control/#");
    client.subscribe("city/led/zone_c/#");
    Serial.println("Subscriptions Successful");
    if (currentPage == 1 && !force_redraw) updatePage1(); // Update status dynamically
  } else {
    Serial.print("MQTT Failed. State=");
    Serial.println(client.state());
  }
}

// =================================================
// BUTTON PUBLISHER
// =================================================

void publish_button_state(const char* btn_id, int state) {
  char payload[120];
  sprintf(payload, "{\"button_id\":\"%s\",\"state\":\"%s\"}", btn_id, state == LOW ? "pressed" : "released");
  client.publish("city/control/buttons", payload);
  Serial.println(payload);
}

// =================================================
// SETUP
// =================================================

void setup() {
  Serial.begin(115200);
  delay(2000);

  Serial.println();
  Serial.println("===== ZONE C STARTING =====");

  // TFT
  tft.init();
  tft.setRotation(1);
  tft.fillScreen(TFT_BLACK);

  // Servos
  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);
  servo1.setPeriodHertz(50);
  servo2.setPeriodHertz(50);

  servo1.attach(SERVO_1_PIN, 500, 2400);
  servo2.attach(SERVO_2_PIN, 500, 2400);

  servo1.write(0);
  servo2.write(0);

  // Buzzers
  pinMode(BUZZER_1, OUTPUT);
  pinMode(BUZZER_2, OUTPUT);

  // LEDs
  pinMode(LED3_R, OUTPUT);
  pinMode(LED3_G, OUTPUT);
  pinMode(LED3_B, OUTPUT);

  pinMode(LED4_R, OUTPUT);
  pinMode(LED4_G, OUTPUT);
  pinMode(LED4_B, OUTPUT);

  digitalWrite(LED3_R, HIGH);
  digitalWrite(LED3_G, HIGH);
  digitalWrite(LED3_B, HIGH);

  digitalWrite(LED4_R, HIGH);
  digitalWrite(LED4_G, HIGH);
  digitalWrite(LED4_B, HIGH);

  // Buttons
  pinMode(BTN_CONGESTION, INPUT_PULLUP);
  pinMode(BTN_EMERGENCY, INPUT_PULLUP);
  pinMode(BTN_DEMO, INPUT_PULLUP);
  
  setup_wifi();

  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);

  // Initial draw will happen in loop via force_redraw
}

// =================================================
// LOOP
// =================================================

void loop() {
  reconnect();
  client.loop();
  
  // TFT Pagination Logic
  if (millis() - lastPageSwitch > 6000) {
    currentPage = (currentPage + 1) % 2;
    lastPageSwitch = millis();
    force_redraw = true;
  }

  if (force_redraw) {
    redrawTFT();
  } else {
    // Periodically update Page 1 (uptime, rssi)
    static unsigned long lastDynUpdate = 0;
    if (millis() - lastDynUpdate > 1000) {
      if (currentPage == 1) updatePage1();
      lastDynUpdate = millis();
    }
  }

  // Emergency Buzzer Logic
  if (isEmergency) {
    if ((millis() / 500) % 2 == 0) {
      digitalWrite(BUZZER_1, HIGH);
      digitalWrite(BUZZER_2, HIGH);
    } else {
      digitalWrite(BUZZER_1, LOW);
      digitalWrite(BUZZER_2, LOW);
    }
  }

  // Button Logic
  static int lastBtnCong = HIGH;
  static int lastBtnEmg  = HIGH;
  static int lastBtnDemo = HIGH;

  int btnCong = digitalRead(BTN_CONGESTION);
  int btnEmg  = digitalRead(BTN_EMERGENCY);
  int btnDemo = digitalRead(BTN_DEMO);

  if (btnCong != lastBtnCong) {
    publish_button_state("BTN-CONGESTION", btnCong);
    lastBtnCong = btnCong;
    delay(50);
  }

  if (btnEmg != lastBtnEmg) {
    publish_button_state("BTN-EMERGENCY", btnEmg);
    lastBtnEmg = btnEmg;
    delay(50);
  }

  if (btnDemo != lastBtnDemo) {
    publish_button_state("BTN-DEMO", btnDemo);
    lastBtnDemo = btnDemo;
    delay(50);
  }

  // Debug Output
  static unsigned long lastDebug = 0;
  if (millis() - lastDebug > 5000) {
    lastDebug = millis();
    Serial.print("MQTT State = ");
    Serial.println(client.state());
  }
}
