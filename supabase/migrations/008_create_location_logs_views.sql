-- location_logs 테이블에 대한 뷰 생성
-- 실제 데이터와 시뮬레이션 데이터를 논리적으로 분리하여 조회 용이성 향상

-- 실제 데이터만 조회하는 뷰
CREATE OR REPLACE VIEW location_logs_real AS
SELECT 
  id,
  patient_id,
  device_id,
  latitude,
  longitude,
  altitude,
  accuracy,
  speed,
  heading,
  battery_level,
  signal_strength,
  timestamp,
  created_at,
  is_simulation
FROM location_logs
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터만 조회하는 뷰
CREATE OR REPLACE VIEW location_logs_simulation AS
SELECT 
  id,
  patient_id,
  device_id,
  latitude,
  longitude,
  altitude,
  accuracy,
  speed,
  heading,
  battery_level,
  signal_strength,
  timestamp,
  created_at,
  is_simulation
FROM location_logs
WHERE is_simulation = TRUE;

-- 통합 통계 뷰
CREATE OR REPLACE VIEW location_logs_statistics AS
SELECT 
  patient_id,
  device_id,
  COUNT(*) FILTER (WHERE is_simulation = FALSE) as real_count,
  COUNT(*) FILTER (WHERE is_simulation = TRUE) as simulation_count,
  COUNT(*) as total_count,
  MAX(timestamp) FILTER (WHERE is_simulation = FALSE) as latest_real_timestamp,
  MAX(timestamp) FILTER (WHERE is_simulation = TRUE) as latest_simulation_timestamp,
  MAX(timestamp) as latest_timestamp
FROM location_logs
GROUP BY patient_id, device_id;

-- 뷰에 대한 주석 추가
COMMENT ON VIEW location_logs_real IS '실제 위치 데이터만 조회하는 뷰 (is_simulation = FALSE)';
COMMENT ON VIEW location_logs_simulation IS '시뮬레이션 위치 데이터만 조회하는 뷰 (is_simulation = TRUE)';
COMMENT ON VIEW location_logs_statistics IS '환자별/디바이스별 위치 데이터 통계 뷰';

