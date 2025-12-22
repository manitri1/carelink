-- location_logs 테이블에 is_simulation 컬럼 추가
-- 시뮬레이션 데이터와 실제 데이터를 구분하기 위한 플래그

-- 컬럼 추가
ALTER TABLE location_logs 
ADD COLUMN IF NOT EXISTS is_simulation BOOLEAN DEFAULT FALSE;

-- 기존 시뮬레이션 데이터 마킹
-- 포항 기본값 범위 (36.0322, 129.3650)
UPDATE location_logs
SET is_simulation = TRUE
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND is_simulation = FALSE
  AND created_at >= NOW() - INTERVAL '30 days';

-- 서울시청 범위 (37.5665, 126.9780) - 정확도가 10-15m인 경우 시뮬레이션 가능
UPDATE location_logs
SET is_simulation = TRUE
WHERE 
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988)
  AND (accuracy BETWEEN 10 AND 15)
  AND is_simulation = FALSE
  AND created_at >= NOW() - INTERVAL '30 days';

-- 인덱스 추가 (성능 최적화)
CREATE INDEX IF NOT EXISTS idx_location_logs_is_simulation 
ON location_logs(is_simulation);

-- 복합 인덱스 추가 (is_simulation과 timestamp 함께 조회 시 성능 향상)
CREATE INDEX IF NOT EXISTS idx_location_logs_patient_simulation_timestamp 
ON location_logs(patient_id, is_simulation, timestamp DESC);

-- 주석 추가
COMMENT ON COLUMN location_logs.is_simulation IS '시뮬레이션 데이터 여부 (true: 시뮬레이션, false: 실제 데이터)';

