"""
데이터셋 서비스
"""
from typing import Dict, List, Optional
from datetime import datetime
import uuid
import structlog

from app.storage import StorageService

logger = structlog.get_logger()


class DatasetService:
    """데이터셋 서비스"""
    
    def __init__(self, storage: StorageService):
        """
        초기화
        
        Args:
            storage: 저장 서비스
        """
        self.storage = storage
        logger.info("DatasetService initialized")
    
    def create_dataset(
        self,
        name: str,
        data: List[Dict],
        config: Optional[Dict] = None,
    ) -> Dict:
        """
        데이터셋 생성
        
        Args:
            name: 데이터셋 이름
            data: 데이터셋 데이터
            config: 데이터셋 설정
        
        Returns:
            생성된 데이터셋 메타데이터
        """
        dataset_id = str(uuid.uuid4())
        
        # 통계 계산
        statistics = self._calculate_statistics(data)
        
        # 메타데이터 생성
        metadata = {
            "id": dataset_id,
            "name": name,
            "created_at": datetime.utcnow().isoformat(),
            "updated_at": datetime.utcnow().isoformat(),
            "config": config or {},
            "statistics": statistics,
            "data_size": len(data),
        }
        
        # 저장
        self.storage.save_dataset_metadata(dataset_id, metadata)
        self.storage.save_dataset_data(dataset_id, {"data": data})
        
        logger.info("Dataset created", dataset_id=dataset_id, name=name)
        
        return metadata
    
    def get_dataset(self, dataset_id: str) -> Optional[Dict]:
        """
        데이터셋 조회
        
        Args:
            dataset_id: 데이터셋 ID
        
        Returns:
            데이터셋 메타데이터
        """
        return self.storage.load_dataset_metadata(dataset_id)
    
    def get_dataset_with_data(self, dataset_id: str) -> Optional[Dict]:
        """
        데이터셋과 데이터 함께 조회
        
        Args:
            dataset_id: 데이터셋 ID
        
        Returns:
            데이터셋 메타데이터와 데이터
        """
        metadata = self.storage.load_dataset_metadata(dataset_id)
        if metadata is None:
            return None
        
        data = self.storage.load_dataset_data(dataset_id)
        if data is None:
            return None
        
        return {
            **metadata,
            "data": data.get("data", []),
        }
    
    def list_datasets(self) -> List[Dict]:
        """
        데이터셋 목록 조회
        
        Returns:
            데이터셋 목록
        """
        return self.storage.list_datasets()
    
    def delete_dataset(self, dataset_id: str) -> bool:
        """
        데이터셋 삭제
        
        Args:
            dataset_id: 데이터셋 ID
        
        Returns:
            삭제 성공 여부
        """
        result = self.storage.delete_dataset(dataset_id)
        if result:
            logger.info("Dataset deleted", dataset_id=dataset_id)
        return result
    
    def get_dataset_samples(
        self,
        dataset_id: str,
        limit: int = 10,
        offset: int = 0,
    ) -> Optional[List[Dict]]:
        """
        데이터셋 샘플 조회
        
        Args:
            dataset_id: 데이터셋 ID
            limit: 샘플 개수
            offset: 오프셋
        
        Returns:
            샘플 데이터
        """
        data = self.storage.load_dataset_data(dataset_id)
        if data is None:
            return None
        
        samples = data.get("data", [])
        return samples[offset:offset + limit]
    
    def _calculate_statistics(self, data: List[Dict]) -> Dict:
        """
        데이터셋 통계 계산
        
        Args:
            data: 데이터셋 데이터
        
        Returns:
            통계 정보
        """
        if not data:
            return {
                "total_items": 0,
                "pattern_types": {},
                "labels": {},
            }
        
        pattern_types = {}
        labels = {}
        total_locations = 0
        
        for item in data:
            pattern_type = item.get("patternType", "unknown")
            pattern_types[pattern_type] = pattern_types.get(pattern_type, 0) + 1
            
            label = item.get("label", "unknown")
            labels[label] = labels.get(label, 0) + 1
            
            locations = item.get("locations", [])
            total_locations += len(locations)
        
        return {
            "total_items": len(data),
            "total_locations": total_locations,
            "pattern_types": pattern_types,
            "labels": labels,
            "avg_locations_per_item": total_locations / len(data) if data else 0,
        }

