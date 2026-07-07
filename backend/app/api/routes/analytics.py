from fastapi import APIRouter
from app.services.supabase_service import supabase_client
from pydantic import BaseModel
from typing import List, Dict, Any

router = APIRouter(tags=["analytics"])

@router.get("/sessions")
async def get_sessions():
    if not supabase_client.enabled:
        return {"status": "error", "message": "Supabase not connected"}
    
    data = supabase_client.get_table('sessions', 'select=*&order=start_time.desc&limit=10')
    return data

@router.get("/replay/{session_id}")
async def get_replay_data(session_id: str):
    if not supabase_client.enabled:
        return {"status": "error", "message": "Supabase not connected"}
        
    states = supabase_client.get_table('live_intersection_state', f"select=*&session_id=eq.{session_id}&order=timestamp.asc")
    events = supabase_client.get_table('event_logs', f"select=*&session_id=eq.{session_id}&order=timestamp.asc")
    
    return {
        "states": states,
        "events": events
    }

@router.get("/memory/compare")
async def compare_sessions():
    if not supabase_client.enabled:
        return {"status": "error", "message": "Supabase not connected"}
        
    sessions = supabase_client.get_table('sessions', 'select=id&order=start_time.desc&limit=2')
    
    if len(sessions) < 2:
        return {"status": "insufficient_data", "message": "Need at least 2 sessions to compare"}
        
    latest_id = sessions[0]['id']
    previous_id = sessions[1]['id']
    
    # Get averages for latest
    latest_hist = supabase_client.get_table('traffic_history', f"select=*&session_id=eq.{latest_id}")
    prev_hist = supabase_client.get_table('traffic_history', f"select=*&session_id=eq.{previous_id}")
    
    def calc_avgs(hist_data):
        if not hist_data: return {"avg_density": 0, "peak": 0}
        total = sum([h['north_density'] + h['south_density'] + h['east_density'] + h['west_density'] for h in hist_data])
        peak = max([h['north_density'] + h['south_density'] + h['east_density'] + h['west_density'] for h in hist_data])
        return {"avg_density": total / (len(hist_data) * 4), "peak": peak}
        
    return {
        "latest": calc_avgs(latest_hist),
        "previous": calc_avgs(prev_hist)
    }

@router.get("/advanced")
async def get_advanced_analytics():
    if not supabase_client.enabled:
        return {"status": "error", "message": "Supabase not connected"}
        
    congestions = supabase_client.get_table('congestion_analytics', 'select=*&order=start_time.desc&limit=10')
    emergencies = supabase_client.get_table('emergency_analytics', 'select=*&order=start_time.desc&limit=10')
    
    return {
        "congestions": congestions,
        "emergencies": emergencies
    }

