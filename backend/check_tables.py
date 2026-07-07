import os, httpx
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
headers = {"apikey": key, "Authorization": f"Bearer {key}"}

for table in ["congestion_analytics", "emergency_analytics"]:
    r = httpx.get(f"{url}/rest/v1/{table}?limit=1", headers=headers)
    print(table, r.status_code, r.text)

