-- 실제 GPS 데이터 정확도 분석 쿼리
-- Supabase SQL Editor에서 실행

-- 1. 정확도 분포 분석
SELECT 
  CASE 
    WHEN accuracy <= 10 THEN '매우 정확 (≤10m)'
    WHEN accuracy <= 20 THEN '정확 (11-20m)'
    WHEN accuracy <= 50 THEN '보통 (21-50m)'
    WHEN accuracy <= 100 THEN '낮음 (51-100m)'
    ELSE '매우 낮음 (>100m)'
  END as accuracy_level,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage,
  ROUND(AVG(accuracy), 2) as avg_accuracy,
  ROUND(MIN(accuracy), 2) as min_accuracy,
  ROUND(MAX(accuracy), 2) as max_accuracy
FROM location_logs
WHERE created_at >= NOW() - INTERVAL '1 day'
GROUP BY 
  CASE 
    WHEN accuracy <= 10 THEN '매우 정확 (≤10m)'
    WHEN accuracy <= 20 THEN '정확 (11-20m)'
    WHEN accuracy <= 50 THEN '보통 (21-50m)'
    WHEN accuracy <= 100 THEN '낮음 (51-100m)'
    ELSE '매우 낮음 (>100m)'
  END
ORDER BY 
  CASE 
    WHEN accuracy_level = '매우 정확 (≤10m)' THEN 1
    WHEN accuracy_level = '정확 (11-20m)' THEN 2
    WHEN accuracy_level = '보통 (21-50m)' THEN 3
    WHEN accuracy_level = '낮음 (51-100m)' THEN 4
    ELSE 5
  END;

-- 2. 이동 속도 분석 (이상치 감지)
WITH location_with_speed AS (
  SELECT 
    ll.*,
    LAG(ll.latitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lat,
    LAG(ll.longitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lng,
    LAG(ll.timestamp) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_timestamp
  FROM location_logs ll
  WHERE ll.created_at >= NOW() - INTERVAL '1 day'
)
SELECT 
  id,
  device_id,
  latitude,
  longitude,
  accuracy,
  timestamp,
  -- Haversine 거리 계산 (간단한 근사값)
  (
    6371000 * acos(
      cos(radians(prev_lat)) * 
      cos(radians(latitude)) * 
      cos(radians(longitude) - radians(prev_lng)) + 
      sin(radians(prev_lat)) * 
      sin(radians(latitude))
    )
  ) as distance_meters,
  EXTRACT(EPOCH FROM (timestamp - prev_timestamp)) as time_seconds,
  CASE 
    WHEN prev_timestamp IS NOT NULL THEN
      (
        6371000 * acos(
          cos(radians(prev_lat)) * 
          cos(radians(latitude)) * 
          cos(radians(longitude) - radians(prev_lng)) + 
          sin(radians(prev_lat)) * 
          sin(radians(latitude))
        )
      ) / NULLIF(EXTRACT(EPOCH FROM (timestamp - prev_timestamp)), 0) * 3.6
    ELSE NULL
  END as speed_kmh
FROM location_with_speed
WHERE prev_timestamp IS NOT NULL
ORDER BY timestamp DESC
LIMIT 50;

-- 3. 비정상적인 이동 속도 감지 (이상치)
WITH location_with_speed AS (
  SELECT 
    ll.*,
    LAG(ll.latitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lat,
    LAG(ll.longitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lng,
    LAG(ll.timestamp) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_timestamp
  FROM location_logs ll
  WHERE ll.created_at >= NOW() - INTERVAL '1 day'
),
speed_calculated AS (
  SELECT 
    *,
    CASE 
      WHEN prev_timestamp IS NOT NULL THEN
        (
          6371000 * acos(
            cos(radians(prev_lat)) * 
            cos(radians(latitude)) * 
            cos(radians(longitude) - radians(prev_lng)) + 
            sin(radians(prev_lat)) * 
            sin(radians(latitude))
          )
        ) / NULLIF(EXTRACT(EPOCH FROM (timestamp - prev_timestamp)), 0) * 3.6
      ELSE NULL
    END as speed_kmh
  FROM location_with_speed
  WHERE prev_timestamp IS NOT NULL
)
SELECT 
  id,
  device_id,
  latitude,
  longitude,
  accuracy,
  timestamp,
  ROUND(speed_kmh, 2) as speed_kmh,
  '이상치 가능' as status
FROM speed_calculated
WHERE speed_kmh > 50 -- 50km/h 이상 (보행자 기준 비정상)
ORDER BY speed_kmh DESC;

-- 4. 위치 점프 감지 (큰 거리 이동)
WITH location_with_distance AS (
  SELECT 
    ll.*,
    LAG(ll.latitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lat,
    LAG(ll.longitude) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_lng,
    LAG(ll.timestamp) OVER (PARTITION BY ll.device_id ORDER BY ll.timestamp) as prev_timestamp
  FROM location_logs ll
  WHERE ll.created_at >= NOW() - INTERVAL '1 day'
)
SELECT 
  id,
  device_id,
  latitude,
  longitude,
  accuracy,
  timestamp,
  ROUND(
    (
      6371000 * acos(
        cos(radians(prev_lat)) * 
        cos(radians(latitude)) * 
        cos(radians(longitude) - radians(prev_lng)) + 
        sin(radians(prev_lat)) * 
        sin(radians(latitude))
      )
    ), 2
  ) as distance_meters,
  EXTRACT(EPOCH FROM (timestamp - prev_timestamp)) as time_seconds,
  '위치 점프 가능' as status
FROM location_with_distance
WHERE prev_timestamp IS NOT NULL
  AND (
    6371000 * acos(
      cos(radians(prev_lat)) * 
      cos(radians(latitude)) * 
      cos(radians(longitude) - radians(prev_lng)) + 
      sin(radians(prev_lat)) * 
      sin(radians(latitude))
    )
  ) > 200 -- 200m 이상 이동 (5초 간격 기준 비정상)
ORDER BY distance_meters DESC
LIMIT 20;

