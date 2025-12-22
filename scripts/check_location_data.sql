-- 특정 시간대의 위치 데이터 확인
-- 2025-11-18 22:19:36 근처 데이터 조회

-- 1. 해당 시간대의 위치 데이터 확인
SELECT 
  ll.id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.speed,
  ll.timestamp,
  ll.created_at,
  ll.is_simulation,
  d.device_id,
  CASE 
    WHEN ll.is_simulation = TRUE THEN '시뮬레이션'
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
     AND ll.is_simulation = FALSE
    THEN '포항 기본값 범위 (시뮬레이션 가능)'
    ELSE '실제 데이터'
  END as data_type,
  -- 포항 기본값과의 거리 계산 (미터)
  (
    6371000 * ACOS(
      COS(RADIANS(36.0322)) * COS(RADIANS(ll.latitude)) *
      COS(RADIANS(ll.longitude) - RADIANS(129.365)) +
      SIN(RADIANS(36.0322)) * SIN(RADIANS(ll.latitude))
    )
  ) as distance_from_default_meters
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE ll.timestamp BETWEEN '2025-11-18 22:19:00'::timestamp AND '2025-11-18 22:20:00'::timestamp
ORDER BY ll.timestamp DESC;

-- 2. 포항 기본값 범위 내 데이터 통계
SELECT 
  COUNT(*) as total_count,
  COUNT(*) FILTER (WHERE is_simulation = TRUE) as simulation_count,
  COUNT(*) FILTER (WHERE is_simulation = FALSE) as real_count,
  MIN(timestamp) as earliest,
  MAX(timestamp) as latest
FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND timestamp >= '2025-11-18 22:00:00'::timestamp;

-- 3. 해당 좌표와 정확히 일치하는 데이터 확인
SELECT 
  ll.id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.speed,
  ll.timestamp,
  ll.is_simulation,
  d.device_id
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE 
  ABS(ll.latitude - 36.033199) < 0.0001
  AND ABS(ll.longitude - 129.365052) < 0.0001
  AND ABS(ll.accuracy - 10.1) < 0.1
ORDER BY ll.timestamp DESC
LIMIT 10;

