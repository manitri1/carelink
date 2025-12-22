"""
데이터셋 관리 API 엔드포인트
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import structlog

from app.services.dataset import DatasetService
from app.storage import StorageService
from app.api.errors import ErrorCode, create_error_response
from app.api.v1.schemas import LocationData, DatasetItem
from app.api.v1.dependencies import get_storage_service

logger = structlog.get_logger()
router = APIRouter()


def get_dataset_service(
    storage: StorageService = Depends(get_storage_service),
) -> DatasetService:
    """데이터셋 서비스 의존성 주입"""
    return DatasetService(storage=storage)


class CreateDatasetRequest(BaseModel):
    """데이터셋 생성 요청"""
    model_config = ConfigDict()
    
    name: str = Field(..., description="데이터셋 이름")
    data: List[DatasetItem] = Field(..., description="데이터셋 데이터")
    config: Optional[Dict] = Field(default=None, description="데이터셋 설정")


class DatasetResponse(BaseModel):
    """데이터셋 응답"""
    model_config = ConfigDict()
    
    id: str
    name: str
    created_at: str
    updated_at: str
    config: Dict
    statistics: Dict
    data_size: int


class DatasetListResponse(BaseModel):
    """데이터셋 목록 응답"""
    model_config = ConfigDict()
    
    datasets: List[DatasetResponse]
    total: int


@router.post("/datasets", response_model=DatasetResponse, status_code=201)
async def create_dataset(
    request: CreateDatasetRequest,
    service: DatasetService = Depends(get_dataset_service),
):
    """
    데이터셋 생성
    
    새로운 데이터셋을 생성합니다.
    """
    try:
        # 데이터 변환
        data = [item.model_dump() for item in request.data]
        
        # 데이터셋 생성
        dataset = service.create_dataset(
            name=request.name,
            data=data,
            config=request.config,
        )
        
        return DatasetResponse(**dataset)
        
    except Exception as e:
        logger.error("Failed to create dataset", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.DATASET_CREATE_FAILED,
                f"데이터셋 생성 실패: {str(e)}",
            ),
        )


@router.get("/datasets", response_model=DatasetListResponse)
async def list_datasets(
    service: DatasetService = Depends(get_dataset_service),
):
    """
    데이터셋 목록 조회
    
    모든 데이터셋의 목록을 조회합니다.
    """
    try:
        datasets = service.list_datasets()
        
        return DatasetListResponse(
            datasets=[DatasetResponse(**dataset) for dataset in datasets],
            total=len(datasets),
        )
        
    except Exception as e:
        logger.error("Failed to list datasets", error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.DATASET_LIST_FAILED,
                f"데이터셋 목록 조회 실패: {str(e)}",
            ),
        )


@router.get("/datasets/{dataset_id}", response_model=DatasetResponse)
async def get_dataset(
    dataset_id: str,
    service: DatasetService = Depends(get_dataset_service),
):
    """
    데이터셋 상세 조회
    
    특정 데이터셋의 상세 정보를 조회합니다.
    """
    try:
        dataset = service.get_dataset(dataset_id)
        
        if dataset is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.DATASET_NOT_FOUND,
                    f"데이터셋을 찾을 수 없습니다: {dataset_id}",
                ),
            )
        
        return DatasetResponse(**dataset)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to get dataset", dataset_id=dataset_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.DATASET_GET_FAILED,
                f"데이터셋 조회 실패: {str(e)}",
            ),
        )


@router.delete("/datasets/{dataset_id}", status_code=204)
async def delete_dataset(
    dataset_id: str,
    service: DatasetService = Depends(get_dataset_service),
):
    """
    데이터셋 삭제
    
    특정 데이터셋을 삭제합니다.
    """
    try:
        result = service.delete_dataset(dataset_id)
        
        if not result:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.DATASET_NOT_FOUND,
                    f"데이터셋을 찾을 수 없습니다: {dataset_id}",
                ),
            )
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to delete dataset", dataset_id=dataset_id, error=str(e), exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.DATASET_DELETE_FAILED,
                f"데이터셋 삭제 실패: {str(e)}",
            ),
        )


@router.get("/datasets/{dataset_id}/samples")
async def get_dataset_samples(
    dataset_id: str,
    limit: int = Query(10, ge=1, le=100, description="샘플 개수"),
    offset: int = Query(0, ge=0, description="오프셋"),
    service: DatasetService = Depends(get_dataset_service),
):
    """
    데이터셋 샘플 조회
    
    특정 데이터셋의 샘플 데이터를 조회합니다.
    """
    try:
        samples = service.get_dataset_samples(
            dataset_id=dataset_id,
            limit=limit,
            offset=offset,
        )
        
        if samples is None:
            raise HTTPException(
                status_code=404,
                detail=create_error_response(
                    ErrorCode.DATASET_NOT_FOUND,
                    f"데이터셋을 찾을 수 없습니다: {dataset_id}",
                ),
            )
        
        return {
            "dataset_id": dataset_id,
            "samples": samples,
            "limit": limit,
            "offset": offset,
            "count": len(samples),
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "Failed to get dataset samples",
            dataset_id=dataset_id,
            error=str(e),
            exc_info=True,
        )
        raise HTTPException(
            status_code=500,
            detail=create_error_response(
                ErrorCode.DATASET_GET_FAILED,
                f"샘플 조회 실패: {str(e)}",
            ),
        )

