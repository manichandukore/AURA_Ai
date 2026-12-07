from typing import Optional
from app.schemas.base import CamelModel


class DatabaseHealth(CamelModel):
    connected: bool
    dialect: str
    latency_ms: float
    error: Optional[str] = None


class SystemHealthResponse(CamelModel):
    status: str
    app: str
    version: str
    environment: str
    timestamp: str
    database: DatabaseHealth


class HealthResponse(CamelModel):
    status: str
    timestamp: str

