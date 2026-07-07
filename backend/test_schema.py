import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}"}
r = httpx.get(f"{url}/rest/v1/congestion_analytics?limit=1", headers=headers)
print("congestion:", json.dumps(r.json(), indent=2))
r = httpx.get(f"{url}/rest/v1/emergency_analytics?limit=1", headers=headers)
print("emergency:", json.dumps(r.json(), indent=2))
