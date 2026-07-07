import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}", "Prefer": "count=exact"}
r = httpx.get(f"{url}/rest/v1/live_intersection_state?limit=1", headers=headers)
print("live_intersection_state:", r.headers.get("content-range"))
r = httpx.get(f"{url}/rest/v1/traffic_history?limit=1", headers=headers)
print("traffic_history:", r.headers.get("content-range"))
