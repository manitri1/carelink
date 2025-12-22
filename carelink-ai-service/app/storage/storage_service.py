"""
통합 저장 서비스
"""
from typing import Dict, Optional, List
import structlog

from app.config import settings
from app.storage.file_storage import FileStorage

logger = structlog.get_logger()


class StorageService:
    """통합 저장 서비스"""
    
    def __init__(self, use_database: Optional[bool] = None):
        """
        초기화
        
        Args:
            use_database: 데이터베이스 사용 여부 (None이면 설정에서 가져옴)
        """
        self.use_database = use_database if use_database is not None else settings.use_database
        
        # 현재는 파일 저장만 지원
        self.file_storage = FileStorage()
        
        # 향후 데이터베이스 저장 지원 시
        # if self.use_database:
        #     self.db_storage = DatabaseStorage()
        
        logger.info(
            "StorageService initialized",
            use_database=self.use_database,
        )
    
    # 데이터셋 메타데이터 관리
    def save_dataset_metadata(self, dataset_id: str, metadata: Dict) -> None:
        """데이터셋 메타데이터 저장"""
        if self.use_database:
            # 향후 DB 저장 구현
            # self.db_storage.save_dataset_metadata(dataset_id, metadata)
            pass
        else:
            self.file_storage.save_dataset_metadata(dataset_id, metadata)
    
    def load_dataset_metadata(self, dataset_id: str) -> Optional[Dict]:
        """데이터셋 메타데이터 로드"""
        if self.use_database:
            # 향후 DB 로드 구현
            # return self.db_storage.load_dataset_metadata(dataset_id)
            return None
        else:
            return self.file_storage.load_dataset_metadata(dataset_id)
    
    def list_datasets(self) -> List[Dict]:
        """데이터셋 목록 조회"""
        if self.use_database:
            # 향후 DB 조회 구현
            # return self.db_storage.list_datasets()
            return []
        else:
            return self.file_storage.list_datasets()
    
    def delete_dataset(self, dataset_id: str) -> bool:
        """데이터셋 삭제"""
        if self.use_database:
            # 향후 DB 삭제 구현
            # return self.db_storage.delete_dataset(dataset_id)
            return False
        else:
            return self.file_storage.delete_dataset(dataset_id)
    
    def save_dataset_data(self, dataset_id: str, data: Dict) -> None:
        """데이터셋 데이터 저장"""
        # 데이터는 항상 파일로 저장
        self.file_storage.save_dataset_data(dataset_id, data)
    
    def load_dataset_data(self, dataset_id: str) -> Optional[Dict]:
        """데이터셋 데이터 로드"""
        # 데이터는 항상 파일에서 로드
        return self.file_storage.load_dataset_data(dataset_id)
    
    # 학습 작업 관리
    def save_training_job(self, job_id: str, job_data: Dict) -> None:
        """학습 작업 상태 저장"""
        if self.use_database:
            # 향후 DB 저장 구현
            # self.db_storage.save_training_job(job_id, job_data)
            pass
        else:
            self.file_storage.save_training_job(job_id, job_data)
    
    def load_training_job(self, job_id: str) -> Optional[Dict]:
        """학습 작업 상태 로드"""
        if self.use_database:
            # 향후 DB 로드 구현
            # return self.db_storage.load_training_job(job_id)
            return None
        else:
            return self.file_storage.load_training_job(job_id)
    
    def list_training_jobs(self) -> List[Dict]:
        """학습 작업 목록 조회"""
        if self.use_database:
            # 향후 DB 조회 구현
            # return self.db_storage.list_training_jobs()
            return []
        else:
            return self.file_storage.list_training_jobs()
    
    # 모델 메타데이터 관리
    def save_model_metadata(self, model_id: str, metadata: Dict) -> None:
        """모델 메타데이터 저장"""
        if self.use_database:
            # 향후 DB 저장 구현
            # self.db_storage.save_model_metadata(model_id, metadata)
            pass
        else:
            self.file_storage.save_model_metadata(model_id, metadata)
    
    def load_model_metadata(self, model_id: str) -> Optional[Dict]:
        """모델 메타데이터 로드"""
        if self.use_database:
            # 향후 DB 로드 구현
            # return self.db_storage.load_model_metadata(model_id)
            return None
        else:
            return self.file_storage.load_model_metadata(model_id)
    
    def list_models(self) -> List[Dict]:
        """모델 목록 조회"""
        if self.use_database:
            # 향후 DB 조회 구현
            # return self.db_storage.list_models()
            return []
        else:
            return self.file_storage.list_models()

