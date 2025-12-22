-- Simulator 위치 서비스 지원을 위한 devices 테이블 확장
-- 작성일: 2025년 1월

-- 위치 서비스 제공자 필드 추가
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS location_service_provider VARCHAR(50) 
DEFAULT 'simulator';

-- 제약 조건 추가 (smarttag, traccar, simulator만 허용)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'check_location_service_provider'
  ) THEN
    ALTER TABLE devices 
    ADD CONSTRAINT check_location_service_provider 
    CHECK (location_service_provider IN ('smarttag', 'traccar', 'simulator'));
  END IF;
END $$;

-- Simulator 설정 필드 추가 (JSONB)
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS simulator_config JSONB;

-- 기존 데이터 업데이트 (기본값 유지)
UPDATE devices 
SET location_service_provider = 'simulator' 
WHERE location_service_provider IS NULL;

-- 인덱스 추가 (Simulator 사용 디바이스 조회 최적화)
CREATE INDEX IF NOT EXISTS idx_devices_location_service_provider 
ON devices(location_service_provider) 
WHERE location_service_provider = 'simulator';

-- 코멘트 추가
COMMENT ON COLUMN devices.location_service_provider IS '위치 서비스 제공자: smarttag, traccar, simulator';
COMMENT ON COLUMN devices.simulator_config IS 'Simulator 설정 (JSON): { simulationId, pollingInterval, autoStart, batteryLevel }';

