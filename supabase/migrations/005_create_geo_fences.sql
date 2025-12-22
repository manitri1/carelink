-- Geo-fence 테이블
CREATE TABLE IF NOT EXISTS geo_fences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('circle', 'polygon')),
  geometry JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  buffer_distance INTEGER DEFAULT 10 CHECK (buffer_distance >= 0 AND buffer_distance <= 1000),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Geo-fence 경보 테이블
CREATE TABLE IF NOT EXISTS geofence_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  geo_fence_id UUID NOT NULL REFERENCES geo_fences(id) ON DELETE CASCADE,
  alert_type VARCHAR(20) NOT NULL CHECK (alert_type IN ('exit', 'enter')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  distance DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  notification_sent BOOLEAN NOT NULL DEFAULT false,
  notification_channels TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_geo_fences_patient_id ON geo_fences(patient_id);
CREATE INDEX IF NOT EXISTS idx_geo_fences_user_id ON geo_fences(user_id);
CREATE INDEX IF NOT EXISTS idx_geo_fences_is_active ON geo_fences(is_active);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_patient_id ON geofence_alerts(patient_id);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_geo_fence_id ON geofence_alerts(geo_fence_id);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_timestamp ON geofence_alerts(timestamp DESC);

-- updated_at 트리거 생성
CREATE TRIGGER update_geo_fences_updated_at BEFORE UPDATE ON geo_fences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE geo_fences ENABLE ROW LEVEL SECURITY;
ALTER TABLE geofence_alerts ENABLE ROW LEVEL SECURITY;

-- RLS 정책: 사용자는 자신의 환자에 대한 Geo-fence만 조회 가능
CREATE POLICY "Users can view geofences for their patients"
  ON geo_fences
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = geo_fences.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 Geo-fence를 생성 가능
CREATE POLICY "Users can create geofences for their patients"
  ON geo_fences
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = geo_fences.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 Geo-fence를 수정 가능
CREATE POLICY "Users can update geofences for their patients"
  ON geo_fences
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = geo_fences.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 Geo-fence를 삭제 가능
CREATE POLICY "Users can delete geofences for their patients"
  ON geo_fences
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = geo_fences.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 경보만 조회 가능
CREATE POLICY "Users can view alerts for their patients"
  ON geofence_alerts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = geofence_alerts.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

