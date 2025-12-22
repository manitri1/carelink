"""
공통 의존성 주입 함수
여러 엔드포인트에서 공통으로 사용되는 의존성 함수 정의
"""
from fastapi import Depends
from app.storage import StorageService


def get_storage_service() -> StorageService:
    """저장 서비스 의존성 주입 (공통)"""
    return StorageService()

