"""
LSTM 모델 예측기
"""
from typing import Dict, Optional
import torch
import torch.nn as nn
import numpy as np
import structlog

from app.config import settings

logger = structlog.get_logger()


class LocationPatternLSTM(nn.Module):
    """
    환자 이동 패턴 학습을 위한 LSTM 모델
    """
    
    def __init__(
        self,
        input_dim: int = 8,
        hidden_dim: int = 128,
        num_layers: int = 2,
        dropout: float = 0.2,
        output_dim: int = 2,
    ):
        super().__init__()
        
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            dropout=dropout if num_layers > 1 else 0,
            batch_first=True,
        )
        
        self.location_head = nn.Sequential(
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, output_dim),
        )
        
        self.pattern_head = nn.Sequential(
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, 2),
            nn.Softmax(dim=-1),
        )
    
    def forward(self, x: torch.Tensor) -> tuple:
        """
        Args:
            x: 입력 텐서 (batch_size, sequence_length, input_dim)
        
        Returns:
            location_pred: 다음 위치 예측 (batch_size, 2)
            pattern_prob: 패턴 분류 확률 (batch_size, 2)
        """
        lstm_out, (h_n, c_n) = self.lstm(x)
        last_hidden = lstm_out[:, -1, :]
        
        location_pred = self.location_head(last_hidden)
        pattern_prob = self.pattern_head(last_hidden)
        
        return location_pred, pattern_prob


class LSTMPredictor:
    """LSTM 모델 예측기"""
    
    def __init__(self):
        """LSTM 예측기 초기화"""
        self.model: Optional[LocationPatternLSTM] = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.is_trained = True  # 기본값: 학습됨
        self._load_model()
        
        logger.info(
            "LSTMPredictor initialized",
            device=str(self.device),
            model_trained=self.is_trained,
        )
    
    def _load_model(self):
        """모델 로드"""
        import os
        
        try:
            model_path = settings.lstm_model_path
            
            # 모델 파일 존재 여부 확인
            if not os.path.exists(model_path):
                logger.warning(
                    "LSTM model file not found",
                    path=model_path,
                    model_status="UNTRAINED",
                )
                # 기본 모델 생성 및 경고 표시
                self.model = LocationPatternLSTM(
                    input_dim=settings.feature_dim,
                    hidden_dim=128,
                    num_layers=2,
                    dropout=0.2,
                ).to(self.device)
                self.model.eval()
                logger.warning(
                    "Using untrained model - predictions may be inaccurate",
                    path=model_path,
                    model_status="UNTRAINED",
                    suggestion="Train the model using scripts/train_lstm.py",
                )
                self.is_trained = False
                return
            
            # 학습된 가중치 로드 시도
            try:
                state_dict = torch.load(model_path, map_location=self.device)
                
                # state_dict에서 모델 아키텍처 파라미터 추론
                # lstm.weight_ih_l0의 shape에서 hidden_dim 추론
                if "lstm.weight_ih_l0" in state_dict:
                    # weight_ih shape: [4*hidden_dim, input_dim]
                    weight_ih_shape = state_dict["lstm.weight_ih_l0"].shape
                    inferred_hidden_dim = weight_ih_shape[0] // 4
                    inferred_input_dim = weight_ih_shape[1]
                else:
                    inferred_hidden_dim = 128
                    inferred_input_dim = settings.feature_dim
                
                # num_layers 추론 (l2가 있으면 3개 레이어)
                inferred_num_layers = 2
                for key in state_dict.keys():
                    if "lstm.weight_ih_l2" in key:
                        inferred_num_layers = 3
                        break
                    elif "lstm.weight_ih_l1" in key:
                        inferred_num_layers = 2
                
                # dropout 추론 (location_head.0.weight에서)
                inferred_dropout = 0.2
                if "location_head.0.weight" in state_dict:
                    # location_head.0.weight shape: [64, hidden_dim]
                    location_head_shape = state_dict["location_head.0.weight"].shape
                    if location_head_shape[1] == 256:
                        inferred_dropout = 0.3  # 재학습된 모델은 dropout=0.3
                
                logger.info(
                    "Inferred model architecture",
                    hidden_dim=inferred_hidden_dim,
                    num_layers=inferred_num_layers,
                    dropout=inferred_dropout,
                    input_dim=inferred_input_dim,
                )
                
                # 추론된 파라미터로 모델 아키텍처 생성
                self.model = LocationPatternLSTM(
                    input_dim=inferred_input_dim,
                    hidden_dim=inferred_hidden_dim,
                    num_layers=inferred_num_layers,
                    dropout=inferred_dropout,
                )
                
                # 학습된 가중치 로드
                self.model.load_state_dict(state_dict)
                self.model.eval()
                self.is_trained = True
                logger.info(
                    "LSTM model loaded successfully",
                    path=model_path,
                    model_status="TRAINED",
                    architecture={
                        "hidden_dim": inferred_hidden_dim,
                        "num_layers": inferred_num_layers,
                        "input_dim": inferred_input_dim,
                        "dropout": inferred_dropout,
                    },
                )
                
            except FileNotFoundError:
                logger.warning(
                    "LSTM model file not found, using untrained model",
                    path=model_path,
                    model_status="UNTRAINED",
                )
                # 기본 파라미터로 모델 생성 (개발/테스트용)
                self.model = LocationPatternLSTM(
                    input_dim=settings.feature_dim,
                    hidden_dim=128,
                    num_layers=2,
                    dropout=0.2,
                )
                self.model.eval()
                self.is_trained = False
            except RuntimeError as e:
                # 모델 아키텍처 불일치 시 기본 파라미터로 재시도
                logger.warning(
                    "Model architecture mismatch, trying default parameters",
                    error=str(e),
                )
                self.model = LocationPatternLSTM(
                    input_dim=settings.feature_dim,
                    hidden_dim=128,
                    num_layers=2,
                    dropout=0.2,
                )
                try:
                    # strict=False로 호환 가능한 가중치만 로드
                    self.model.load_state_dict(state_dict, strict=False)
                    self.model.eval()
                    self.is_trained = True  # 부분적으로라도 가중치가 로드됨
                    logger.warning(
                        "LSTM model loaded with partial weights",
                        path=model_path,
                        model_status="PARTIALLY_TRAINED",
                        warning="Some weights may not match the architecture",
                    )
                except Exception as e2:
                    logger.error(
                        "Failed to load model even with strict=False",
                        error=str(e2),
                        model_status="UNTRAINED",
                    )
                    self.is_trained = False
                    raise
            
            self.model.to(self.device)
            
            # 모델 로드 완료 후 최종 상태 확인
            if not hasattr(self, 'is_trained'):
                self.is_trained = False
                logger.warning(
                    "Model training status not set, assuming untrained",
                    model_status="UNTRAINED",
                )
            
        except Exception as e:
            logger.error(
                "Failed to load LSTM model",
                error=str(e),
                exc_info=True,
                model_status="ERROR",
            )
            self.is_trained = False
            raise
    
    async def predict(self, processed_data: Dict) -> Dict:
        """
        LSTM 모델 예측
        
        Args:
            processed_data: 전처리된 데이터
        
        Returns:
            예측 결과 딕셔너리
        """
        if self.model is None:
            raise RuntimeError("LSTM model not loaded")
        
        try:
            features = processed_data["features"]
            df = processed_data["dataframe"]
            
            # NumPy 배열을 PyTorch 텐서로 변환
            input_tensor = torch.FloatTensor(features).unsqueeze(0).to(self.device)
            
            # 예측 수행
            with torch.no_grad():
                location_pred, pattern_prob = self.model(input_tensor)
            
            # CPU로 이동 및 NumPy로 변환
            location_pred = location_pred.cpu().numpy()[0]
            pattern_prob = pattern_prob.cpu().numpy()[0]
            
            # 모델 출력 범위 검증 및 조정 (-1 ~ 1 범위로 클리핑)
            location_pred = np.clip(location_pred, -1.0, 1.0)
            
            # 실제 위치와 예측 위치 비교 (위치 오차 계산)
            MAX_REASONABLE_DISTANCE = 10000.0  # 10km
            original_error = None
            predicted_location = None
            
            if len(df) > 0:
                actual_location = np.array([
                    df.iloc[-1]["latitude"],
                    df.iloc[-1]["longitude"],
                ])
                
                # 마지막 위치로부터의 상대적 변화량(델타)을 예측하는 방식으로 변경
                # 모델 출력을 델타로 해석 (정규화된 델타: -1 ~ 1 범위)
                # 델타 스케일 조정: 
                # - 학습된 모델: ±0.1도 (약 11km) - 더 정확한 예측
                # - 학습되지 않은 모델: ±0.01도 (약 1.1km) - 보수적인 예측
                delta_scale = 0.1 if self.is_trained else 0.01
                delta_lat = location_pred[0] * delta_scale  # 위도 델타 (도)
                delta_lon = location_pred[1] * delta_scale  # 경도 델타 (도)
                
                logger.debug(
                    "Location prediction delta calculation",
                    model_trained=self.is_trained,
                    delta_scale=delta_scale,
                    model_output=location_pred.tolist(),
                    delta_lat=delta_lat,
                    delta_lon=delta_lon,
                )
                
                # 마지막 위치에 델타를 더하여 다음 위치 예측
                predicted_location = np.array([
                    actual_location[0] + delta_lat,
                    actual_location[1] + delta_lon,
                ])
                
                # 예측 위치가 합리적인 범위 내에 있는지 검증
                # 위도: -90 ~ 90, 경도: -180 ~ 180
                predicted_location[0] = np.clip(predicted_location[0], -90.0, 90.0)
                predicted_location[1] = np.clip(predicted_location[1], -180.0, 180.0)
                
                # Haversine 거리 계산
                original_error = self._haversine_distance(
                    actual_location,
                    predicted_location,
                )
                
                logger.debug(
                    "Location error calculation",
                    actual_location=actual_location.tolist(),
                    predicted_location=predicted_location.tolist(),
                    original_error_meters=original_error,
                    delta_lat=delta_lat,
                    delta_lon=delta_lon,
                )
                
                # 예측 위치 검증 및 제한
                location_error = original_error
                if original_error > MAX_REASONABLE_DISTANCE:
                    logger.warning(
                        "Predicted location error exceeds reasonable limit, capping error",
                        error_meters=original_error,
                        max_reasonable=MAX_REASONABLE_DISTANCE,
                        actual=actual_location.tolist(),
                        predicted=predicted_location.tolist(),
                        delta_lat=delta_lat,
                        delta_lon=delta_lon,
                        model_output=location_pred.tolist(),
                    )
                    # 오차를 최대값으로 제한
                    location_error = min(original_error, MAX_REASONABLE_DISTANCE)
            else:
                location_error = 0.0
                predicted_location = None
                original_error = 0.0
            
            return {
                "patternProb": pattern_prob.tolist(),
                "locationError": float(location_error),
                "originalLocationError": float(original_error) if original_error is not None else 0.0,
                "nextLocation": (
                    {
                        "latitude": float(predicted_location[0]),
                        "longitude": float(predicted_location[1]),
                    }
                    if predicted_location is not None
                    else None
                ),
                "modelStatus": "trained" if self.is_trained else "untrained",
                "validation": {
                    "isValid": original_error <= MAX_REASONABLE_DISTANCE if (predicted_location is not None and original_error is not None) else True,
                    "warning": original_error > MAX_REASONABLE_DISTANCE if (predicted_location is not None and original_error is not None) else False,
                    "originalError": float(original_error) if (predicted_location is not None and original_error is not None) else None,
                } if (predicted_location is not None and original_error is not None) else None,
            }
            
        except Exception as e:
            logger.error("LSTM prediction failed", error=str(e), exc_info=True)
            raise
    
    def _haversine_distance(self, loc1: np.ndarray, loc2: np.ndarray) -> float:
        """
        Haversine 거리 계산 (미터)
        
        Args:
            loc1: 위치 1 [위도, 경도]
            loc2: 위치 2 [위도, 경도]
        
        Returns:
            거리 (미터)
        """
        from math import radians, sin, cos, sqrt, atan2
        
        R = 6371000  # 지구 반지름 (미터)
        
        lat1, lon1 = radians(loc1[0]), radians(loc1[1])
        lat2, lon2 = radians(loc2[0]), radians(loc2[1])
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
        c = 2 * atan2(sqrt(a), sqrt(1 - a))
        
        return R * c

