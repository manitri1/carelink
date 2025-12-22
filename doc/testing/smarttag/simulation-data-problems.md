# location_logs 시뮬레이션 데이터 문제점

## 개요

`location_logs` 테이블에 시뮬레이션 데이터와 실제 데이터가 혼재되어 있을 때 발생하는 주요 문제점들을 정리합니다.

---

## 주요 문제점

### 1. 최신 위치 조회 오류 ⚠️ **가장 심각**

**문제:**
- 시뮬레이션 데이터의 `timestamp`가 실제 태그 데이터보다 최신일 수 있음
- `findLatestLocationByPatientId()` 함수가 시뮬레이션 위치를 최신 위치로 반환
- 대시보드에 잘못된 위치가 표시됨

**예시:**
```
실제 태그 위치: 36.095522, 129.330488 (포항)
표시되는 위치: 36.0322, 129.365 (시뮬레이션 위치)
```

**영향:**
- 보호자가 환자의 실제 위치를 확인할 수 없음
- 긴급 상황 시 잘못된 위치로 인한 대응 지연
- 신뢰도 저하

**확인 방법:**
```sql
-- 최신 위치 확인 (시뮬레이션 포함)
SELECT 
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  CASE 
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
    THEN '시뮬레이션'
    ELSE '실제'
  END as type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
ORDER BY ll.timestamp DESC
LIMIT 1;
```

---

### 2. 지도 표시 오류

**문제:**
- 지도에 시뮬레이션 경로가 표시됨
- 실제 이동 경로와 혼동
- 고정 위치 감지 알고리즘이 시뮬레이션 데이터를 포함하여 잘못된 중심 좌표 계산

**영향:**
- 보호자가 환자의 실제 이동 경로를 파악할 수 없음
- 위치 기반 서비스의 신뢰도 저하
- 경로 분석 및 패턴 인식 오류

**예시:**
```
실제 이동: 포항 지역 내 이동
지도 표시: 포항 기본값(36.0322, 129.365)에서 원형 경로로 이동
```

---

### 3. AI 서비스 분석 오류

**문제:**
- AI 서비스가 시뮬레이션 데이터를 실제 데이터로 인식
- 이상 패턴 감지 시 잘못된 위험 점수 계산
- 시뮬레이션 데이터의 인위적인 패턴으로 인한 오분류

**영향:**
- 잘못된 위험 점수 산출
- 불필요한 긴급 신고 생성
- 실제 위험 상황을 놓칠 수 있음
- AI 모델 학습 데이터 오염

**데이터 흐름:**
```
location_logs (시뮬레이션 + 실제 혼재)
  ↓
AI 서비스 (위치 패턴 분석)
  ↓
잘못된 위험 점수 계산
  ↓
불필요한 긴급 신고 또는 실제 위험 놓침
```

---

### 4. Geo-fencing 서비스 오류

**문제:**
- Geo-fence 이탈 감지 시 시뮬레이션 위치를 기준으로 판단
- 실제로는 안전 구역 내에 있지만 시뮬레이션 위치가 구역 밖이면 오경보 발생
- 반대로 실제로는 구역 밖인데 시뮬레이션 위치가 구역 안이면 경보 누락

**영향:**
- **오경보 (False Positive)**: 불필요한 긴급 신고 생성
- **경보 누락 (False Negative)**: 실제 이탈 상황을 놓침
- 보호자 신뢰도 저하
- 긴급 신고 시스템의 신뢰성 저하

**예시:**
```
실제 위치: 36.095522, 129.330488 (안전 구역 내)
시뮬레이션 위치: 36.0322, 129.365 (안전 구역 밖)
결과: 오경보 발생 (실제로는 안전한데 경보 발생)
```

---

### 5. 통계 및 리포트 부정확성

**문제:**
- 일일 이동 거리 계산 시 시뮬레이션 데이터 포함
- 평균 속도, 최대 속도 등 통계 왜곡
- 활동 패턴 분석 오류

**영향:**
- 환자 활동 패턴 분석 부정확
- 의료진 판단에 오류 가능
- 리포트 신뢰도 저하

**예시:**
```
실제 이동 거리: 500m
시뮬레이션 이동 거리: 2km (원형 경로)
계산된 총 이동 거리: 2.5km (부정확)
```

---

### 6. 데이터 일관성 문제

**문제:**
- 같은 기기(`device_id`)에 대해 서로 다른 위치 데이터가 공존
- 시간순 정렬 시 시뮬레이션과 실제 데이터가 섞임
- 데이터 출처 추적 불가능

**영향:**
- 데이터 신뢰성 저하
- 디버깅 어려움
- 데이터 정합성 검증 불가

---

### 7. 배터리 및 기기 상태 정보 오류

**문제:**
- 시뮬레이션 데이터의 배터리 레벨이 실제와 다름
- 시뮬레이션 데이터의 `last_seen` 시간이 실제보다 최신
- 기기 상태 모니터링 오류

**영향:**
- 배터리 교체 시기 판단 오류
- 기기 연결 상태 모니터링 오류
- 기기 관리 시스템 신뢰도 저하

---

### 8. 성능 문제

**문제:**
- 불필요한 시뮬레이션 데이터로 인한 테이블 크기 증가
- 인덱스 성능 저하
- 쿼리 성능 저하

**영향:**
- 데이터베이스 용량 낭비
- 조회 성능 저하
- 비용 증가 (Supabase 스토리지)

---

## 문제 발생 시나리오

### 시나리오 1: 최신 위치 조회

```
1. 실제 태그 위치 업데이트: 36.095522, 129.330488 (2025-11-17 10:00)
2. 시뮬레이션 데이터 생성: 36.0322, 129.365 (2025-11-17 11:00)
3. findLatestLocationByPatientId() 호출
4. 결과: 시뮬레이션 위치 반환 (timestamp가 더 최신)
5. 대시보드에 잘못된 위치 표시
```

### 시나리오 2: Geo-fence 이탈 감지

```
1. 실제 태그: 안전 구역 내 (36.095522, 129.330488)
2. 시뮬레이션 위치: 안전 구역 밖 (36.0322, 129.365)
3. Geo-fencing 서비스가 시뮬레이션 위치 기준으로 판단
4. 오경보 발생: "환자가 안전 구역을 이탈했습니다"
5. 보호자에게 불필요한 알림 전송
```

### 시나리오 3: AI 위험 점수 계산

```
1. AI 서비스가 location_logs에서 최근 60개 위치 데이터 조회
2. 시뮬레이션 데이터가 포함되어 인위적인 패턴 감지
3. 잘못된 위험 점수 계산 (예: 0.8)
4. 긴급 신고 자동 생성
5. 실제로는 안전한 상황인데 긴급 신고 발생
```

---

## 문제 확인 방법

### 1. 최신 위치 확인

```sql
-- 시뮬레이션 데이터 포함 최신 위치
SELECT 
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  CASE 
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
    THEN '시뮬레이션'
    ELSE '실제'
  END as type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
ORDER BY ll.timestamp DESC
LIMIT 1;
```

### 2. 시뮬레이션 데이터 개수 확인

```sql
-- 시뮬레이션 데이터 개수
SELECT COUNT(*) as simulation_count
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND (ll.latitude BETWEEN 36.03 AND 36.04)
  AND (ll.longitude BETWEEN 129.36 AND 129.37)
  AND ll.created_at >= NOW() - INTERVAL '7 days';
```

### 3. 실제 데이터 개수 확인

```sql
-- 실제 데이터 개수
SELECT COUNT(*) as real_count
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND NOT (
    (ll.latitude BETWEEN 36.03 AND 36.04)
    AND (ll.longitude BETWEEN 129.36 AND 129.37)
  )
  AND ll.created_at >= NOW() - INTERVAL '7 days';
```

---

## 해결 방안

### 즉시 해결 (1단계)

**시뮬레이션 데이터 삭제:**
```sql
DELETE FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';
```

### 단기 해결 (2단계)

**최신 위치 조회 시 시뮬레이션 데이터 제외:**
- `findLatestLocationByPatientId()` 함수 수정
- 시뮬레이션 위치 범위를 쿼리에서 제외

### 장기 해결 (3단계)

**`is_simulation` 플래그 추가:**
- `location_logs` 테이블에 `is_simulation` 컬럼 추가
- 시뮬레이션 데이터 저장 시 `is_simulation = true` 설정
- 모든 조회 쿼리에서 `is_simulation = false` 조건 추가

---

## 예방 방법

1. **트래킹 테스트는 테스트용으로만 사용**
   - 실제 운영 환경에서는 사용하지 않기
   - 테스트 후 시뮬레이션 데이터 즉시 삭제

2. **실제 위치 데이터는 SmartThings 웹훅 사용**
   - SmartThings 앱에서 위치 공유 활성화
   - 웹훅이 정상 작동하는지 확인

3. **데이터 출처 구분**
   - 대시보드에서 위치 확인 시 실제 데이터인지 확인
   - 터미널 로그를 통해 데이터 출처 확인

---

## 관련 문서

- [시뮬레이션 데이터 관리](./simulation-data.md) - 상세한 해결 방법
- [위치 정확도 문제](./location-accuracy.md) - GPS 정확도 관련 문제
- [위치 감지 및 필터링](./location-detection.md) - 위치 필터링 방법

---

**문서 버전:** 1.0  
**최종 업데이트:** 2025년 11월  
**작성자:** CareLink 개발팀

