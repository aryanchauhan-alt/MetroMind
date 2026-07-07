from pydantic_settings import BaseSettings
from typing import List
from functools import lru_cache


class Settings(BaseSettings):
    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = True
    reload: bool = True

    # CORS
    cors_origins: List[str] = ["*"]

    # Graph
    graph_location: str = "Koramangala, Bengaluru, India"
    graph_network_type: str = "drive"
    graph_cache_enabled: bool = True

    # Algorithms
    max_tsp_nodes: int = 12
    algorithm_step_delay_ms: int = 100

    # MQTT
    mqtt_broker_url: str = "localhost"
    mqtt_port: int = 1883
    mqtt_username: str = ""
    mqtt_password: str = ""

    # Supabase
    supabase_url: str = ""
    supabase_key: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()
