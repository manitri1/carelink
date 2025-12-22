"""
Supabase 클라이언트 유틸리티
"""
from typing import Optional
from supabase import create_client, Client
import structlog

from app.config import settings

logger = structlog.get_logger()

_supabase_client: Optional[Client] = None


def get_supabase_client() -> Client:
    """
    Supabase 클라이언트 싱글톤 인스턴스 반환
    
    Returns:
        Supabase 클라이언트 인스턴스
        
    Raises:
        ValueError: Supabase URL 또는 Key가 설정되지 않은 경우
    """
    global _supabase_client
    
    if _supabase_client is None:
        if not settings.supabase_url or not settings.supabase_key:
            error_msg = (
                "Supabase URL과 Key가 설정되지 않았습니다. "
                "환경 변수 SUPABASE_URL과 SUPABASE_KEY를 설정하세요."
            )
            logger.error(
                "Supabase configuration missing",
                supabase_url_set=bool(settings.supabase_url),
                supabase_key_set=bool(settings.supabase_key),
            )
            raise ValueError(error_msg)
        
        try:
            logger.info(
                "Initializing Supabase client",
                supabase_url=settings.supabase_url[:50] + "..." if settings.supabase_url and len(settings.supabase_url) > 50 else settings.supabase_url,
                supabase_key_set=bool(settings.supabase_key),
            )
            _supabase_client = create_client(
                settings.supabase_url,
                settings.supabase_key,
            )
            logger.info(
                "Supabase client initialized successfully",
                supabase_url=settings.supabase_url[:50] + "..." if settings.supabase_url and len(settings.supabase_url) > 50 else settings.supabase_url,
            )
        except Exception as e:
            logger.error(
                "Failed to initialize Supabase client",
                error=str(e),
                error_type=type(e).__name__,
                exc_info=True,
            )
            raise
    
    return _supabase_client


def reset_supabase_client():
    """
    Supabase 클라이언트 리셋 (테스트용)
    """
    global _supabase_client
    _supabase_client = None

