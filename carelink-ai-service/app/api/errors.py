"""
에러 처리 표준화
"""
from typing import Optional, Dict
from datetime import datetime
from pydantic import BaseModel


class ErrorCode:
    """에러 코드 정의"""
    # 데이터셋 관련
    DATASET_NOT_FOUND = "DATASET_001"
    DATASET_CREATE_FAILED = "DATASET_002"
    DATASET_GET_FAILED = "DATASET_003"
    DATASET_DELETE_FAILED = "DATASET_004"
    DATASET_LIST_FAILED = "DATASET_005"
    DATASET_UPDATE_FAILED = "DATASET_006"
    
    # 학습 작업 관련
    TRAINING_JOB_NOT_FOUND = "TRAINING_001"
    TRAINING_JOB_CREATE_FAILED = "TRAINING_002"
    TRAINING_JOB_GET_FAILED = "TRAINING_003"
    INVALID_HYPERPARAMETERS = "TRAINING_004"
    TRAINING_JOB_ALREADY_RUNNING = "TRAINING_005"
    TRAINING_JOB_FAILED = "TRAINING_006"
    TRAINING_JOB_NOT_COMPLETED = "TRAINING_007"
    TRAINING_JOB_ANALYZE_FAILED = "TRAINING_008"
    TRAINING_JOB_SUGGEST_FAILED = "TRAINING_009"
    TRAINING_JOB_LIST_FAILED = "TRAINING_010"
    
    # 모델 관련
    MODEL_NOT_FOUND = "MODEL_001"
    MODEL_LOAD_FAILED = "MODEL_002"
    MODEL_SAVE_FAILED = "MODEL_003"
    MODEL_DELETE_FAILED = "MODEL_004"
    MODEL_LIST_FAILED = "MODEL_005"
    MODEL_GET_FAILED = "MODEL_006"
    
    # 평가 관련
    EVALUATION_FAILED = "EVALUATION_001"
    EVALUATION_NOT_FOUND = "EVALUATION_002"
    INVALID_EVALUATION_DATA = "EVALUATION_003"
    
    # 일반 에러
    INTERNAL_SERVER_ERROR = "INTERNAL_001"
    VALIDATION_ERROR = "VALIDATION_001"
    UNAUTHORIZED = "AUTH_001"
    FORBIDDEN = "AUTH_002"


class APIErrorResponse(BaseModel):
    """표준 에러 응답 형식"""
    error_code: str
    message: str
    details: Optional[Dict] = None
    timestamp: str


def create_error_response(
    error_code: str,
    message: str,
    details: Optional[Dict] = None,
) -> Dict:
    """
    표준 에러 응답 생성
    
    Args:
        error_code: 에러 코드
        message: 에러 메시지
        details: 상세 정보
    
    Returns:
        에러 응답 딕셔너리
    """
    return {
        "error_code": error_code,
        "message": message,
        "details": details,
        "timestamp": datetime.utcnow().isoformat(),
    }

