import os, httpx
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}
state = {
    "session_id": "9f39f8ae-c616-491e-9ef9-02a11f654386",
    "timestamp": "2026-06-05T06:41:11.642862+00:00",
    "north_density": 10,
    "south_density": 10,
    "east_density": 10,
    "west_density": 10,
    "active_phase": "A"
}
r = httpx.post(f"{url}/rest/v1/live_intersection_state", headers=headers, json=[state])
print("status:", r.status_code)
print("text:", r.text)
