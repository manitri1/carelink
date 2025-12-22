"""
예측 서비스
"""
from typing import Dict, Optional, List
from datetime import datetime
import structlog

from app.config import settings
from app.services.preprocessing import PreprocessingService
from app.models.lstm_model import LSTMPredictor
from app.models.isolation_forest import IsolationForestPredictor
from app.database.supabase_client import get_supabase_client

logger = structlog.get_logger()


class PredictionService:
    """AI 예측 서비스"""
    
    def __init__(self):
        """예측 서비스 초기화"""
        self.preprocessing = PreprocessingService()
        self.lstm_predictor = LSTMPredictor()
        self.isolation_forest = IsolationForestPredictor()
        
        logger.info("PredictionService initialized")
    
    async def predict(
        self,
        patient_id: str,
        location: Dict,
        include_history: bool = True,
        provided_history: Optional[List[Dict]] = None,
    ) -> Dict:
        """
        위험 점수 예측
        
        Args:
            patient_id: 환자 ID
            location: 현재 위치 데이터
            include_history: 최근 위치 이력 포함 여부
            provided_history: 프론트엔드에서 제공한 위치 이력 (선택사항)
        
        Returns:
            예측 결과 딕셔너리
        """
        try:
            # 1. 최근 위치 이력 조회 (필요한 경우)
            history: List[Dict] = []
            history_source = "none"
            
            if include_history:
                # 우선순위 1: 프론트엔드에서 제공한 이력 사용
                if provided_history and len(provided_history) > 0:
                    history = provided_history
                    history_source = "provided"
                    logger.info(
                        "Using provided location history",
                        patient_id=patient_id,
                        count=len(history),
                    )
                else:
                    # 우선순위 2: Supabase에서 조회 (시뮬레이션 데이터 포함)
                    history = await self._get_location_history(
                        patient_id,
                        limit=settings.sequence_length,
                        include_simulation=True,  # 시뮬레이션 데이터도 포함
                    )
                    history_source = "database"
                    
                    # 데이터베이스에서 조회 실패 시 프론트엔드 이력 재시도
                    if len(history) == 0 and provided_history and len(provided_history) > 0:
                        history = provided_history
                        history_source = "provided_fallback"
                        logger.info(
                            "Using provided history as fallback (database returned empty)",
                            patient_id=patient_id,
                            count=len(history),
                        )
            
            # 2. 데이터 검증
            total_locations = len(history) + 1  # 현재 위치 포함
            minimum_required = 10
            warning_flag: Optional[str] = None
            
            if total_locations < minimum_required:
                logger.warning(
                    "Insufficient location data for accurate prediction",
                    patient_id=patient_id,
                    location_count=total_locations,
                    minimum_required=minimum_required,
                    history_source=history_source,
                    history_count=len(history),
                )
                warning_flag = "insufficient_data"
            
            # 3. 데이터 전처리
            processed_data = await self.preprocessing.preprocess(
                patient_id=patient_id,
                current_location=location,
                history=history,
            )
            
            # 4. LSTM 예측
            lstm_result = await self.lstm_predictor.predict(processed_data)
            
            logger.debug(
                "LSTM prediction result",
                patient_id=patient_id,
                pattern_prob=lstm_result["patternProb"],
                location_error=lstm_result["locationError"],
                original_location_error=lstm_result.get("originalLocationError", lstm_result["locationError"]),
                model_status=lstm_result.get("modelStatus", "unknown"),
                next_location=lstm_result.get("nextLocation"),
            )
            
            # 5. Isolation Forest 예측
            isolation_result = await self.isolation_forest.predict(processed_data)
            
            logger.debug(
                "Isolation Forest prediction result",
                patient_id=patient_id,
                anomaly_score=isolation_result["anomalyScore"],
                is_anomaly=isolation_result["isAnomaly"],
            )
            
            # 6. 예측 결과 검증
            validation_result = self._validate_prediction_results(
                lstm_result=lstm_result,
                isolation_result=isolation_result,
            )
            
            # 검증 실패 시 경고 플래그 추가
            if validation_result.get("hasWarning"):
                if warning_flag is None:
                    warning_flag = "prediction_validation_failed"
                else:
                    warning_flag = f"{warning_flag},prediction_validation_failed"
            
            # 7. 위험 점수 계산
            risk_score = self._calculate_risk_score(
                lstm_result=lstm_result,
                isolation_result=isolation_result,
            )
            
            # 8. 위험 등급 분류
            risk_level = self._classify_risk_level(risk_score)
            
            # 9. 권장 조치 생성
            recommendation = self._generate_recommendation(risk_score, risk_level)
            
            return {
                "riskScore": risk_score,
                "riskLevel": risk_level,
                "isAnomaly": isolation_result["isAnomaly"],
                "warning": warning_flag,
                "dataQuality": {
                    "locationCount": total_locations,
                    "minimumRequired": minimum_required,
                    "isSufficient": total_locations >= minimum_required,
                    "historySource": history_source,
                    "historyCount": len(history),
                },
                "validation": validation_result,
                "details": {
                    "lstm": {
                        "patternProb": {
                            "normal": lstm_result["patternProb"][0],
                            "anomaly": lstm_result["patternProb"][1],
                        },
                        "locationError": lstm_result["locationError"],
                        "originalLocationError": lstm_result.get("originalLocationError", lstm_result["locationError"]),
                        "nextLocationPrediction": lstm_result.get("nextLocation"),
                        "modelStatus": lstm_result.get("modelStatus", "unknown"),
                    },
                    "isolationForest": {
                        "anomalyScore": isolation_result["anomalyScore"],
                        "isAnomaly": isolation_result["isAnomaly"],
                    },
                },
                "recommendation": recommendation,
                "timestamp": datetime.utcnow().isoformat() + "Z",
            }
            
        except Exception as e:
            logger.error(
                "Prediction failed",
                patient_id=patient_id,
                error=str(e),
                exc_info=True,
            )
            raise
    
    async def _get_location_history(
        self,
        patient_id: str,
        limit: int = 60,
        include_simulation: bool = True,
    ) -> List[Dict]:
        """
        최근 위치 이력 조회
        
        Supabase에서 환자의 최근 위치 로그를 조회합니다.
        시뮬레이션 데이터도 포함하여 조회합니다.
        
        Args:
            patient_id: 환자 ID
            limit: 조회할 최대 위치 개수
            include_simulation: 시뮬레이션 데이터 포함 여부 (기본값: True)
            
        Returns:
            위치 이력 리스트 (시간순 정렬, 오래된 것부터)
        """
        try:
            supabase = get_supabase_client()
            
            logger.debug(
                "Attempting to retrieve location history from Supabase",
                patient_id=patient_id,
                include_simulation=include_simulation,
                limit=limit,
            )
            
            # 최근 위치 로그 조회 (시뮬레이션 데이터 포함)
            query = supabase.table("location_logs") \
                .select("*") \
                .eq("patient_id", patient_id) \
                .order("timestamp", desc=True) \
                .limit(limit)
            
            # 시뮬레이션 데이터 필터링 (include_simulation=False인 경우만)
            if not include_simulation:
                query = query.eq("is_simulation", False)
            
            logger.debug(
                "Executing Supabase query",
                patient_id=patient_id,
                include_simulation=include_simulation,
                query_table="location_logs",
            )
            
            response = query.execute()
            
            # 전체 테이블 데이터 개수 확인 (디버깅용)
            try:
                all_data_query = supabase.table("location_logs").select("*", count="exact")
                all_data_response = all_data_query.limit(1).execute()
                all_data_count = all_data_response.count if hasattr(all_data_response, 'count') and all_data_response.count is not None else None
                logger.debug(
                    "Total location_logs in database",
                    total_count=all_data_count,
                    sample_patient_ids=[row.get("patient_id") for row in (all_data_response.data[:5] if all_data_response.data else [])],
                )
            except Exception as count_error:
                logger.debug(
                    "Failed to get total count for debugging",
                    error=str(count_error),
                )
            
            logger.debug(
                "Supabase query executed",
                patient_id=patient_id,
                response_data_count=len(response.data) if response.data else 0,
                has_error=hasattr(response, 'error') and response.error is not None,
                query_patient_id=patient_id,
            )
            
            # 데이터 형식 변환
            history = []
            if response.data:
                for row in response.data:
                    history.append({
                        "latitude": float(row["latitude"]),
                        "longitude": float(row["longitude"]),
                        "timestamp": row["timestamp"],
                        "accuracy": float(row["accuracy"]) if row.get("accuracy") is not None else None,
                        "speed": float(row["speed"]) if row.get("speed") is not None else None,
                        "altitude": float(row["altitude"]) if row.get("altitude") is not None else None,
                        "heading": float(row["heading"]) if row.get("heading") is not None else None,
                        "batteryLevel": int(row["battery_level"]) if row.get("battery_level") is not None else None,
                        "isSimulation": row.get("is_simulation", False),  # 시뮬레이션 플래그 추가
                    })
            
            # 시간순 정렬 (오래된 것부터)
            history.reverse()
            
            # 전체 데이터 개수 확인 (필터링 전)
            try:
                count_query = supabase.table("location_logs") \
                    .select("*", count="exact") \
                    .eq("patient_id", patient_id)
                if not include_simulation:
                    count_query = count_query.eq("is_simulation", False)
                count_response = count_query.execute()
                total_in_db = count_response.count if hasattr(count_response, 'count') and count_response.count is not None else len(count_response.data) if count_response.data else 0
            except Exception as count_error:
                logger.warning(
                    "Failed to get total count",
                    patient_id=patient_id,
                    error=str(count_error),
                )
                total_in_db = len(response.data) if response.data else 0
            
            logger.info(
                "Location history retrieved",
                patient_id=patient_id,
                count=len(history),
                include_simulation=include_simulation,
                total_in_db=total_in_db,
                response_data_length=len(response.data) if response.data else 0,
            )
            
            # 데이터가 없을 경우 상세 로깅
            if len(history) == 0:
                logger.warning(
                    "No location history found in database",
                    patient_id=patient_id,
                    include_simulation=include_simulation,
                    total_in_db=total_in_db,
                    suggestion="Check if location data is being saved to location_logs table with matching patient_id",
                )
            
            return history
            
        except ValueError as e:
            # Supabase 설정이 안 된 경우
            logger.warning(
                "Supabase not configured, returning empty history",
                patient_id=patient_id,
                error=str(e),
            )
            return []
        except Exception as e:
            logger.error(
                "Failed to retrieve location history",
                patient_id=patient_id,
                error=str(e),
                error_type=type(e).__name__,
                exc_info=True,
            )
            # 에러 발생 시 빈 배열 반환 (서비스 중단 방지)
            return []
    
    def _calculate_risk_score(
        self,
        lstm_result: Dict,
        isolation_result: Dict,
        weights: Optional[Dict] = None,
    ) -> float:
        """
        통합 위험 점수 계산 (0.0 ~ 1.0)
        
        Args:
            lstm_result: LSTM 예측 결과
            isolation_result: Isolation Forest 예측 결과
            weights: 각 모델의 가중치
        
        Returns:
            위험 점수 (0.0 ~ 1.0)
        """
        if weights is None:
            weights = {
                "lstm_pattern": 0.4,
                "lstm_location_error": 0.3,
                "isolation_forest": 0.3,
            }
        
        # LSTM 패턴 분류 점수 (비정상 확률)
        lstm_anomaly_prob = lstm_result["patternProb"][1]
        
        # LSTM 위치 예측 오차 (정규화)
        location_error = lstm_result["locationError"]
        # 위치 오차가 매우 큰 경우 (10km 이상) 추가 가중치 적용
        max_error = 1000.0  # 최대 허용 오차 (미터)
        normalized_error = min(location_error / max_error, 1.0)
        
        # 위치 오차가 매우 큰 경우 (10km 이상) 추가 위험 점수 부여
        if location_error >= 10000.0:
            # 매우 큰 오차는 추가 위험 점수로 반영 (최대 0.2 추가)
            extra_risk = min(0.2, (location_error - 10000.0) / 50000.0)  # 10km 이상일 때 추가 위험
            normalized_error = min(1.0, normalized_error + extra_risk)
        
        # Isolation Forest 이상 점수
        isolation_score = isolation_result["anomalyScore"]
        
        # 가중 합산
        risk_score = (
            weights["lstm_pattern"] * lstm_anomaly_prob +
            weights["lstm_location_error"] * normalized_error +
            weights["isolation_forest"] * isolation_score
        )
        
        logger.debug(
            "Risk score calculation",
            lstm_pattern_contribution=weights["lstm_pattern"] * lstm_anomaly_prob,
            lstm_location_error_contribution=weights["lstm_location_error"] * normalized_error,
            isolation_forest_contribution=weights["isolation_forest"] * isolation_score,
            total_risk_score=risk_score,
            lstm_anomaly_prob=lstm_anomaly_prob,
            normalized_error=normalized_error,
            isolation_score=isolation_score,
        )
        
        # 0.0 ~ 1.0 범위로 클리핑
        return max(0.0, min(1.0, risk_score))
    
    def _classify_risk_level(self, risk_score: float) -> str:
        """
        위험 점수를 등급으로 분류
        
        Args:
            risk_score: 위험 점수 (0.0 ~ 1.0)
        
        Returns:
            위험 등급 (low/medium/high/critical)
        """
        if risk_score >= 0.8:
            return "critical"
        elif risk_score >= 0.6:
            return "high"
        elif risk_score >= 0.4:
            return "medium"
        else:
            return "low"
    
    def _generate_recommendation(
        self,
        risk_score: float,
        risk_level: str,
    ) -> Dict:
        """
        권장 조치 생성
        
        Args:
            risk_score: 위험 점수
            risk_level: 위험 등급
        
        Returns:
            권장 조치 딕셔너리
        """
        recommendations = {
            "critical": {
                "action": "즉시 알림 및 긴급 조치",
                "message": "위험 점수가 매우 높습니다. 즉시 환자 위치를 확인하고 필요 시 긴급 신고를 고려하세요.",
            },
            "high": {
                "action": "보호자에게 즉시 알림",
                "message": "비정상적인 이동 패턴이 감지되었습니다. 환자 위치를 확인하세요.",
            },
            "medium": {
                "action": "주의 깊은 모니터링",
                "message": "약간 비정상적인 패턴이 감지되었습니다. 계속 모니터링하세요.",
            },
            "low": {
                "action": "정상 모니터링",
                "message": "정상적인 이동 패턴입니다.",
            },
        }
        
        return recommendations.get(risk_level, recommendations["low"])
    
    def _validate_prediction_results(
        self,
        lstm_result: Dict,
        isolation_result: Dict,
    ) -> Dict:
        """
        예측 결과 검증
        
        Args:
            lstm_result: LSTM 예측 결과
            isolation_result: Isolation Forest 예측 결과
            
        Returns:
            검증 결과 딕셔너리
        """
        validation = {
            "isValid": True,
            "hasWarning": False,
            "warnings": [],
        }
        
        # 위치 오차 검증
        location_error = lstm_result.get("locationError", 0.0)
        MAX_REASONABLE_DISTANCE = 10000.0  # 10km
        
        # LSTM 모델에서 이미 검증된 경우 validation 정보 확인
        lstm_validation = lstm_result.get("validation")
        if lstm_validation and lstm_validation.get("warning"):
            validation["hasWarning"] = True
            original_error = lstm_validation.get("originalError", location_error)
            validation["warnings"].append(
                f"위치 예측 오차가 너무 큽니다: {original_error:.0f}m "
                f"(최대 허용: {MAX_REASONABLE_DISTANCE:.0f}m, 제한됨: {location_error:.0f}m)"
            )
        elif location_error > MAX_REASONABLE_DISTANCE:
            validation["hasWarning"] = True
            validation["warnings"].append(
                f"위치 예측 오차가 너무 큽니다: {location_error:.0f}m "
                f"(최대 허용: {MAX_REASONABLE_DISTANCE:.0f}m)"
            )
            logger.warning(
                "Predicted location error exceeds reasonable limit",
                error_meters=location_error,
                max_reasonable=MAX_REASONABLE_DISTANCE,
            )
        
        # LSTM 패턴 확률 검증
        pattern_prob = lstm_result.get("patternProb", [0.5, 0.5])
        if len(pattern_prob) >= 2:
            anomaly_prob = pattern_prob[1]
            if anomaly_prob < 0.0 or anomaly_prob > 1.0:
                validation["hasWarning"] = True
                validation["warnings"].append(
                    f"LSTM 패턴 확률이 유효 범위를 벗어났습니다: {anomaly_prob}"
                )
        
        # Isolation Forest 점수 검증
        anomaly_score = isolation_result.get("anomalyScore", 0.0)
        if anomaly_score < 0.0 or anomaly_score > 1.0:
            validation["hasWarning"] = True
            validation["warnings"].append(
                f"Isolation Forest 점수가 유효 범위를 벗어났습니다: {anomaly_score}"
            )
        
        if validation["hasWarning"]:
            validation["isValid"] = False
        
        return validation

