"""
이벤트 구독자 서비스
"""
import json
import asyncio
from typing import Optional
import redis.asyncio as redis
import structlog

from app.config import settings
from app.services.prediction import PredictionService

logger = structlog.get_logger()

# 전역 변수
redis_client: Optional[redis.Redis] = None
prediction_service: Optional[PredictionService] = None
subscriber_task: Optional[asyncio.Task] = None


async def start_event_subscriber():
    """이벤트 구독자 시작"""
    global redis_client, prediction_service, subscriber_task
    
    try:
        # Redis 클라이언트 연결
        redis_client = redis.from_url(
            settings.redis_url,
            db=settings.redis_db,
            decode_responses=True,
        )
        
        # 연결 테스트
        await redis_client.ping()
        logger.info("Redis connected", url=settings.redis_url)
        
        # 예측 서비스 초기화
        prediction_service = PredictionService()
        
        # 이벤트 구독 시작
        subscriber_task = asyncio.create_task(subscribe_location_received())
        logger.info("Event subscriber started")
        
    except Exception as e:
        logger.error("Failed to start event subscriber", error=str(e), exc_info=True)
        raise


async def subscribe_location_received():
    """위치 데이터 수신 이벤트 구독"""
    global redis_client, prediction_service
    
    if redis_client is None or prediction_service is None:
        logger.error("Redis client or prediction service not initialized")
        return
    
    try:
        pubsub = redis_client.pubsub()
        await pubsub.subscribe("location.received")
        
        logger.info("Subscribed to location.received events")
        
        async for message in pubsub.listen():
            if message["type"] == "message":
                try:
                    event = json.loads(message["data"])
                    await handle_location_received(event, prediction_service)
                except Exception as e:
                    logger.error(
                        "Failed to handle location event",
                        error=str(e),
                        exc_info=True,
                    )
                    
    except Exception as e:
        logger.error("Event subscription failed", error=str(e), exc_info=True)
    finally:
        if pubsub:
            await pubsub.unsubscribe()
            await pubsub.close()


async def handle_location_received(event: dict, service: PredictionService):
    """
    위치 데이터 수신 이벤트 처리
    
    Args:
        event: 이벤트 데이터
        service: 예측 서비스 인스턴스
    """
    try:
        location_log = event.get("payload", {}).get("locationLog", {})
        patient_id = location_log.get("patientId")
        
        if not patient_id:
            logger.warning("Patient ID not found in event")
            return
        
        logger.info(
            "Location received event",
            patient_id=patient_id,
            location_log_id=location_log.get("id"),
        )
        
        # AI 예측 수행
        # 이벤트 구독 경로에서는 locationHistory를 받을 수 없으므로
        # 데이터베이스에서 조회하도록 include_history=True로 설정
        prediction = await service.predict(
            patient_id=patient_id,
            location={
                "latitude": location_log.get("latitude"),
                "longitude": location_log.get("longitude"),
                "accuracy": location_log.get("accuracy"),
                "timestamp": location_log.get("timestamp"),
            },
            include_history=True,
            provided_history=None,  # 이벤트 구독 경로에서는 locationHistory 없음
        )
        
        # 예측 결과 이벤트 발행
        await publish_prediction_event(patient_id, prediction)
        
        logger.info(
            "Prediction completed",
            patient_id=patient_id,
            risk_score=prediction["riskScore"],
            risk_level=prediction["riskLevel"],
        )
        
    except Exception as e:
        logger.error(
            "Failed to handle location received event",
            error=str(e),
            exc_info=True,
        )


async def publish_prediction_event(patient_id: str, prediction: dict):
    """
    예측 결과 이벤트 발행
    
    Args:
        patient_id: 환자 ID
        prediction: 예측 결과
    """
    global redis_client
    
    if redis_client is None:
        logger.warning("Redis client not initialized, skipping event publish")
        return
    
    try:
        event = {
            "type": "ai.prediction",
            "payload": {
                "patientId": patient_id,
                "riskScore": prediction["riskScore"],
                "isAnomaly": prediction["isAnomaly"],
                "predictionId": f"pred-{patient_id}-{prediction['timestamp']}",
            },
            "timestamp": prediction["timestamp"],
            "source": "carelink-ai-service",
        }
        
        await redis_client.publish("ai.prediction", json.dumps(event))
        
        logger.debug("Prediction event published", patient_id=patient_id)
        
    except Exception as e:
        logger.error(
            "Failed to publish prediction event",
            error=str(e),
            exc_info=True,
        )

