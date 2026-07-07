import os, httpx
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}", "Prefer": "count=exact"}
for t in ["sessions", "live_intersection_state", "traffic_history", "event_logs", "congestion_analytics", "emergency_analytics"]:
    r = httpx.get(f"{url}/rest/v1/{t}?limit=1", headers=headers)
    print(t, r.headers.get("content-range"))
