from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from services.predictor import predictor_service
import logging

logger = logging.getLogger("app.routes.predict")
router = APIRouter()

class PredictRequest(BaseModel):
    question: str = Field(..., description="The study question to predict and search lookup.")

class PredictResponse(BaseModel):
    difficulty: str
    confidence: float
    subject: str
    chapter: str
    topic: str
    question_type: str
    answer: str
    keywords: str
    explanation: str

@router.post(
    "/predict",
    response_model=PredictResponse,
    status_code=status.HTTP_200_OK,
    summary="Predict Difficulty and Find Semantic Answer"
)
async def predict_question(payload: PredictRequest):
    if not predictor_service.is_healthy():
        logger.error("Predictor service is unhealthy or not loaded.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model files are not loaded or missing. Ensure pkl files exist in DATASET/models/."
        )
    
    question_text = payload.question.strip()
    if not question_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question textbox cannot be empty."
        )
        
    try:
        results = predictor_service.predict(question_text)
        return results
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        logger.exception("Prediction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction Failed: {str(e)}"
        )
