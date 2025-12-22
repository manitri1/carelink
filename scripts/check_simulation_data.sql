-- 시뮬레이션 데이터 확인 쿼리
-- Supabase SQL Editor에서 실행하여 삭제될 데이터를 먼저 확인하세요

-- 1. 삭제될 데이터 개수 확인
SELECT 
  COUNT(*) as total_count,
  MIN(created_at) as earliest_date,
  MAX(created_at) as latest_date
FROM location_logs
WHERE 
  -- 서울시청 좌표 근처 (±0.01도 ≈ 약 1km)
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988)
  -- 정확도가 일정한 경우 (시뮬레이션 특징)
  AND (accuracy BETWEEN 10 AND 15)
  -- 최근 생성된 데이터 (트래킹 테스트 사용 시점)
  AND created_at >= NOW() - INTERVAL '7 days';

-- 2. 삭제될 데이터 샘플 조회 (최근 10개)
SELECT 
  id,
  device_id,
  latitude,
  longitude,
  accuracy,
  battery_level,
  timestamp,
  created_at
FROM location_logs
WHERE 
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988)
  AND (accuracy BETWEEN 10 AND 15)
  AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 10;

-- 3. 디바이스별 시뮬레이션 데이터 개수
SELECT 
  d.device_id,
  COUNT(*) as simulation_count
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE 
  (ll.latitude BETWEEN 37.5565 AND 37.5765)
  AND (ll.longitude BETWEEN 126.968 AND 126.988)
  AND (ll.accuracy BETWEEN 10 AND 15)
  AND ll.created_at >= NOW() - INTERVAL '7 days'
GROUP BY d.device_id
ORDER BY simulation_count DESC;

