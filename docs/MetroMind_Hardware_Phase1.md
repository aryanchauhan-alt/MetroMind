# MetroMind Phase-1 Hardware Layout (ESP32 WROOM, No LED Strip)

Date: 28 May 2026

This document defines the physical model layout, wiring plan, and GPIO map for the MetroMind smart intersection.
It removes the RGB LED strip and uses only the components confirmed in the inventory image.

---

## 1) Hardware Inventory (Confirmed)

- ESP32 Dev Board (WROOM-32) x3
- RGB LEDs (5mm) x8
- IR Sensors (FC-51) x4
- Ultrasonic HC-SR04 x4
- Servo Motor SG90 x2
- I2C LCD 16x2 x1
- Active Buzzer x2
- Push Buttons x4
- Foam Board (model) x1
- Jumper Wires + Resistors (assorted)
- SD Card 32GB x1
- Power Supply 5V 3A x2

---

## 2) Recommended Board Size and Coordinate System

- Board size: 90 cm (W) x 60 cm (H)
- Origin: (0, 0) at bottom-left corner
- Units: centimeters

Road width: 6 cm
Intersection square: 12 cm x 12 cm, centered at (45, 30)

---

## 3) Top-View Physical Layout (Exact Placement)

ASCII layout (not to scale):

+--------------------------------------------------------------------------------+
|                                   NORTH ROAD                                   |
|         IR-N, US-N, RGB-N LEDs placed along this road                           |
|                                                                                |
|                     [N LED]   [IR-N]   [US-N]                                  |
|                                                                                |
|                                                                                |
| WEST ROAD   [W LED]  [IR-W]  [US-W]    [INTERSECTION]    [US-E] [IR-E] [E LED] |
|                                                                                |
|                                                                                |
|                     [S LED]   [IR-S]   [US-S]                                  |
|                                                                                |
|                                   SOUTH ROAD                                   |
+--------------------------------------------------------------------------------+

Control / Display Zone (front edge, near bottom center):
- LCD 16x2 + Buttons + Buzzers
- Servo gates placed at road entries (North and East recommended)
- ESP32 Zone C placed under the LCD panel

---

## 4) Exact Placement Table (cm)

All coordinates are measured from bottom-left of the board.

| Item | Position (x, y) | Notes |
|------|------------------|-------|
| Intersection center | (45, 30) | 12x12 cm square |
| North road center | (45, 52) | Road width 6 cm |
| South road center | (45, 8) | Road width 6 cm |
| West road center | (8, 30) | Road width 6 cm |
| East road center | (82, 30) | Road width 6 cm |
| IR-N | (45, 46) | 6 cm before intersection |
| US-N | (45, 49) | 9 cm before intersection |
| IR-S | (45, 14) | 6 cm before intersection |
| US-S | (45, 11) | 9 cm before intersection |
| IR-W | (14, 30) | 6 cm before intersection |
| US-W | (11, 30) | 9 cm before intersection |
| IR-E | (76, 30) | 6 cm before intersection |
| US-E | (79, 30) | 9 cm before intersection |
| LED-N (R/Y/G) | (49, 36) | Top-right corner of intersection |
| LED-S (R/Y/G) | (41, 24) | Bottom-left corner of intersection |
| LED-W (R/Y/G) | (36, 31) | Left side of intersection |
| LED-E (R/Y/G) | (54, 31) | Right side of intersection |
| Servo Gate A | (45, 44) | North entry gate |
| Servo Gate B | (78, 30) | East entry gate |
| LCD Panel | (45, 4) | Front edge center |
| Buttons x4 | (34, 4) to (56, 4) | Place in a row below LCD |
| Buzzers x2 | (62, 4) and (28, 4) | Near LCD |
| ESP32-A | (12, 52) | Zone A node (North/West) |
| ESP32-B | (78, 52) | Zone B node (South/East) |
| ESP32-C | (45, 2) | Control node (LCD/Servo/Buttons) |
| Power block | (4, 4) | 5V 3A supplies |

---

## 5) GPIO Mapping (ESP32 WROOM)

### ESP32-A (Zone A: North + West)

- IR-N: GPIO34 (input-only)
- US-N TRIG: GPIO25
- US-N ECHO: GPIO35 (input-only, via divider)
- IR-W: GPIO36 (input-only)
- US-W TRIG: GPIO26
- US-W ECHO: GPIO39 (input-only, via divider)
- LED-N (R/Y/G): GPIO13 / GPIO14 / GPIO16
- LED-W (R/Y/G): GPIO17 / GPIO18 / GPIO19

### ESP32-B (Zone B: South + East)

- IR-S: GPIO34 (input-only)
- US-S TRIG: GPIO25
- US-S ECHO: GPIO35 (input-only, via divider)
- IR-E: GPIO36 (input-only)
- US-E TRIG: GPIO26
- US-E ECHO: GPIO39 (input-only, via divider)
- LED-S (R/Y/G): GPIO13 / GPIO14 / GPIO16
- LED-E (R/Y/G): GPIO17 / GPIO18 / GPIO19

### ESP32-C (Control / Display)

- LCD I2C: SDA GPIO21, SCL GPIO22
- Servo Gate A: GPIO18 (PWM)
- Servo Gate B: GPIO19 (PWM)
- Buzzer 1: GPIO32
- Buzzer 2: GPIO33
- Button 1 (Emergency): GPIO23
- Button 2 (Congestion): GPIO25
- Button 3 (Reset): GPIO26
- Button 4 (Manual override): GPIO27

---

## 6) Wiring Plan (Electrical)

### LEDs (5mm)
- Use 220-330 ohm resistor per LED
- Each traffic light has 3 LEDs (R/Y/G)
- Common GND for each light cluster

### IR Sensors (FC-51)
- VCC to 3.3V
- GND to GND
- OUT to GPIO34/36 (input-only)

### Ultrasonic HC-SR04
- VCC to 5V
- GND to GND
- TRIG to GPIO25/26 (output)
- ECHO to GPIO35/39 through voltage divider (5V to 3.3V)

Voltage divider: 1k (top) + 2k (bottom) to GND

### Servo Motors (SG90)
- Red to external 5V
- Brown/Black to GND
- Signal to GPIO18/19
- Tie GND with ESP32-C

### LCD I2C 16x2
- VCC to 5V (or 3.3V if stable)
- GND to GND
- SDA to GPIO21
- SCL to GPIO22

### Buzzers (Active)
- If buzzer draws >20mA, use NPN transistor + 1k base resistor
- Otherwise direct GPIO32/33 with 100 ohm resistor

### Buttons
- Connect button to GND and GPIO input
- Use internal pull-ups in code

---

## 7) Power Distribution

- Two 5V 3A supplies
  - Supply 1: ESP32-A + ESP32-B + LEDs
  - Supply 2: ESP32-C + Servo motors + LCD
- All grounds must be common
- Avoid powering servos directly from ESP32

---

## 8) Assembly Steps (Physical)

1. Mark roads and intersection on foam board (masking tape).
2. Mount IR + ultrasonic sensors at listed coordinates.
3. Install LED traffic clusters at each corner of the intersection.
4. Mount servo gates on North and East entry points.
5. Fix LCD + buttons + buzzers on front edge.
6. Place ESP32 boards near their zone sensors.
7. Route wires along road edges using tape.
8. Connect power last and verify voltage rails.

---

## 9) Validation Checklist

- IR sensors trigger when object passes.
- Ultrasonic reports distance changes (queue length).
- LEDs respond correctly to test signal changes.
- Servo gates open/close without brownout.
- LCD updates with test text.
- Buttons trigger correct events.
- All grounds connected.

---

## 10) Notes

- No LED strips are used.
- All wiring and placement are optimized for live demo visibility.
- This layout matches ESP32 WROOM constraints and safe GPIO usage.
