import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}"}
r = httpx.get(f"{url}/rest/v1/live_intersection_state?select=session_id&limit=200", headers=headers)
ids = list(set([row["session_id"] for row in r.json()]))
print("session_ids in live_intersection_state:", ids)
