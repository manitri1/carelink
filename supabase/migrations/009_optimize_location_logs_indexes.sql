-- location_logs 테이블 인덱스 최적화
-- is_simulation 플래그를 포함한 복합 인덱스 및 부분 인덱스 생성

-- 복합 인덱스: patient_id, is_simulation, timestamp 조합으로 조회 성능 향상
CREATE INDEX IF NOT EXISTS idx_location_logs_patient_simulation_timestamp 
ON location_logs(patient_id, is_simulation, timestamp DESC);

-- 실제 데이터만 조회 시 최적화를 위한 부분 인덱스
CREATE INDEX IF NOT EXISTS idx_location_logs_real_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터만 조회 시 최적화를 위한 부분 인덱스
CREATE INDEX IF NOT EXISTS idx_location_logs_simulation_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = TRUE;

-- 인덱스에 대한 주석 추가
COMMENT ON INDEX idx_location_logs_patient_simulation_timestamp IS '환자별, 시뮬레이션 여부별, 시간순 조회 최적화';
COMMENT ON INDEX idx_location_logs_real_patient_timestamp IS '실제 데이터만 조회 시 성능 최적화 (부분 인덱스)';
COMMENT ON INDEX idx_location_logs_simulation_patient_timestamp IS '시뮬레이션 데이터만 조회 시 성능 최적화 (부분 인덱스)';

