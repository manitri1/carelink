-- 최신 위치 데이터 확인 및 시뮬레이션 데이터 식별
-- 실제 태그 위치와 시뮬레이션 위치를 구분하여 확인

-- 1. 현재 최신 위치 확인 (시뮬레이션 포함)
SELECT 
  ll.id,
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  ll.created_at,
  d.device_id,
  CASE 
    WHEN (ll.latitude BETWEEN 36.09 AND 36.10) 
     AND (ll.longitude BETWEEN 129.33 AND 129.34)
    THEN '실제 태그 위치 (36.095522, 129.330488)'
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
    THEN '시뮬레이션 위치 (36.0322, 129.365)'
    ELSE '기타'
  END as location_type,
  ROW_NUMBER() OVER (ORDER BY ll.timestamp DESC) as recency_rank
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
ORDER BY ll.timestamp DESC
LIMIT 10;

-- 2. 시뮬레이션 데이터 개수 확인
SELECT 
  COUNT(*) as simulation_count,
  MIN(timestamp) as earliest_simulation,
  MAX(timestamp) as latest_simulation
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND (ll.latitude BETWEEN 36.03 AND 36.04)
  AND (ll.longitude BETWEEN 129.36 AND 129.37)
  AND ll.created_at >= NOW() - INTERVAL '7 days';

-- 3. 실제 태그 위치 데이터 개수 확인
SELECT 
  COUNT(*) as real_location_count,
  MIN(timestamp) as earliest_real,
  MAX(timestamp) as latest_real
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND NOT (
    (ll.latitude BETWEEN 36.03 AND 36.04)
    AND (ll.longitude BETWEEN 129.36 AND 129.37)
  )
  AND ll.created_at >= NOW() - INTERVAL '7 days';

-- 4. 최신 실제 태그 위치 확인 (시뮬레이션 제외)
SELECT 
  ll.id,
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  ll.accuracy,
  ll.battery_level
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND NOT (
    (ll.latitude BETWEEN 36.03 AND 36.04)
    AND (ll.longitude BETWEEN 129.36 AND 129.37)
  )
ORDER BY ll.timestamp DESC
LIMIT 1;

