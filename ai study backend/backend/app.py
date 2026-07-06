import os
import logging
from logging.handlers import RotatingFileHandler
from contextlib import asynccontextmanager
from fastapi import FastAPI, status
from fastapi.responses import PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routes.predict import router as predict_router
from services.predictor import predictor_service

# 1. Setup Logging
os.makedirs(settings.LOG_DIR, exist_ok=True)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app")

# File log handler
file_handler = RotatingFileHandler(
    settings.LOG_FILE,
    maxBytes=10*1024*1024, # 10 MB
    backupCount=5
)
formatter = logging.Formatter("[%(asctime)s] %(levelname)s in %(name)s: %(message)s")
file_handler.setFormatter(formatter)
logger.addHandler(file_handler)

# 2. Lifecycle manager
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure models and datasets are preloaded
    logger.info("Initializing Predictor Service and loading models...")
    healthy = predictor_service.is_healthy()
    if healthy:
        logger.info("Models and datasets loaded successfully on startup.")
    else:
        logger.error("Failed to load models or datasets on startup.")
    yield
    logger.info("Shutting down AI Study Assistant API.")

# 3. Create FastAPI app
app = FastAPI(
    title=settings.APP_TITLE,
    version=settings.APP_VERSION,
    description="A professional backend for AI Study Assistant analyzing question difficulty and semantic details.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# 4. Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 5. Include API Routers
app.include_router(predict_router)

# 6. Basic Endpoints
@app.get("/", response_class=PlainTextResponse, status_code=status.HTTP_200_OK)
async def get_root():
    return "AI Study Assistant Backend Running"

@app.get("/health", status_code=status.HTTP_200_OK)
async def get_health():
    is_healthy = predictor_service.is_healthy()
    status_str = "healthy" if is_healthy else "unhealthy"
    model_str = "loaded" if predictor_service.model_loaded else "not_loaded"
    vectorizer_str = "loaded" if predictor_service.vectorizer_loaded else "not_loaded"
    
    return {
        "status": status_str,
        "model": model_str,
        "vectorizer": vectorizer_str
    }

if __name__ == "__main__":
    import uvicorn
    # Create static and logs directories if they do not exist
    os.makedirs(os.path.join(settings.BACKEND_DIR, "static"), exist_ok=True)
    os.makedirs(os.path.join(settings.BACKEND_DIR, "logs"), exist_ok=True)
    
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
