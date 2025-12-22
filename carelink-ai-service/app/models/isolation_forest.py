"""
Isolation Forest 모델 예측기
"""
from typing import Dict, Optional
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import pickle
import structlog

from app.config import settings

logger = structlog.get_logger()


class IsolationForestPredictor:
    """Isolation Forest 모델 예측기"""
    
    def __init__(self):
        """Isolation Forest 예측기 초기화"""
        self.model: Optional[IsolationForest] = None
        self.is_fitted = False
        self._load_model()
        
        logger.info("IsolationForestPredictor initialized")
    
    def _load_model(self):
        """모델 로드"""
        try:
            model_path = settings.isolation_forest_model_path
            try:
                with open(model_path, "rb") as f:
                    self.model = pickle.load(f)
                self.is_fitted = True
                logger.info("Isolation Forest model loaded", path=model_path)
            except FileNotFoundError:
                logger.warning(
                    "Isolation Forest model file not found, creating new model",
                    path=model_path,
                )
                # 학습되지 않은 모델 생성 (개발/테스트용)
                self.model = IsolationForest(
                    contamination=0.1,
                    n_estimators=100,
                    max_samples=256,
                    random_state=42,
                )
                self.is_fitted = False
                
        except Exception as e:
            logger.error(
                "Failed to load Isolation Forest model",
                error=str(e),
                exc_info=True,
            )
            raise
    
    async def predict(self, processed_data: Dict) -> Dict:
        """
        Isolation Forest 모델 예측
        
        Args:
            processed_data: 전처리된 데이터
        
        Returns:
            예측 결과 딕셔너리
        """
        if self.model is None:
            raise RuntimeError("Isolation Forest model not loaded")
        
        try:
            df = processed_data["dataframe"]
            
            # 이상 탐지용 특징 추출
            features = self._extract_anomaly_features(df)
            
            # 모델이 학습되지 않은 경우 기본값 반환
            if not self.is_fitted:
                logger.warning("Model not fitted, returning default values")
                return {
                    "anomalyScore": 0.0,
                    "isAnomaly": False,
                }
            
            # 예측 수행
            predictions = self.model.predict(features)  # -1: 이상, 1: 정상
            scores = self.model.score_samples(features)  # 이상 점수
            
            # 마지막 타임스텝의 결과 사용
            is_anomaly = predictions[-1] == -1
            anomaly_score = -scores[-1]  # 낮을수록 이상 (0 ~ 1로 변환)
            anomaly_score = max(0.0, min(1.0, anomaly_score))  # 클리핑
            
            return {
                "anomalyScore": float(anomaly_score),
                "isAnomaly": bool(is_anomaly),
            }
            
        except Exception as e:
            logger.error(
                "Isolation Forest prediction failed",
                error=str(e),
                exc_info=True,
            )
            raise
    
    def _extract_anomaly_features(self, df: pd.DataFrame) -> np.ndarray:
        """
        이상 탐지용 특징 추출
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            특징 벡터 배열
        """
        features = []
        
        # 기본 특징
        features.append(df["speed"].fillna(0).values)
        features.append(df["distance"].values)
        
        # 방향 변화율
        heading_diff = np.abs(
            np.diff(df["heading"].fillna(0).values, prepend=0)
        )
        features.append(heading_diff)
        
        # 시간 특징
        if "timestamp" in df.columns and not df["timestamp"].isna().all():
            df["hour"] = pd.to_datetime(df["timestamp"]).dt.hour
            df["day_of_week"] = pd.to_datetime(df["timestamp"]).dt.dayofweek
        else:
            df["hour"] = 12  # 기본값
            df["day_of_week"] = 0  # 기본값
        
        features.append((df["hour"].values / 23.0).clip(0, 1))  # 정규화
        features.append((df["day_of_week"].values / 6.0).clip(0, 1))  # 정규화
        
        # 통계적 특징
        mean_speed = df["speed"].mean()
        mean_distance = df["distance"].mean()
        
        features.append(
            (df["speed"].fillna(0) / (mean_speed + 1e-6)).values
        )
        features.append(
            (df["distance"] / (mean_distance + 1e-6)).values
        )
        
        # 배터리 레벨 (8번째 특징 추가)
        if "batteryLevel" in df.columns:
            features.append((df["batteryLevel"].fillna(100).values / 100.0).clip(0, 1))
        else:
            features.append(np.ones(len(df)) * 0.85)  # 기본값 85%
        
        return np.column_stack(features)

