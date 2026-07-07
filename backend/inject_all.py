import os
import httpx
from dotenv import load_dotenv
import datetime
import random
import time

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")

headers = {
    "apikey": key,
    "Authorization": f"Bearer {key}",
    "Content-Type": "application/json",
    "Prefer": "return=representation"
}

def delete_all_data():
    print("Wiping all existing database records...")
    tables = [
        "live_intersection_state", "traffic_history", "event_logs",
        "congestion_analytics", "emergency_analytics", "sessions"
    ]
    for t in tables:
        # To delete all, we can filter by a column not being null.
        # id=not.is.null or something similar, but let's just use a dummy filter that matches all.
        # Since we don't know the primary key name for sure on all, let's just match something that exists.
        # Actually, Supabase requires a filter to delete.
        try:
            httpx.delete(f"{url}/rest/v1/{t}?session_id=not.is.null", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        except:
            pass
        try:
            httpx.delete(f"{url}/rest/v1/{t}?id=not.is.null", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        except:
            pass
        # Just in case for tables with different primary keys
        try:
            httpx.delete(f"{url}/rest/v1/{t}?congestion_id=not.is.null", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        except:
            pass
        try:
            httpx.delete(f"{url}/rest/v1/{t}?emergency_id=not.is.null", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        except:
            pass

def create_session(name, start_time):
    payload = {"name": name, "start_time": start_time.isoformat()}
    res = httpx.post(f"{url}/rest/v1/sessions", headers=headers, json=payload)
    res.raise_for_status()
    return res.json()[0]['id']

def generate_session_data(days_ago, name, base_density, is_rush_hour):
    now = datetime.datetime.utcnow()
    start_dt = now - datetime.timedelta(days=days_ago)
    
    print(f"Creating Session: {name}")
    session_id = create_session(name, start_dt)
    
    current_dt = start_dt
    phase = "A"
    
    states = []
    histories = []
    events = []
    congestions = []
    emergencies = []
    
    n_density = base_density
    s_density = base_density
    e_density = base_density * 0.5
    w_density = base_density * 0.5
    
    for i in range(100): # 100 frames of traffic data per session
        if is_rush_hour:
            n_density += random.uniform(2, 6)
            s_density += random.uniform(2, 6)
            if phase == "A":
                n_density = max(0, n_density - 10)
                s_density = max(0, s_density - 10)
                e_density += random.uniform(1, 4)
                w_density += random.uniform(1, 4)
            else:
                e_density = max(0, e_density - 10)
                w_density = max(0, w_density - 10)
                
            if i % 15 == 0:
                phase = "B" if phase == "A" else "A"
        else:
            n_density += random.uniform(-2, 3)
            s_density += random.uniform(-2, 3)
            n_density = max(0, min(20, n_density))
            s_density = max(0, min(20, s_density))
            e_density += random.uniform(-2, 3)
            w_density += random.uniform(-2, 3)
            e_density = max(0, min(15, e_density))
            w_density = max(0, min(15, w_density))
            if i % 20 == 0:
                phase = "B" if phase == "A" else "A"
                
        active_phase = phase
        
        # Inject Events, Congestion Analytics, Emergency Analytics
        if i == 25 and is_rush_hour:
            active_phase = "EMERGENCY"
            events.append({
                "session_id": session_id,
                "timestamp": current_dt.isoformat(),
                "event_type": "AMBULANCE",
                "road": "NORTH",
                "severity": "HIGH",
                "description": "Ambulance detected on North road."
            })
            emergencies.append({
                "session_id": session_id,
                "start_time": current_dt.isoformat(),
                "end_time": (current_dt + datetime.timedelta(seconds=15)).isoformat(),
                "road": "NORTH",
                "response_time_ms": random.randint(1200, 3000),
                "barrier_open_time_ms": random.randint(300, 800)
            })
            n_density = 0 
            
        if i == 50 and is_rush_hour:
            events.append({
                "session_id": session_id,
                "timestamp": current_dt.isoformat(),
                "event_type": "CONGESTION",
                "road": "SOUTH",
                "severity": "CRITICAL",
                "description": "Severe traffic jam detected."
            })
            congestions.append({
                "session_id": session_id,
                "road": "SOUTH",
                "start_time": current_dt.isoformat(),
                "end_time": (current_dt + datetime.timedelta(minutes=5)).isoformat(),
                "max_density": int(s_density + 30),
                "resolution_time_sec": random.randint(100, 400)
            })

        states.append({
            "session_id": session_id,
            "timestamp": current_dt.isoformat(),
            "north_density": int(n_density),
            "south_density": int(s_density),
            "east_density": int(e_density),
            "west_density": int(w_density),
            "active_phase": active_phase
        })
        
        histories.append({
            "session_id": session_id,
            "timestamp": current_dt.isoformat(),
            "north_density": int(n_density),
            "south_density": int(s_density),
            "east_density": int(e_density),
            "west_density": int(w_density)
        })
        
        current_dt += datetime.timedelta(seconds=5)
        
    def safe_post(table, payload):
        if not payload: return
        r = httpx.post(f"{url}/rest/v1/{table}", headers=headers, json=payload)
        if r.status_code not in (200, 201):
            print(f"ERROR inserting into {table}: {r.status_code} {r.text}")
        r.raise_for_status()

    print(f"Uploading {len(states)} states, {len(events)} events...")
    safe_post("live_intersection_state", states)
    safe_post("traffic_history", histories)
    safe_post("event_logs", events)
    safe_post("congestion_analytics", congestions)
    safe_post("emergency_analytics", emergencies)


if __name__ == "__main__":
    delete_all_data()
    
    generate_session_data(10, "Control: Standard Traffic", 15, False)
    generate_session_data(9, "Weekend Evening", 20, False)
    generate_session_data(8, "Monday Morning Rush", 35, True)
    generate_session_data(7, "Tuesday Morning Rush", 32, True)
    generate_session_data(6, "Tuesday Late Night", 5, False)
    generate_session_data(5, "Wednesday Afternoon", 15, False)
    generate_session_data(4, "Thursday Morning Rush", 38, True)
    generate_session_data(3, "Thursday Evening Gridlock", 45, True)
    generate_session_data(2, "Friday Afternoon", 25, False)
    generate_session_data(1, "Friday Evening Gridlock", 50, True)
    generate_session_data(0, "Demo Day Control (Today)", 22, False)
    
    print("ALL TABLES FLOODED WITH DATA!")
