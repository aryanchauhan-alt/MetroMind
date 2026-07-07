import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}"}
r = httpx.get(f"{url}/rest/v1/live_intersection_state?session_id=eq.9f39f8ae-c616-491e-9ef9-02a11f654386", headers=headers)
print("count:", len(r.json()))
print("response:", r.text[:200])
