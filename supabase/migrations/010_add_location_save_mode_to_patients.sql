-- 환자별 위치 데이터 저장 모드 추가
-- 'save': DB에 저장 (기본값)
-- 'realtime': 실시간 모드 (DB 저장 안 함)

ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS location_save_mode VARCHAR(10) DEFAULT 'save';

-- 인덱스 추가 (선택적, 조회 성능 향상)
CREATE INDEX IF NOT EXISTS idx_patients_location_save_mode 
ON patients(location_save_mode);

-- 기존 데이터는 'save' 모드로 설정
UPDATE patients 
SET location_save_mode = 'save' 
WHERE location_save_mode IS NULL;

-- 제약 조건 추가 (유효한 값만 허용)
ALTER TABLE patients 
ADD CONSTRAINT check_location_save_mode 
CHECK (location_save_mode IN ('save', 'realtime'));

-- 코멘트 추가
COMMENT ON COLUMN patients.location_save_mode IS '위치 데이터 저장 모드: save(DB 저장) 또는 realtime(실시간 모드, DB 저장 안 함)';

