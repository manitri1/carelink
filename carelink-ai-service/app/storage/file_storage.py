"""
파일 기반 저장 서비스
"""
import json
from pathlib import Path
from typing import Dict, Optional, List
import structlog

from app.config import settings

logger = structlog.get_logger()


class FileStorage:
    """파일 기반 저장 서비스"""
    
    def __init__(
        self,
        base_path: Optional[str] = None,
        dataset_path: Optional[str] = None,
    ):
        """
        초기화
        
        Args:
            base_path: 기본 저장 경로
            dataset_path: 데이터셋 저장 경로
        """
        self.base_path = Path(base_path or settings.model_storage_path)
        self.dataset_path = Path(dataset_path or settings.dataset_storage_path)
        
        # 디렉토리 생성
        self.base_path.mkdir(parents=True, exist_ok=True)
        self.dataset_path.mkdir(parents=True, exist_ok=True)
        
        # 메타데이터 파일 경로
        self.datasets_metadata_file = self.dataset_path / "metadata.json"
        self.training_jobs_file = self.base_path / "training_jobs.json"
        self.models_metadata_file = self.base_path / "models_metadata.json"
        
        logger.info(
            "FileStorage initialized",
            base_path=str(self.base_path),
            dataset_path=str(self.dataset_path),
        )
    
    def _load_json(self, file_path: Path, default: Dict = None) -> Dict:
        """JSON 파일 로드"""
        if default is None:
            default = {}
        
        if not file_path.exists():
            return default
        
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            logger.error("Failed to load JSON file", path=str(file_path), error=str(e))
            return default
    
    def _save_json(self, file_path: Path, data: Dict) -> None:
        """JSON 파일 저장"""
        try:
            file_path.parent.mkdir(parents=True, exist_ok=True)
            with open(file_path, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
        except Exception as e:
            logger.error("Failed to save JSON file", path=str(file_path), error=str(e))
            raise
    
    # 데이터셋 메타데이터 관리
    def save_dataset_metadata(self, dataset_id: str, metadata: Dict) -> None:
        """데이터셋 메타데이터 저장"""
        datasets = self._load_json(self.datasets_metadata_file, {})
        datasets[dataset_id] = metadata
        self._save_json(self.datasets_metadata_file, datasets)
        logger.info("Dataset metadata saved", dataset_id=dataset_id)
    
    def load_dataset_metadata(self, dataset_id: str) -> Optional[Dict]:
        """데이터셋 메타데이터 로드"""
        datasets = self._load_json(self.datasets_metadata_file, {})
        return datasets.get(dataset_id)
    
    def list_datasets(self) -> List[Dict]:
        """데이터셋 목록 조회"""
        datasets = self._load_json(self.datasets_metadata_file, {})
        return [
            {"id": dataset_id, **metadata}
            for dataset_id, metadata in datasets.items()
        ]
    
    def delete_dataset(self, dataset_id: str) -> bool:
        """데이터셋 삭제"""
        datasets = self._load_json(self.datasets_metadata_file, {})
        if dataset_id in datasets:
            del datasets[dataset_id]
            self._save_json(self.datasets_metadata_file, datasets)
            
            # 데이터셋 파일도 삭제
            dataset_file = self.dataset_path / f"{dataset_id}.json"
            if dataset_file.exists():
                dataset_file.unlink()
            
            logger.info("Dataset deleted", dataset_id=dataset_id)
            return True
        return False
    
    def save_dataset_data(self, dataset_id: str, data: Dict) -> None:
        """데이터셋 데이터 저장"""
        dataset_file = self.dataset_path / f"{dataset_id}.json"
        self._save_json(dataset_file, data)
        logger.info("Dataset data saved", dataset_id=dataset_id)
    
    def load_dataset_data(self, dataset_id: str) -> Optional[Dict]:
        """데이터셋 데이터 로드"""
        dataset_file = self.dataset_path / f"{dataset_id}.json"
        if not dataset_file.exists():
            return None
        return self._load_json(dataset_file, {})
    
    # 학습 작업 관리
    def save_training_job(self, job_id: str, job_data: Dict) -> None:
        """학습 작업 상태 저장"""
        jobs = self._load_json(self.training_jobs_file, {})
        jobs[job_id] = job_data
        self._save_json(self.training_jobs_file, jobs)
        logger.debug("Training job saved", job_id=job_id)
    
    def load_training_job(self, job_id: str) -> Optional[Dict]:
        """학습 작업 상태 로드"""
        jobs = self._load_json(self.training_jobs_file, {})
        return jobs.get(job_id)
    
    def list_training_jobs(self) -> List[Dict]:
        """학습 작업 목록 조회"""
        jobs = self._load_json(self.training_jobs_file, {})
        return [
            {"job_id": job_id, **job_data}
            for job_id, job_data in jobs.items()
        ]
    
    # 모델 메타데이터 관리
    def save_model_metadata(self, model_id: str, metadata: Dict) -> None:
        """모델 메타데이터 저장"""
        models = self._load_json(self.models_metadata_file, {})
        models[model_id] = metadata
        self._save_json(self.models_metadata_file, models)
        logger.info("Model metadata saved", model_id=model_id)
    
    def load_model_metadata(self, model_id: str) -> Optional[Dict]:
        """모델 메타데이터 로드"""
        models = self._load_json(self.models_metadata_file, {})
        return models.get(model_id)
    
    def list_models(self) -> List[Dict]:
        """모델 목록 조회"""
        models = self._load_json(self.models_metadata_file, {})
        return [
            {"id": model_id, **metadata}
            for model_id, metadata in models.items()
        ]

