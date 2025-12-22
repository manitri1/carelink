# AI 위험도 분석 개선 가이드

## 개요

현재 AI 위험도 분석 시스템의 문제점과 개선 방법을 정리한 문서입니다.

## 현재 상황 분석

### 위험 점수 88%의 구성

현재 위험 점수 88%는 다음과 같이 계산되었습니다:

```
위험 점수 = (LSTM 패턴 확률 × 0.4) + (위치 오차 정규화 × 0.3) + (Isolation Forest 점수 × 0.3)
         = (100% × 0.4) + (100% × 0.3) + (59% × 0.3)
         = 40% + 30% + 18%
         = 88%
```

### 각 항목별 문제점

#### 1. LSTM 패턴 분석: 100% (비정상)

**현재 값**: 비정상 패턴 확률 100%

**문제 원인**:
- 위치 이력 조회 기능이 구현되지 않음 (`_get_location_history` 메서드가 빈 배열 반환)
- LSTM 모델은 시퀀스 데이터(최근 60개 위치)가 필요한데, 현재 위치 1개만 제공됨
- 데이터 부족으로 패딩이 발생하여 모두 동일한 값으로 채워짐
- 모델이 패턴을 학습할 수 없어 비정상으로 판단

**영향**: 가중치 40%로 위험 점수에 40% 기여

#### 2. 위치 예측 오차: 123172m (약 123km)

**현재 값**: 실제 위치와 예측 위치 간 거리 123km

**문제 원인**:
- 위치 이력이 없어 LSTM 모델이 정확한 다음 위치를 예측할 수 없음
- 모델 출력값을 실제 좌표로 변환할 때 `(위도 × 90, 경도 × 180)` 공식 사용
- 학습되지 않은 모델은 정규화된 값(-1 ~ 1)을 출력하여 실제 좌표로 변환 시 매우 큰 값 발생
- 예: 모델이 `[0.5, 0.5]`를 출력하면 → `(45도, 90도)`로 변환되어 실제 위치와 큰 차이 발생

**영향**: 정규화 시 100% (최대값)로 클리핑되어 가중치 30%로 위험 점수에 30% 기여

#### 3. Isolation Forest 이상 점수: 59%

**현재 값**: 이상 점수 59%

**문제 원인**:
- 위치 데이터가 1개만 있어 통계적 특징(속도, 거리, 방향 변화 등)을 계산할 수 없음
- 모델이 학습되지 않았거나 부족한 데이터로 인해 불완전한 이상 점수 반환
- 59%는 모델이 확신하지 못하는 중간 수준의 이상 점수

**영향**: 가중치 30%로 위험 점수에 약 18% 기여 (59% × 30% = 17.7%)

## 데이터 소스 확인

### 현재 데이터 흐름

1. **외부 위치 서비스** (Smart Tag, Traccar 등) → 위치 데이터 수신
2. **메인 플랫폼** → `location.received` 이벤트 발행
3. **AI 서비스** → 이벤트 구독 및 예측 수행
4. **예측 결과** → `ai.prediction` 이벤트 발행
5. **메인 플랫폼** → 위험 점수 표시

### 문제점

- ✅ 외부 위치 데이터는 정상적으로 수신됨
- ❌ AI 서비스가 위치 이력을 조회하지 못함
- ❌ 현재 위치 1개만으로 예측을 수행하여 부정확함

## 개선 방법

### 즉시 조치 사항 (우선순위: 높음)

#### 1. 위치 이력 조회 기능 구현

**파일**: `carelink-ai-service/app/services/prediction.py`

**현재 상태**:
```python
async def _get_location_history(
    self,
    patient_id: str,
    limit: int = 60,
) -> List[Dict]:
    """
    최근 위치 이력 조회
    
    TODO: Supabase에서 실제 데이터 조회 구현
    """
    # 임시 구현
    return []
```

**개선 방법**:
```python
async def _get_location_history(
    self,
    patient_id: str,
    limit: int = 60,
) -> List[Dict]:
    """
    최근 위치 이력 조회
    
    Supabase에서 환자의 최근 위치 로그를 조회합니다.
    """
    try:
        from app.database.supabase_client import get_supabase_client
        
        supabase = get_supabase_client()
        
        # 최근 위치 로그 조회
        response = supabase.table("location_logs") \
            .select("*") \
            .eq("patient_id", patient_id) \
            .order("timestamp", desc=True) \
            .limit(limit) \
            .execute()
        
        # 데이터 형식 변환
        history = []
        for row in response.data:
            history.append({
                "latitude": row["latitude"],
                "longitude": row["longitude"],
                "timestamp": row["timestamp"],
                "accuracy": row.get("accuracy"),
                "speed": row.get("speed"),
                "altitude": row.get("altitude"),
                "heading": row.get("heading"),
            })
        
        # 시간순 정렬 (오래된 것부터)
        history.reverse()
        
        logger.info(
            "Location history retrieved",
            patient_id=patient_id,
            count=len(history),
        )
        
        return history
        
    except Exception as e:
        logger.error(
            "Failed to retrieve location history",
            patient_id=patient_id,
            error=str(e),
            exc_info=True,
        )
        return []
```

**필요 작업**:
- Supabase 클라이언트 설정 확인
- `location_logs` 테이블 구조 확인
- 환자 ID와 위치 로그 연결 확인

#### 2. 모델 학습 상태 확인

**파일**: `carelink-ai-service/app/models/lstm_model.py`

**확인 사항**:
- LSTM 모델 파일이 존재하는지 확인
- 모델이 제대로 로드되는지 확인
- 모델이 학습된 상태인지 확인

**개선 방법**:
```python
def _load_model(self):
    """모델 로드"""
    try:
        model_path = settings.lstm_model_path
        
        if not os.path.exists(model_path):
            logger.warning(
                "LSTM model file not found",
                path=model_path,
            )
            # 기본 모델 생성 및 경고 표시
            self.model = LocationPatternLSTM(...)
            logger.warning("Using untrained model - predictions may be inaccurate")
            return
        
        # 모델 로드
        state_dict = torch.load(model_path, map_location=self.device)
        # ... 모델 로드 로직
        
        logger.info("LSTM model loaded successfully", path=model_path)
        
    except Exception as e:
        logger.error("Failed to load LSTM model", error=str(e))
        raise
```

#### 3. 데이터 검증 추가

**파일**: `carelink-ai-service/app/services/prediction.py`

**개선 방법**:
```python
async def predict(
    self,
    patient_id: str,
    location: Dict,
    include_history: bool = True,
) -> Dict:
    """위험 점수 예측"""
    try:
        # 위치 이력 조회
        history: List[Dict] = []
        if include_history:
            history = await self._get_location_history(
                patient_id,
                limit=settings.sequence_length,
            )
        
        # 데이터 검증
        total_locations = len(history) + 1  # 현재 위치 포함
        if total_locations < 10:
            logger.warning(
                "Insufficient location data for accurate prediction",
                patient_id=patient_id,
                location_count=total_locations,
                minimum_required=10,
            )
            # 경고 플래그 추가
            warning_flag = "insufficient_data"
        else:
            warning_flag = None
        
        # 데이터 전처리
        processed_data = await self.preprocessing.preprocess(
            patient_id=patient_id,
            current_location=location,
            history=history,
        )
        
        # 예측 수행
        # ... 기존 로직
        
        # 결과에 경고 플래그 추가
        return {
            "riskScore": risk_score,
            "riskLevel": risk_level,
            "isAnomaly": isolation_result["isAnomaly"],
            "warning": warning_flag,  # 경고 플래그 추가
            "details": {
                # ... 기존 details
            },
            # ... 기존 필드
        }
```

### 장기 개선 사항 (우선순위: 중간)

#### 1. 위치 데이터 수집 강화

**목표**: 최소 1주일 이상의 위치 데이터 수집

**방법**:
- 위치 데이터 수신 시 자동으로 Supabase에 저장
- 위치 데이터 보관 기간 설정 (최소 30일)
- 정기적인 데이터 백업

#### 2. 모델 재학습

**목표**: 충분한 데이터로 모델 재학습

**방법**:
- 최소 1개월 이상의 위치 데이터 수집
- 정상 패턴과 비정상 패턴 데이터 분류
- 모델 학습 스크립트 실행
- 학습된 모델 배포

#### 3. 예측 결과 검증 로직 추가

**파일**: `carelink-ai-service/app/models/lstm_model.py`

**개선 방법**:
```python
async def predict(self, processed_data: Dict) -> Dict:
    """LSTM 모델 예측"""
    # ... 기존 예측 로직
    
    # 예측 위치 검증
    if predicted_location is not None:
        # 실제 위치와의 거리 계산
        location_error = self._haversine_distance(
            actual_location,
            predicted_location,
        )
        
        # 합리적인 범위 검증 (예: 10km 이내)
        MAX_REASONABLE_DISTANCE = 10000  # 10km
        if location_error > MAX_REASONABLE_DISTANCE:
            logger.warning(
                "Predicted location is too far from actual location",
                error_meters=location_error,
                actual=actual_location.tolist(),
                predicted=predicted_location.tolist(),
            )
            # 오차를 최대값으로 제한
            location_error = min(location_error, MAX_REASONABLE_DISTANCE)
    
    return {
        "patternProb": pattern_prob.tolist(),
        "locationError": float(location_error),
        "nextLocation": predicted_location_dict,
        "validation": {
            "isValid": location_error <= MAX_REASONABLE_DISTANCE,
            "warning": location_error > MAX_REASONABLE_DISTANCE,
        },
    }
```

## 구현 우선순위

### Phase 1: 즉시 조치 (1주일 이내)

1. ✅ 위치 이력 조회 기능 구현
   - Supabase 클라이언트 설정
   - `_get_location_history` 메서드 구현
   - 테스트 및 검증

2. ✅ 데이터 검증 로직 추가
   - 위치 데이터 개수 확인
   - 경고 플래그 추가
   - UI에 경고 표시

3. ✅ 모델 로드 상태 확인
   - 모델 파일 존재 여부 확인
   - 로드 실패 시 명확한 에러 메시지
   - UI에 모델 상태 표시

### Phase 2: 단기 개선 (1개월 이내)

1. 예측 결과 검증 로직 추가
   - 예측 위치 유효성 검증
   - 합리적인 범위 내 값만 사용

2. 위치 데이터 수집 강화
   - 자동 저장 확인
   - 데이터 보관 정책 수립

3. 로깅 및 모니터링 개선
   - 예측 과정 상세 로깅
   - 모델 성능 모니터링

### Phase 3: 장기 개선 (3개월 이내)

1. 모델 재학습
   - 충분한 데이터 수집
   - 모델 학습 및 평가
   - 프로덕션 배포

2. 성능 최적화
   - 예측 속도 개선
   - 메모리 사용량 최적화

3. 고급 기능 추가
   - 실시간 학습 (Online Learning)
   - 앙상블 모델 적용

## 체크리스트

### 즉시 조치

- [ ] Supabase 클라이언트 설정 확인
- [ ] `_get_location_history` 메서드 구현
- [ ] 위치 이력 조회 테스트
- [ ] 데이터 검증 로직 추가
- [ ] 모델 로드 상태 확인 로직 추가
- [ ] UI에 경고 메시지 표시

### 단기 개선

- [ ] 예측 결과 검증 로직 구현
- [ ] 위치 데이터 자동 저장 확인
- [ ] 로깅 시스템 개선
- [ ] 모니터링 대시보드 추가

### 장기 개선

- [ ] 충분한 위치 데이터 수집 (최소 1개월)
- [ ] 모델 재학습 스크립트 작성
- [ ] 모델 평가 및 검증
- [ ] 프로덕션 배포

## 참고 사항

1. **위치 이력 조회**: 현재 `_get_location_history` 메서드가 빈 배열을 반환하여 모델이 정확한 예측을 할 수 없습니다.

2. **모델 학습 상태**: LSTM 및 Isolation Forest 모델이 제대로 학습되었는지 확인이 필요합니다.

3. **데이터 품질**: 최소 10-20개 이상의 위치 데이터가 있어야 정확한 예측이 가능합니다.

4. **예측 결과 검증**: 예측된 위치가 합리적인 범위 내에 있는지 검증하는 로직이 필요합니다.

## 관련 파일

- `carelink-ai-service/app/services/prediction.py` - 예측 서비스
- `carelink-ai-service/app/services/preprocessing.py` - 데이터 전처리
- `carelink-ai-service/app/models/lstm_model.py` - LSTM 모델
- `carelink-ai-service/app/models/isolation_forest.py` - Isolation Forest 모델
- `carelink/src/components/dashboard/ai-prediction-card.tsx` - UI 컴포넌트
- `carelink/src/components/dashboard/ai-prediction-details-dialog.tsx` - 상세 정보 다이얼로그

