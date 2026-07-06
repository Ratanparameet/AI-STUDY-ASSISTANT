import os

class Settings:
    APP_TITLE = "AI Study Assistant API"
    APP_VERSION = "1.0.0"
    
    # Path settings
    BACKEND_DIR = os.path.dirname(os.path.abspath(__file__)) # ai study backend/backend
    WORKSPACE_DIR = os.path.abspath(os.path.join(BACKEND_DIR, "..", "..")) # c:\Users\ABC\Desktop\AI STUDY ASSISTANCE
    
    DATASET_MODELS_DIR = os.path.join(WORKSPACE_DIR, "DATASET", "models")
    DATASET_AUGMENTED_DIR = os.path.join(WORKSPACE_DIR, "DATASET", "augmented")
    
    MODEL_PATH = os.path.join(DATASET_MODELS_DIR, "best_model.pkl")
    VECTORIZER_PATH = os.path.join(DATASET_MODELS_DIR, "tfidf_vectorizer.pkl")
    
    # CORS Origins
    CORS_ORIGINS = [
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:3000",
        "http://localhost:3000"
    ]
    
    # Logging
    LOG_DIR = os.path.join(BACKEND_DIR, "logs")
    LOG_FILE = os.path.join(LOG_DIR, "app.log")

settings = Settings()
