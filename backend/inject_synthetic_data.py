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

def create_session(name, start_time):
    payload = {"name": name, "start_time": start_time.isoformat()}
    res = httpx.post(f"{url}/rest/v1/sessions", headers=headers, json=payload)
    res.raise_for_status()
    return res.json()[0]['id']

def insert_event(session_id, dt, event_type, road, severity, description):
    payload = {
        "session_id": session_id,
        "timestamp": dt.isoformat(),
        "event_type": event_type,
        "road": road,
        "severity": severity,
        "description": description
    }
    httpx.post(f"{url}/rest/v1/event_logs", headers=headers, json=payload)

def generate_session_data(days_ago, name, base_density, is_rush_hour):
    now = datetime.datetime.utcnow()
    start_dt = now - datetime.timedelta(days=days_ago)
    
    print(f"Creating Session: {name}")
    session_id = create_session(name, start_dt)
    
    current_dt = start_dt
    phase = "A"
    
    states = []
    histories = []
    
    n_density = base_density
    s_density = base_density
    e_density = base_density * 0.5
    w_density = base_density * 0.5
    
    for i in range(50):
        if is_rush_hour:
            n_density += random.uniform(2, 5)
            s_density += random.uniform(2, 5)
            if phase == "A":
                n_density = max(0, n_density - 8)
                s_density = max(0, s_density - 8)
                e_density += random.uniform(1, 3)
                w_density += random.uniform(1, 3)
            else:
                e_density = max(0, e_density - 8)
                w_density = max(0, w_density - 8)
                
            if i % 10 == 0:
                phase = "B" if phase == "A" else "A"
        else:
            n_density += random.uniform(-1, 2)
            s_density += random.uniform(-1, 2)
            n_density = max(0, min(15, n_density))
            s_density = max(0, min(15, s_density))
            e_density += random.uniform(-1, 2)
            w_density += random.uniform(-1, 2)
            e_density = max(0, min(10, e_density))
            w_density = max(0, min(10, w_density))
            if i % 15 == 0:
                phase = "B" if phase == "A" else "A"
                
        active_phase = phase
        if i == 25 and is_rush_hour:
            active_phase = "EMERGENCY"
            insert_event(session_id, current_dt, "AMBULANCE", "NORTH", "HIGH", "Ambulance approaching from North. Preempting phase A.")
            n_density = 0 
            
        states.append({
            "session_id": session_id,
            "timestamp": current_dt.isoformat(),
            "north_density": n_density,
            "south_density": s_density,
            "east_density": e_density,
            "west_density": w_density,
            "active_phase": active_phase
        })
        
        histories.append({
            "session_id": session_id,
            "timestamp": current_dt.isoformat(),
            "north_density": n_density,
            "south_density": s_density,
            "east_density": e_density,
            "west_density": w_density
        })
        
        current_dt += datetime.timedelta(seconds=5)
        
    print(f"Uploading {len(states)} rows to live_intersection_state")
    httpx.post(f"{url}/rest/v1/live_intersection_state", headers=headers, json=states)
    print(f"Uploading {len(histories)} rows to traffic_history")
    httpx.post(f"{url}/rest/v1/traffic_history", headers=headers, json=histories)


if __name__ == "__main__":
    generate_session_data(4, "Monday Morning Rush", 30, True)
    generate_session_data(3, "Tuesday Late Night", 5, False)
    generate_session_data(2, "Wednesday Afternoon", 15, False)
    generate_session_data(1, "Thursday Evening Gridlock", 40, True)
    generate_session_data(0, "Friday Demonstration (Today)", 20, False)
    print("ALL SYNTHETIC DATA INJECTED SUCCESSFULLY!")
