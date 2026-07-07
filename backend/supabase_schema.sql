-- MetroMind Supabase Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Sessions Table (for Traffic Memory & Demo Tracking)
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    start_time TIMESTAMPTZ DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    name TEXT
);

-- 2. Live Intersection State (Every 1s tick during a session)
CREATE TABLE live_intersection_state (
    id SERIAL PRIMARY KEY,
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    intersection_id TEXT DEFAULT 'INT_01',
    north_ir BOOLEAN,
    south_ir BOOLEAN,
    east_ir BOOLEAN,
    west_ir BOOLEAN,
    north_distance FLOAT,
    south_distance FLOAT,
    east_distance FLOAT,
    west_distance FLOAT,
    north_density INT,
    south_density INT,
    east_density INT,
    west_density INT,
    active_phase TEXT,
    led1_state TEXT,
    led2_state TEXT,
    led3_state TEXT,
    led4_state TEXT,
    barrier_1_state TEXT,
    barrier_2_state TEXT,
    emergency_mode BOOLEAN,
    congestion_mode BOOLEAN,
    algorithm_used TEXT,
    city_health_score FLOAT
);

-- 3. Event Logs (State changes, overrides, detections)
CREATE TABLE event_logs (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    event_type TEXT, -- e.g., CONGESTION, EMERGENCY, PHASE_CHANGE, MANUAL_OVERRIDE
    road TEXT,
    severity TEXT,
    description TEXT
);

-- 4. Traffic History (Averaged/Aggregated densities for fast graphing)
CREATE TABLE traffic_history (
    id SERIAL PRIMARY KEY,
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    north_density INT,
    south_density INT,
    east_density INT,
    west_density INT,
    phase TEXT,
    emergency BOOLEAN
);

-- 5. Emergency Analytics (Response Times)
CREATE TABLE emergency_analytics (
    emergency_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    road TEXT,
    response_time_ms INT,
    barrier_open_time_ms INT
);

-- 6. Congestion Analytics (Resolution Times & Peaks)
CREATE TABLE congestion_analytics (
    congestion_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    road TEXT,
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    max_density INT,
    resolution_time_sec INT
);

-- INDEXES for fast querying
CREATE INDEX idx_live_state_session ON live_intersection_state(session_id, timestamp);
CREATE INDEX idx_event_logs_session ON event_logs(session_id, timestamp);
CREATE INDEX idx_traffic_history_session ON traffic_history(session_id, timestamp);
