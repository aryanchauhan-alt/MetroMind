import os
import httpx
from dotenv import load_dotenv
import datetime
import threading

load_dotenv()

class SupabaseService:
    def __init__(self):
        self.url = os.getenv("SUPABASE_URL", "")
        self.key = os.getenv("SUPABASE_KEY", "")
        self.active_session_id = None
        self.enabled = False

        if self.url and self.key:
            self.enabled = True
            self.headers = {
                "apikey": self.key,
                "Authorization": f"Bearer {self.key}",
                "Content-Type": "application/json",
                "Prefer": "return=representation"
            }
            try:
                self.start_session()
                print("[SupabaseService] Connected successfully. Active Session:", self.active_session_id)
            except Exception as e:
                print(f"[SupabaseService] Failed to initialize: {e}")
        else:
            print("[SupabaseService] SUPABASE_URL or SUPABASE_KEY not found in .env. Operating in local mode.")

    def start_session(self):
        if not self.enabled: return
        try:
            payload = {"name": f"MetroMind Demo {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"}
            res = httpx.post(f"{self.url}/rest/v1/sessions", headers=self.headers, json=payload, timeout=10.0)
            res.raise_for_status()
            self.active_session_id = res.json()[0]['id']
        except Exception as e:
            print(f"[SupabaseService] Error starting session: {e}")

    def log_live_state(self, state_dict: dict):
        if not self.enabled or not self.active_session_id: return
        def _post():
            try:
                state_dict['session_id'] = self.active_session_id
                httpx.post(f"{self.url}/rest/v1/live_intersection_state", headers=self.headers, json=state_dict, timeout=5.0)
            except Exception as e:
                pass
        threading.Thread(target=_post, daemon=True).start()

    def log_event(self, event_type: str, road: str, severity: str, description: str):
        if not self.enabled or not self.active_session_id: return
        def _post():
            try:
                payload = {
                    "session_id": self.active_session_id,
                    "event_type": event_type,
                    "road": road,
                    "severity": severity,
                    "description": description
                }
                httpx.post(f"{self.url}/rest/v1/event_logs", headers=self.headers, json=payload, timeout=5.0)
            except Exception as e:
                pass
        threading.Thread(target=_post, daemon=True).start()

    def log_traffic_history(self, history_dict: dict):
        if not self.enabled or not self.active_session_id: return
        def _post():
            try:
                history_dict['session_id'] = self.active_session_id
                httpx.post(f"{self.url}/rest/v1/traffic_history", headers=self.headers, json=history_dict, timeout=5.0)
            except Exception as e:
                pass
        threading.Thread(target=_post, daemon=True).start()

    def get_table(self, table_name: str, query_params: str = ""):
        if not self.enabled: return []
        try:
            res = httpx.get(f"{self.url}/rest/v1/{table_name}?{query_params}", headers=self.headers, timeout=5.0)
            res.raise_for_status()
            return res.json()
        except Exception as e:
            print(f"[SupabaseService] Failed to get table {table_name}: {e}")
            return []

supabase_client = SupabaseService()
