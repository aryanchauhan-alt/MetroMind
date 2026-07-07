import os, httpx, json
from dotenv import load_dotenv
load_dotenv()
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
r = httpx.get(f"{url}/rest/v1/", headers={"apikey": key})
data = r.json()
schemas = data.get('components', {}).get('schemas', {})
print(list(schemas.keys()))
