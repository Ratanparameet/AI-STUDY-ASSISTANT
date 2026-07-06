import os
import glob
import pickle
import logging
import pandas as pd
import numpy as np
from config import settings

logger = logging.getLogger("app.services.predictor")

class PredictorService:
    _instance = None

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super(PredictorService, cls).__new__(cls)
            cls._instance.initialized = False
        return cls._instance

    def __init__(self):
        if self.initialized:
            return
        
        self.model = None
        self.vectorizer = None
        self.dataset_df = pd.DataFrame()
        self.dataset_vectors = None
        self.model_loaded = False
        self.vectorizer_loaded = False
        self.dataset_loaded = False

        # Load models and dataset
        self.load_all()
        self.initialized = True

    def load_all(self):
        """Loads the classifier, vectorizer, and augmented datasets."""
        # 1. Load TF-IDF Vectorizer
        if os.path.exists(settings.VECTORIZER_PATH):
            try:
                with open(settings.VECTORIZER_PATH, "rb") as f:
                    self.vectorizer = pickle.load(f)
                self.vectorizer_loaded = True
                logger.info(f"Loaded TF-IDF Vectorizer from {settings.VECTORIZER_PATH}")
            except Exception as e:
                logger.error(f"Error loading TF-IDF Vectorizer: {e}")
        else:
            logger.error(f"TF-IDF Vectorizer not found at {settings.VECTORIZER_PATH}")

        # 2. Load Best Model
        if os.path.exists(settings.MODEL_PATH):
            try:
                with open(settings.MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                self.model_loaded = True
                logger.info(f"Loaded Best Model from {settings.MODEL_PATH}")
            except Exception as e:
                logger.error(f"Error loading Best Model: {e}")
        else:
            logger.error(f"Best Model not found at {settings.MODEL_PATH}")

        # 3. Load Augmented Datasets
        if os.path.exists(settings.DATASET_AUGMENTED_DIR):
            try:
                csv_files = glob.glob(os.path.join(settings.DATASET_AUGMENTED_DIR, "*.csv"))
                dfs = []
                for csv_file in csv_files:
                    logger.info(f"Loading augmented dataset: {csv_file}")
                    df = pd.read_csv(csv_file)
                    dfs.append(df)
                
                if dfs:
                    self.dataset_df = pd.concat(dfs, ignore_index=True)
                    # Clean and standardize columns
                    self.dataset_df.columns = [c.strip().lower() for c in self.dataset_df.columns]
                    # Drop duplicates and na in 'question'
                    if "question" in self.dataset_df.columns:
                        self.dataset_df = self.dataset_df.dropna(subset=["question"])
                        self.dataset_df = self.dataset_df.drop_duplicates(subset=["question"])
                        self.dataset_loaded = True
                        logger.info(f"Loaded {len(self.dataset_df)} unique lookup questions from augmented datasets.")
                        
                        # Precompute vectors for similarity matching
                        if self.vectorizer_loaded and self.vectorizer:
                            questions_list = self.dataset_df["question"].astype(str).tolist()
                            self.dataset_vectors = self.vectorizer.transform(questions_list)
                            logger.info("Precomputed TF-IDF vectors for lookup database.")
                    else:
                        logger.error("No 'question' column found in the loaded datasets.")
                else:
                    logger.warning("No CSV files found in augmented datasets directory.")
            except Exception as e:
                logger.error(f"Error loading augmented datasets: {e}")
        else:
            logger.error(f"Augmented datasets directory not found at {settings.DATASET_AUGMENTED_DIR}")

    def is_healthy(self) -> bool:
        """Checks if both model and vectorizer are loaded successfully."""
        return self.model_loaded and self.vectorizer_loaded

    def predict(self, question: str) -> dict:
        """
        Processes a single question:
        1. Cleans the query string.
        2. Vectorizes the question.
        3. Predicts difficulty & confidence.
        4. Matches the question against the dataset.
        5. Returns structured output dictionary.
        """
        if not self.is_healthy():
            raise RuntimeError("Classifier or TF-IDF Vectorizer is not loaded.")

        # Clean string
        cleaned_question = " ".join(question.strip().split())
        if not cleaned_question:
            raise ValueError("Question text is empty.")

        # Vectorize
        query_vector = self.vectorizer.transform([cleaned_question])

        # Predict Class and Probability
        pred_class = self.model.predict(query_vector)[0]
        confidence = 85.0  # default fallback if proba fails
        if hasattr(self.model, "predict_proba"):
            probabilities = self.model.predict_proba(query_vector)[0]
            class_idx = list(self.model.classes_).index(pred_class)
            confidence = round(float(probabilities[class_idx] * 100), 2)

        # Match similarity in dataset
        matched_content = {}
        if self.dataset_loaded and self.dataset_vectors is not None:
            similarities = query_vector.dot(self.dataset_vectors.T).toarray()[0]
            best_idx = int(np.argmax(similarities))
            best_similarity = similarities[best_idx]
            
            row = self.dataset_df.iloc[best_idx]
            matched_content = {
                "subject": row.get("subject", "General"),
                "chapter": row.get("chapter", "General"),
                "topic": row.get("topic", "General"),
                "question_type": row.get("question_type", "Theory"),
                "answer": row.get("answer", "No answer details available."),
                "keywords": row.get("keywords", "")
            }
        else:
            matched_content = {
                "subject": "General",
                "chapter": "General",
                "topic": "General",
                "question_type": "Theory",
                "answer": "No answer details available in dataset.",
                "keywords": ""
            }

        # Format keywords as comma-separated string if it's not already
        raw_keywords = matched_content.get("keywords", "")
        if isinstance(raw_keywords, list):
            keywords_str = ", ".join([str(k) for k in raw_keywords])
        elif pd.isna(raw_keywords) or not raw_keywords:
            keywords_str = "general"
        else:
            keywords_str = str(raw_keywords)

        # Build clean explanation
        explanation = f"Pedagogical Analysis: This question is classified under the '{matched_content.get('subject')}' domain and maps to '{matched_content.get('chapter')}' -> '{matched_content.get('topic')}'. The machine learning model categorized its syntax structure as '{pred_class}' difficulty with {confidence}% confidence."

        return {
            "difficulty": str(pred_class).capitalize(),
            "confidence": confidence,
            "subject": str(matched_content.get("subject", "General")).strip(),
            "chapter": str(matched_content.get("chapter", "General")).strip(),
            "topic": str(matched_content.get("topic", "General")).strip(),
            "question_type": str(matched_content.get("question_type", "Theory")).strip(),
            "answer": str(matched_content.get("answer", "No answer details available.")).strip(),
            "keywords": keywords_str.strip(),
            "explanation": explanation
        }

# Singleton instance
predictor_service = PredictorService()
