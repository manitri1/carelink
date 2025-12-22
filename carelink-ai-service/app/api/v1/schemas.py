"""
공통 API 스키마 모델
여러 엔드포인트에서 공통으로 사용되는 Pydantic 모델 정의
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List


class LocationData(BaseModel):
    """위치 데이터 모델 (공통)"""
    model_config = ConfigDict()
    
    latitude: float = Field(..., ge=-90, le=90, description="위도 (-90 ~ 90)")
    longitude: float = Field(..., ge=-180, le=180, description="경도 (-180 ~ 180)")
    timestamp: str = Field(..., description="타임스탬프 (ISO 8601)")
    altitude: Optional[float] = Field(default=None, description="고도 (미터)")
    accuracy: Optional[float] = Field(default=None, ge=0, le=1000, description="정확도 (0 ~ 1000 미터)")
    speed: Optional[float] = Field(default=None, ge=0, description="속도 (m/s)")
    heading: Optional[float] = Field(default=None, ge=0, le=360, description="방향 (도, 0 ~ 360)")
    batteryLevel: Optional[int] = Field(default=None, ge=0, le=100, description="배터리 레벨 (0 ~ 100)")


class DatasetItem(BaseModel):
    """데이터셋 항목 모델 (공통)"""
    model_config = ConfigDict()
    
    patternType: str = Field(..., description="패턴 타입 (normal/anomaly/wandering)")
    locations: List[LocationData] = Field(..., description="위치 데이터 리스트")
    label: str = Field(..., description="레이블 (normal/anomaly/wandering)")

