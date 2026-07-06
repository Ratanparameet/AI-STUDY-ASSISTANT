# AI Study Assistant Backend

A professional, production-ready FastAPI backend for the AI Study Assistant. This service loads a pre-trained TF-IDF vectorizer and Logistic Regression classifier (`best_model.pkl` and `tfidf_vectorizer.pkl`) from the `DATASET/models/` folder and performs semantic Q&A matching on the augmented dataset (`DATASET/augmented/`) using Cosine Similarity.

## 📁 Folder Structure

```
backend/
├── app.py                 # FastAPI application and routing entry point
├── requirements.txt       # Backend dependencies
├── config.py              # Configuration and settings management
├── routes/
│   └── predict.py         # POST /predict route handler
├── services/
│   └── predictor.py       # Core prediction and semantic search logic (Singleton)
├── utils/
│   └── helper.py          # Helper text cleaning and utilities
├── static/                # Static asset hosting (empty folder)
├── logs/                  # Application output log files
└── README.md              # Project documentation, Installation, and Run Guides
```

---

## 🛠️ Installation Guide

### Prerequisites
- **Python 3.8+** installed on your system.
- Dependencies listed in `requirements.txt`.

### Step 1: Clone or Navigate to the Directory
Ensure you are in the backend directory:
```powershell
cd "ai study backend/backend"
```

### Step 2: Install Dependencies
Install all required libraries using `pip`:
```powershell
pip install -r requirements.txt
```

---

## 🚀 Run Guide

### Step 1: Start the FastAPI Server
To launch the backend local development server:
```powershell
uvicorn app:app --reload
```
The server will start running on [http://127.0.0.1:8000](http://127.0.0.1:8000).

### Step 2: Access the API Documentation
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Alternative ReDoc**: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

---

## 📦 Deployment Guide

### Local Production Setup
For running the backend in a production-like local environment:
1. Run without hot-reloading:
   ```powershell
   uvicorn app:app --host 0.0.0.0 --port 8000 --workers 4
   ```
2. The logs will be saved to `logs/app.log` with a max size of 10MB per file and a backup cycle of 5 files.

### Cloud Deployment (Docker)
1. Create a `Dockerfile` in `backend/`:
   ```dockerfile
   FROM python:3.9-slim
   WORKDIR /app
   COPY requirements.txt .
   RUN pip install --no-cache-dir -r requirements.txt
   COPY . .
   EXPOSE 8000
   CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
   ```
2. Build and run:
   ```bash
   docker build -t ai-study-backend .
   docker run -d -p 8000:8000 --name study-backend-container ai-study-backend
   ```

---

## 🔌 API Documentation

### 1. Root Greeting
* **Endpoint**: `GET /`
* **Response**: `AI Study Assistant Backend Running` (Plain Text)

### 2. Health Status Check
* **Endpoint**: `GET /health`
* **Response JSON**:
  ```json
  {
    "status": "healthy",
    "model": "loaded",
    "vectorizer": "loaded"
  }
  ```

### 3. Machine Learning Predict and Lookup
* **Endpoint**: `POST /predict`
* **Headers**: `Content-Type: application/json`
* **Request JSON**:
  ```json
  {
    "question": "Explain Patch Antenna"
  }
  ```
* **Response JSON Example**:
  ```json
  {
    "difficulty": "Medium",
    "confidence": 96.35,
    "subject": "Antennas",
    "chapter": "Patch Antenna",
    "topic": "Microstrip",
    "question_type": "Theory",
    "answer": "Complete explanation of patch antenna...",
    "keywords": "patch antenna, microstrip",
    "explanation": "Pedagogical Analysis..."
  }
  ```

---

## 🌟 Security and CORS Configurations
- CORS is preconfigured to accept requests from:
  - `http://127.0.0.1:5500` (Default Live Server)
  - `http://localhost:5500`
  - `http://127.0.0.1:3000`
  - `http://localhost:3000`
