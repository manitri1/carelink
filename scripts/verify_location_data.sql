-- 위치 데이터 확인 및 검증 쿼리
-- Supabase SQL Editor에서 실행

-- 1. 전체 위치 데이터 통계
SELECT 
  COUNT(*) as total_logs,
  COUNT(DISTINCT device_id) as device_count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM location_logs;

-- 2. 최근 위치 데이터 (최근 10개)
SELECT 
  ll.id,
  d.device_id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.battery_level,
  ll.timestamp,
  ll.created_at,
  CASE 
    WHEN (ll.latitude BETWEEN 37.5565 AND 37.5765) 
     AND (ll.longitude BETWEEN 126.968 AND 126.988)
     AND (ll.accuracy BETWEEN 10 AND 15)
    THEN '시뮬레이션 가능'
    ELSE '실제 데이터'
  END as data_type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
ORDER BY ll.created_at DESC
LIMIT 10;

-- 3. 디바이스별 최신 위치
SELECT 
  d.device_id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.timestamp,
  CASE 
    WHEN (ll.latitude BETWEEN 36.0 AND 36.1) 
     AND (ll.longitude BETWEEN 129.3 AND 129.4)
    THEN '포항 지역'
    WHEN (ll.latitude BETWEEN 37.5565 AND 37.5765) 
     AND (ll.longitude BETWEEN 126.968 AND 126.988)
    THEN '서울시청 근처'
    ELSE '기타 지역'
  END as location_type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE ll.id IN (
  SELECT DISTINCT ON (device_id) id
  FROM location_logs
  ORDER BY device_id, timestamp DESC
)
ORDER BY ll.timestamp DESC;

-- 4. 포항 지역 데이터 확인 (위도: 36.0~36.1, 경도: 129.3~129.4)
SELECT 
  COUNT(*) as pohang_count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM location_logs
WHERE 
  (latitude BETWEEN 36.0 AND 36.1)
  AND (longitude BETWEEN 129.3 AND 129.4);

-- 5. 서울시청 근처 데이터 확인 (시뮬레이션 가능)
SELECT 
  COUNT(*) as seoul_count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM location_logs
WHERE 
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988);

