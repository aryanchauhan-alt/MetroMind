import os
import random
import datetime
import httpx
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Supabase credentials not found!")
    exit(1)

headers = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

print("Connected to Supabase. Flooding with fake data...")

def post(table, data):
    try:
        res = httpx.post(f"{SUPABASE_URL}/rest/v1/{table}", headers=headers, json=data, timeout=10.0)
        res.raise_for_status()
        return res.json()
    except Exception as e:
        print(f"Error posting to {table}: {e}")
        return None

# 1. Create 5 fake sessions
sessions = []
for i in range(5):
    start_time = datetime.datetime.now() - datetime.timedelta(hours=i*2)
    payload = {"name": f"MetroMind Demo {start_time.strftime('%Y-%m-%d %H:%M:%S')}", "start_time": start_time.isoformat()}
    res = post("sessions", payload)
    if res:
        sessions.append(res[0])

if len(sessions) < 2:
    print("Failed to create enough sessions.")
    exit(1)

print(f"Created {len(sessions)} sessions.")

# 2. Add traffic history for the latest 2 sessions (for compare)
for i in range(2):
    session = sessions[i]
    history = []
    for j in range(20):
        timestamp = (datetime.datetime.fromisoformat(session['start_time']) + datetime.timedelta(minutes=j*2)).isoformat()
        base_density = 40 if i == 0 else 60 # Latest has less density
        history.append({
            "session_id": session['id'],
            "north_density": base_density + random.randint(-10, 30),
            "south_density": base_density + random.randint(-10, 30),
            "east_density": base_density + random.randint(-10, 30),
            "west_density": base_density + random.randint(-10, 30),
            "timestamp": timestamp
        })
    post("traffic_history", history)

print("Created traffic history.")

# 3. Add Advanced Analytics (Congestions and Emergencies)
congestions = []
emergencies = []

for i in range(10):
    start_time = datetime.datetime.now() - datetime.timedelta(minutes=random.randint(10, 1000))
    congestions.append({
        "start_time": start_time.isoformat(),
        "max_density": random.randint(50, 150),
        "resolution_time_sec": random.randint(20, 120)
    })
    
    start_time2 = datetime.datetime.now() - datetime.timedelta(minutes=random.randint(10, 1000))
    emergencies.append({
        "start_time": start_time2.isoformat(),
        "response_time_ms": random.randint(500, 2000),
        "barrier_open_time_ms": random.randint(300, 1000)
    })

post("congestion_analytics", congestions)
post("emergency_analytics", emergencies)

print("Created advanced analytics.")

# 4. Add Live State & Event Logs for the latest session (for replay)
latest_session = sessions[0]
states = []
events = []

for j in range(10):
    timestamp = (datetime.datetime.fromisoformat(latest_session['start_time']) + datetime.timedelta(seconds=j*10)).isoformat()
    states.append({
        "session_id": latest_session['id'],
        "timestamp": timestamp,
        "phase_a_active": j % 2 == 0,
        "phase_b_active": j % 2 != 0,
        "active_road": "North-South" if j % 2 == 0 else "East-West",
        "ns_green_time": 30,
        "ew_green_time": 30,
        "ns_vehicles": random.randint(5, 20),
        "ew_vehicles": random.randint(5, 20)
    })
    
    events.append({
        "session_id": latest_session['id'],
        "timestamp": timestamp,
        "event_type": "Phase Change",
        "road": "Intersection",
        "severity": "Info",
        "description": f"Phase changed to {'North-South' if j % 2 == 0 else 'East-West'}"
    })

post("live_intersection_state", states)
post("event_logs", events)

print("Created live state and event logs.")
print("Successfully flooded Supabase with fake data!")
