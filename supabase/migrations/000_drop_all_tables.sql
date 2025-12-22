-- 모든 테이블 및 관련 객체 삭제
-- ⚠️ 주의: 이 스크립트는 모든 데이터를 삭제합니다. 프로덕션 환경에서는 사용하지 마세요.
-- 
-- 참고: 테이블 삭제 시 CASCADE 옵션으로 인해 다음이 자동으로 삭제됩니다:
-- - 트리거 (Triggers)
-- - RLS 정책 (Policies)
-- - 인덱스 (Indexes)
-- - 외래 키 제약 조건 (Foreign Keys)

-- 테이블 삭제 (의존성 순서대로 역순으로 삭제)
-- CASCADE 옵션으로 관련된 모든 객체가 자동으로 삭제됩니다
DROP TABLE IF EXISTS geofence_alerts CASCADE;
DROP TABLE IF EXISTS geo_fences CASCADE;
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS emergency_reports CASCADE;
DROP TABLE IF EXISTS location_logs CASCADE;
DROP TABLE IF EXISTS devices CASCADE;
DROP TABLE IF EXISTS smartthings_tokens CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 함수 삭제 (테이블과 독립적이므로 별도로 삭제)
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

