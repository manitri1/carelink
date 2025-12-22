"""
데이터 전처리 서비스
"""
from typing import Dict, List, Optional
import numpy as np
import pandas as pd
from datetime import datetime
from math import radians, sin, cos, sqrt, atan2
import structlog

from app.config import settings

logger = structlog.get_logger()


class PreprocessingService:
    """데이터 전처리 서비스"""
    
    def __init__(self):
        """전처리 서비스 초기화"""
        self.sequence_length = settings.sequence_length
        self.feature_dim = settings.feature_dim
        
        logger.info("PreprocessingService initialized")
    
    async def preprocess(
        self,
        patient_id: str,
        current_location: Dict,
        history: List[Dict],
    ) -> Dict:
        """
        위치 데이터 전처리
        
        Args:
            patient_id: 환자 ID
            current_location: 현재 위치 데이터
            history: 최근 위치 이력
        
        Returns:
            전처리된 데이터 딕셔너리
        """
        try:
            # 1. 데이터프레임 생성
            df = self._create_dataframe(current_location, history)
            
            # 2. 결측치 보정
            df = self._fill_missing_values(df)
            
            # 3. 특징 추출
            df = self._extract_features(df)
            
            # 4. 특징 벡터 생성
            features = self._create_feature_vector(df)
            
            return {
                "patient_id": patient_id,
                "dataframe": df,
                "features": features,
                "sequence_length": len(df),
            }
            
        except Exception as e:
            logger.error(
                "Preprocessing failed",
                patient_id=patient_id,
                error=str(e),
                exc_info=True,
            )
            raise
    
    def _create_dataframe(
        self,
        current_location: Dict,
        history: List[Dict],
    ) -> pd.DataFrame:
        """
        위치 데이터를 DataFrame으로 변환
        
        Args:
            current_location: 현재 위치 데이터
            history: 최근 위치 이력
        
        Returns:
            DataFrame
        """
        # 현재 위치를 리스트에 추가
        locations = history + [current_location]
        
        # DataFrame 생성
        df = pd.DataFrame(locations)
        
        # 타임스탬프 변환
        if "timestamp" in df.columns:
            df["timestamp"] = pd.to_datetime(df["timestamp"])
        
        # 필수 컬럼 확인
        required_columns = ["latitude", "longitude"]
        for col in required_columns:
            if col not in df.columns:
                raise ValueError(f"필수 컬럼 누락: {col}")
        
        return df
    
    def _fill_missing_values(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        결측치 보정: 최근 5분 평균값 사용
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            보정된 DataFrame
        """
        # 숫자형 컬럼만 처리
        numeric_columns = df.select_dtypes(include=[np.number]).columns
        
        for col in numeric_columns:
            if df[col].isna().any():
                # 최근 5분 윈도우 평균값으로 보정
                window_minutes = 5
                df[col] = df[col].fillna(
                    df[col].rolling(
                        window=window_minutes,
                        min_periods=1,
                    ).mean()
                )
                
        # 여전히 결측치가 있으면 forward fill
        df[col] = df[col].ffill()
        
        # 마지막으로 backward fill
        df[col] = df[col].bfill()
        
        return df
    
    def _extract_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        특징 추출
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            특징이 추가된 DataFrame
        """
        # 속도 계산 (이전 위치와의 거리 / 시간 간격)
        if "speed" not in df.columns or df["speed"].isna().all():
            df["speed"] = self._calculate_speed(df)
        
        # 이동 거리 계산
        df["distance"] = self._calculate_distance(df)
        
        # 방향 계산
        if "heading" not in df.columns or df["heading"].isna().all():
            df["heading"] = self._calculate_heading(df)
        
        # 시간 간격 계산
        df["time_delta"] = self._calculate_time_delta(df)
        
        return df
    
    def _calculate_speed(self, df: pd.DataFrame) -> pd.Series:
        """속도 계산 (m/s)"""
        distances = self._calculate_distance(df)
        time_deltas = self._calculate_time_delta(df)
        
        # 시간 간격이 0인 경우 처리
        speeds = distances / (time_deltas + 1e-6)  # 0으로 나누기 방지
        
        return speeds.fillna(0)
    
    def _calculate_distance(self, df: pd.DataFrame) -> pd.Series:
        """
        이동 거리 계산 (Haversine 공식)
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            거리 시리즈 (미터)
        """
        from math import radians, sin, cos, sqrt, atan2
        
        R = 6371000  # 지구 반지름 (미터)
        
        distances = [0.0]  # 첫 번째 위치는 거리 0
        
        for i in range(1, len(df)):
            lat1 = radians(df.iloc[i - 1]["latitude"])
            lon1 = radians(df.iloc[i - 1]["longitude"])
            lat2 = radians(df.iloc[i]["latitude"])
            lon2 = radians(df.iloc[i]["longitude"])
            
            dlat = lat2 - lat1
            dlon = lon2 - lon1
            
            a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
            c = 2 * atan2(sqrt(a), sqrt(1 - a))
            
            distance = R * c
            distances.append(distance)
        
        return pd.Series(distances, index=df.index)
    
    def _calculate_heading(self, df: pd.DataFrame) -> pd.Series:
        """
        방향 계산 (도, 0 ~ 360)
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            방향 시리즈 (도)
        """
        from math import atan2, degrees
        
        headings = [0.0]  # 첫 번째 위치는 방향 0
        
        for i in range(1, len(df)):
            lat1 = df.iloc[i - 1]["latitude"]
            lon1 = df.iloc[i - 1]["longitude"]
            lat2 = df.iloc[i]["latitude"]
            lon2 = df.iloc[i]["longitude"]
            
            dlon = lon2 - lon1
            
            y = sin(radians(dlon)) * cos(radians(lat2))
            x = (
                cos(radians(lat1)) * sin(radians(lat2)) -
                sin(radians(lat1)) * cos(radians(lat2)) * cos(radians(dlon))
            )
            
            heading = (degrees(atan2(y, x)) + 360) % 360
            headings.append(heading)
        
        return pd.Series(headings, index=df.index)
    
    def _calculate_time_delta(self, df: pd.DataFrame) -> pd.Series:
        """
        시간 간격 계산 (초)
        
        Args:
            df: 위치 데이터 DataFrame
        
        Returns:
            시간 간격 시리즈 (초)
        """
        if "timestamp" not in df.columns:
            # 타임스탬프가 없으면 기본값 사용 (5초)
            return pd.Series([5.0] * len(df), index=df.index)
        
        time_deltas = [0.0]  # 첫 번째 위치는 시간 간격 0
        
        for i in range(1, len(df)):
            delta = (df.iloc[i]["timestamp"] - df.iloc[i - 1]["timestamp"]).total_seconds()
            time_deltas.append(max(delta, 0.1))  # 최소 0.1초
        
        return pd.Series(time_deltas, index=df.index)
    
    def _create_feature_vector(self, df: pd.DataFrame) -> np.ndarray:
        """
        모델 입력용 특징 벡터 생성
        
        Args:
            df: 전처리된 DataFrame
        
        Returns:
            특징 벡터 (shape: [sequence_length, feature_dim])
        """
        features = []
        
        # 위도, 경도 정규화 개선
        # 실제 위치 범위를 고려한 정규화
        # 한국 지역 기준: 위도 33~38, 경도 124~132
        # 하지만 전 세계 위치를 지원하기 위해 전체 범위 사용
        
        # 방법 1: 전체 범위 정규화 (기존 방식 유지하되 개선)
        # 위도: -90 ~ 90 → -1 ~ 1
        # 경도: -180 ~ 180 → -1 ~ 1
        lat_normalized = df["latitude"].values / 90.0
        lon_normalized = df["longitude"].values / 180.0
        
        # 정규화된 값이 -1 ~ 1 범위를 벗어나지 않도록 클리핑
        lat_normalized = np.clip(lat_normalized, -1.0, 1.0)
        lon_normalized = np.clip(lon_normalized, -1.0, 1.0)
        
        features.append(lat_normalized)
        features.append(lon_normalized)
        
        # 속도 (m/s, 정규화)
        max_speed = 50.0  # 최대 속도 (m/s)
        features.append((df["speed"].fillna(0).values / max_speed).clip(0, 1))
        
        # 방향 (도, 정규화)
        features.append((df["heading"].fillna(0).values / 360.0).clip(0, 1))
        
        # 이동 거리 (미터, 정규화)
        max_distance = 1000.0  # 최대 거리 (미터)
        features.append((df["distance"].values / max_distance).clip(0, 1))
        
        # 시간 간격 (초, 정규화)
        max_time_delta = 300.0  # 최대 시간 간격 (5분)
        features.append((df["time_delta"].values / max_time_delta).clip(0, 1))
        
        # 배터리 레벨 (정규화)
        if "batteryLevel" in df.columns:
            features.append((df["batteryLevel"].fillna(100).values / 100.0).clip(0, 1))
        else:
            features.append(np.ones(len(df)))  # 기본값 100%
        
        # 위치 정확도 (정규화)
        if "accuracy" in df.columns:
            features.append((df["accuracy"].fillna(1000).values / 1000.0).clip(0, 1))
        else:
            features.append(np.ones(len(df)) * 0.5)  # 기본값 500m
        
        # 특징 벡터 스택
        feature_vector = np.column_stack(features)
        
        # 시퀀스 길이 맞추기 (패딩 또는 자르기)
        if len(feature_vector) < self.sequence_length:
            # 패딩 (마지막 값 반복)
            padding = np.tile(
                feature_vector[-1:],
                (self.sequence_length - len(feature_vector), 1),
            )
            feature_vector = np.vstack([feature_vector, padding])
        elif len(feature_vector) > self.sequence_length:
            # 자르기 (최근 N개만 사용)
            feature_vector = feature_vector[-self.sequence_length:]
        
        return feature_vector

