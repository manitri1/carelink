"""
설정 관리
"""
from pydantic_settings import BaseSettings
from pydantic import ConfigDict
from typing import Optional


class AIServiceSettings(BaseSettings):
    """AI 서비스 설정"""
    
    # Pydantic v2 설정: model_ 네임스페이스 보호 해제
    # model_path, model_version 필드가 protected namespace와 충돌하지 않도록 설정
    model_config = ConfigDict(
        protected_namespaces=('settings_',),  # model_ 제외
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )
    
    # 서비스 식별
    service_name: str = "carelink-ai-service"
    service_version: str = "1.0.0"
    
    # 서버 설정
    host: str = "0.0.0.0"
    port: int = 3001  # AI 서비스 포트
    
    # 애플리케이션 (하위 호환성 유지)
    app_name: str = "CareLink AI Service"
    app_version: str = "1.0.0"
    debug: bool = False
    
    # 모델 저장 경로
    model_storage_path: str = "./models"
    dataset_storage_path: str = "./data/datasets"
    
    # AI 모델 (하위 호환성 유지)
    model_path: str = "./models"
    lstm_model_path: str = "./models/location_pattern_lstm.pth"
    isolation_forest_model_path: str = "./models/wandering_anomaly_detector.pkl"
    model_version: str = "1.0.0"
    
    # 데이터베이스 (선택적 - 메타데이터 저장용)
    database_url: Optional[str] = None
    use_database: bool = False
    
    # Supabase (하위 호환성 유지)
    supabase_url: Optional[str] = None
    supabase_key: Optional[str] = None
    
    # 외부 서비스 연동
    main_service_url: str = "http://localhost:3001"
    api_key: Optional[str] = None
    
    # Redis (이벤트 버스)
    redis_url: str = "redis://localhost:6379"
    redis_db: int = 0
    
    # 학습 설정
    default_epochs: int = 100
    default_batch_size: int = 32
    default_learning_rate: float = 0.001
    
    # 리소스 제한
    max_concurrent_training_jobs: int = 2
    training_timeout: int = 3600  # 1시간
    
    # 예측 설정
    sequence_length: int = 60  # 5분 (5초 간격)
    feature_dim: int = 8
    prediction_timeout: float = 1.5  # 초
    
    # 로깅
    log_level: str = "INFO"
    
    # CORS 설정
    cors_origins: str = "*"  # 쉼표로 구분된 Origin 목록 (예: "http://localhost:3000,https://example.com")


# 하위 호환성을 위한 별칭
Settings = AIServiceSettings
settings = AIServiceSettings()

