-- 트래킹 테스트 페이지에서 생성된 시뮬레이션 데이터 삭제 스크립트
-- 
-- 사용 방법:
-- 1. Supabase 대시보드의 SQL Editor에서 실행
-- 2. 또는 psql로 실행: psql -h [host] -U [user] -d [database] -f cleanup_simulation_data.sql
--
-- ⚠️ 주의: 이 스크립트는 시뮬레이션 데이터를 삭제합니다. 실행 전에 백업을 권장합니다.

-- 시뮬레이션 데이터 식별 방법:
-- 1. 서울시청 좌표 근처 (37.5665 ± 0.01, 126.978 ± 0.01)
-- 2. 정확도가 일정함 (10-15m 범위)
-- 3. 특정 시간대의 데이터

-- 방법 1: 서울시청 좌표 근처 데이터 삭제 (권장)
-- 서울시청 좌표: 37.5665, 126.978
-- 반경 약 1km 이내 데이터 삭제
DELETE FROM location_logs
WHERE 
  -- 서울시청 좌표 근처 (±0.01도 ≈ 약 1km)
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988)
  -- 정확도가 일정한 경우 (시뮬레이션 특징)
  AND (accuracy BETWEEN 10 AND 15)
  -- 최근 생성된 데이터 (트래킹 테스트 사용 시점)
  AND created_at >= NOW() - INTERVAL '7 days';

-- 방법 2: 특정 디바이스의 시뮬레이션 데이터 삭제
-- 디바이스 ID를 알고 있는 경우
-- DELETE FROM location_logs
-- WHERE device_id = (
--   SELECT id FROM devices WHERE device_id = 'RF7Y9B6RCFXAMB'
-- )
-- AND (latitude BETWEEN 37.5565 AND 37.5765)
-- AND (longitude BETWEEN 126.968 AND 126.988)
-- AND created_at >= NOW() - INTERVAL '7 days';

-- 방법 3: 삭제 전 확인 (실제 삭제하지 않고 조회만)
-- SELECT 
--   id,
--   device_id,
--   latitude,
--   longitude,
--   accuracy,
--   timestamp,
--   created_at
-- FROM location_logs
-- WHERE 
--   (latitude BETWEEN 37.5565 AND 37.5765)
--   AND (longitude BETWEEN 126.968 AND 126.988)
--   AND (accuracy BETWEEN 10 AND 15)
--   AND created_at >= NOW() - INTERVAL '7 days'
-- ORDER BY created_at DESC;

-- 삭제된 데이터 수 확인
-- SELECT COUNT(*) as deleted_count
-- FROM location_logs
-- WHERE 
--   (latitude BETWEEN 37.5565 AND 37.5765)
--   AND (longitude BETWEEN 126.968 AND 126.988)
--   AND (accuracy BETWEEN 10 AND 15)
--   AND created_at >= NOW() - INTERVAL '7 days';

