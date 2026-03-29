"""FastAPI application for Piping Leak Detection System."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers.predictions import router as predictions_router
from .services.model_service import model_service
from .schemas import HealthResponse

app = FastAPI(
    title="Piping Leak Detection API",
    description="AI/ML-powered predictive leak detection for oil & gas piping infrastructure",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predictions_router)


@app.on_event("startup")
async def startup():
    """Load ML models on startup."""
    model_service.load_models()


@app.get("/health", response_model=HealthResponse)
async def health_check():
    return {
        "status": "healthy",
        "models_loaded": model_service.loaded,
        "model_names": list(model_service.models.keys()),
    }


@app.get("/")
async def root():
    return {
        "message": "Piping Leak Detection API",
        "docs": "/docs",
        "health": "/health",
    }
