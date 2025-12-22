"""
저장 서비스 추상화
"""
from typing import Protocol, Dict, Optional, List
from abc import ABC, abstractmethod


class IStorageService(Protocol):
    """저장 서비스 인터페이스"""
    
    def save_dataset_metadata(self, dataset_id: str, metadata: Dict) -> None:
        """데이터셋 메타데이터 저장"""
        ...
    
    def load_dataset_metadata(self, dataset_id: str) -> Optional[Dict]:
        """데이터셋 메타데이터 로드"""
        ...
    
    def list_datasets(self) -> List[Dict]:
        """데이터셋 목록 조회"""
        ...
    
    def delete_dataset(self, dataset_id: str) -> bool:
        """데이터셋 삭제"""
        ...
    
    def save_training_job(self, job_id: str, job_data: Dict) -> None:
        """학습 작업 상태 저장"""
        ...
    
    def load_training_job(self, job_id: str) -> Optional[Dict]:
        """학습 작업 상태 로드"""
        ...
    
    def list_training_jobs(self) -> List[Dict]:
        """학습 작업 목록 조회"""
        ...
    
    def save_model_metadata(self, model_id: str, metadata: Dict) -> None:
        """모델 메타데이터 저장"""
        ...
    
    def load_model_metadata(self, model_id: str) -> Optional[Dict]:
        """모델 메타데이터 로드"""
        ...
    
    def list_models(self) -> List[Dict]:
        """모델 목록 조회"""
        ...


from app.storage.file_storage import FileStorage
from app.storage.storage_service import StorageService

__all__ = [
    "IStorageService",
    "FileStorage",
    "StorageService",
]

