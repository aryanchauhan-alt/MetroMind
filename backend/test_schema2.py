import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}

hist = {
    "session_id": "9f39f8ae-c616-491e-9ef9-02a11f654386",
    "timestamp": "2026-06-05T06:41:11.642862+00:00",
    "north_density": 10.5,
    "south_density": 10.5,
    "east_density": 10.5,
    "west_density": 10.5
}
r = httpx.post(f"{url}/rest/v1/traffic_history", headers=headers, json=[hist])
print("traffic_history:", r.text)

state = {
    "session_id": "9f39f8ae-c616-491e-9ef9-02a11f654386",
    "timestamp": "2026-06-05T06:41:11.642862+00:00",
    "north_density": 10.5,
    "south_density": 10.5,
    "east_density": 10.5,
    "west_density": 10.5,
    "active_phase": "A"
}
r = httpx.post(f"{url}/rest/v1/live_intersection_state", headers=headers, json=[state])
print("live_intersection_state:", r.text)

cong = {
    "session_id": "9f39f8ae-c616-491e-9ef9-02a11f654386",
    "road": "SOUTH",
    "start_time": "2026-06-05T06:41:11.642862+00:00",
    "end_time": "2026-06-05T06:41:11.642862+00:00",
    "max_density": 40.5,
    "resolution_time_sec": 120
}
r = httpx.post(f"{url}/rest/v1/congestion_analytics", headers=headers, json=[cong])
print("congestion_analytics:", r.text)

