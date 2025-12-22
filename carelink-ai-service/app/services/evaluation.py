"""
모델 평가 서비스
"""
from typing import Dict, List, Optional, Tuple
from datetime import datetime
import uuid
import structlog
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)

from app.storage import StorageService
from app.config import settings
from app.models.lstm_model import LocationPatternLSTM
from app.services.preprocessing import PreprocessingService
import torch
from torch.utils.data import DataLoader

logger = structlog.get_logger()


class EvaluationService:
    """모델 평가 서비스"""
    
    def __init__(self, storage: StorageService):
        """
        초기화
        
        Args:
            storage: 저장 서비스
        """
        self.storage = storage
        self.preprocessing_service = PreprocessingService()
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info("EvaluationService initialized")
    
    def evaluate_model(
        self,
        model_path: str,
        test_data: List[Dict],
        model_config: Optional[Dict] = None,
    ) -> Dict:
        """
        모델 평가 실행
        
        Args:
            model_path: 모델 파일 경로
            test_data: 테스트 데이터
            model_config: 모델 설정
        
        Returns:
            평가 결과
        """
        eval_id = str(uuid.uuid4())
        
        try:
            # 모델 로드
            model = self._load_model(model_path, model_config)
            
            # 데이터 전처리
            sequences, labels = self._prepare_evaluation_data(test_data)
            
            if len(sequences) == 0:
                raise ValueError("No valid sequences found in test data")
            
            # 예측 수행
            predictions = self._predict(model, sequences)
            
            # 메트릭 계산
            metrics = self._calculate_metrics(labels, predictions)
            
            # Confusion Matrix 생성
            cm = confusion_matrix(labels, predictions)
            
            # 평가 결과
            result = {
                "eval_id": eval_id,
                "model_path": model_path,
                "metrics": metrics,
                "confusion_matrix": cm.tolist(),
                "classification_report": classification_report(
                    labels,
                    predictions,
                    output_dict=True,
                ),
                "test_samples": len(sequences),
                "evaluated_at": datetime.utcnow().isoformat(),
            }
            
            logger.info(
                "Model evaluation completed",
                eval_id=eval_id,
                accuracy=metrics["accuracy"],
            )
            
            return result
            
        except Exception as e:
            logger.error(
                "Model evaluation failed",
                eval_id=eval_id,
                error=str(e),
                exc_info=True,
            )
            raise
    
    def _load_model(
        self,
        model_path: str,
        model_config: Optional[Dict] = None,
    ) -> LocationPatternLSTM:
        """모델 로드"""
        try:
            # 기본 설정
            hidden_dim = 128
            num_layers = 2
            dropout = 0.2
            
            if model_config:
                hidden_dim = model_config.get("hidden_dim", hidden_dim)
                num_layers = model_config.get("num_layers", num_layers)
                dropout = model_config.get("dropout", dropout)
            
            # 모델 생성
            model = LocationPatternLSTM(
                input_dim=settings.feature_dim,
                hidden_dim=hidden_dim,
                num_layers=num_layers,
                dropout=dropout,
            ).to(self.device)
            
            # 가중치 로드
            model.load_state_dict(torch.load(model_path, map_location=self.device))
            model.eval()
            
            return model
            
        except Exception as e:
            logger.error("Failed to load model", model_path=model_path, error=str(e))
            raise
    
    def _prepare_evaluation_data(
        self,
        test_data: List[Dict],
    ) -> Tuple[List[np.ndarray], List[int]]:
        """평가 데이터 준비"""
        sequences = []
        labels = []
        
        label_map = {"normal": 0, "anomaly": 1, "wandering": 2}
        
        for item in test_data:
            locations = item.get("locations", [])
            label = item.get("label", "normal")
            
            if len(locations) < 2:
                continue
            
            try:
                # DataFrame 변환
                import pandas as pd
                df = pd.DataFrame(locations)
                
                if "timestamp" in df.columns:
                    df["timestamp"] = pd.to_datetime(df["timestamp"])
                
                if "latitude" not in df.columns or "longitude" not in df.columns:
                    continue
                
                # 전처리
                df = self.preprocessing_service._fill_missing_values(df)
                df = self.preprocessing_service._extract_features(df)
                features = self.preprocessing_service._create_feature_vector(df)
                
                sequences.append(features)
                labels.append(label_map.get(label, 0))
                
            except Exception as e:
                logger.warning("Failed to preprocess evaluation data", error=str(e))
                continue
        
        return sequences, labels
    
    def _predict(
        self,
        model: LocationPatternLSTM,
        sequences: List[np.ndarray],
    ) -> List[int]:
        """예측 수행"""
        predictions = []
        
        with torch.no_grad():
            for sequence in sequences:
                sequence_tensor = torch.FloatTensor(sequence).unsqueeze(0).to(self.device)
                _, pattern_prob = model(sequence_tensor)
                predicted = torch.argmax(pattern_prob, dim=1).item()
                predictions.append(predicted)
        
        return predictions
    
    def _calculate_metrics(
        self,
        labels: List[int],
        predictions: List[int],
    ) -> Dict:
        """메트릭 계산"""
        accuracy = accuracy_score(labels, predictions)
        precision = precision_score(labels, predictions, average="weighted", zero_division=0)
        recall = recall_score(labels, predictions, average="weighted", zero_division=0)
        f1 = f1_score(labels, predictions, average="weighted", zero_division=0)
        
        return {
            "accuracy": float(accuracy),
            "precision": float(precision),
            "recall": float(recall),
            "f1_score": float(f1),
        }
    
    def analyze_evaluation_result(self, evaluation_result: Dict) -> Dict:
        """
        평가 결과 분석
        
        Args:
            evaluation_result: 평가 결과
        
        Returns:
            분석 결과
        """
        metrics = evaluation_result.get("metrics", {})
        accuracy = metrics.get("accuracy", 0.0)
        
        analysis = {
            "overall_performance": "excellent" if accuracy >= 0.93 else "good" if accuracy >= 0.85 else "needs_improvement",
            "recommendations": [],
        }
        
        if accuracy < 0.93:
            analysis["recommendations"].append("모델 정확도가 목표(93%)보다 낮습니다. 재학습을 고려하세요.")
        
        if metrics.get("precision", 0.0) < 0.90:
            analysis["recommendations"].append("정밀도가 목표(90%)보다 낮습니다. 하이퍼파라미터 조정을 고려하세요.")
        
        if metrics.get("recall", 0.0) < 0.95:
            analysis["recommendations"].append("재현율이 목표(95%)보다 낮습니다. 데이터셋 확장을 고려하세요.")
        
        return analysis
    
    def suggest_training_config(
        self,
        evaluation_result: Dict,
    ) -> Dict:
        """
        재학습 설정 제안
        
        Args:
            evaluation_result: 평가 결과
        
        Returns:
            제안된 학습 설정
        """
        metrics = evaluation_result.get("metrics", {})
        accuracy = metrics.get("accuracy", 0.0)
        
        suggestions = {
            "epochs": 100,
            "batch_size": 32,
            "learning_rate": 0.001,
            "hidden_dim": 128,
            "num_layers": 2,
            "dropout": 0.2,
        }
        
        # 정확도가 낮으면 더 많은 에폭과 더 작은 학습률 제안
        if accuracy < 0.85:
            suggestions["epochs"] = 150
            suggestions["learning_rate"] = 0.0005
        
        # 정밀도가 낮으면 드롭아웃 증가
        if metrics.get("precision", 0.0) < 0.85:
            suggestions["dropout"] = 0.3
        
        # 재현율이 낮으면 모델 크기 증가
        if metrics.get("recall", 0.0) < 0.90:
            suggestions["hidden_dim"] = 256
            suggestions["num_layers"] = 3
        
        return suggestions

