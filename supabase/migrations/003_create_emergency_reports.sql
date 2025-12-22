-- 긴급 신고 테이블
CREATE TABLE IF NOT EXISTS emergency_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'in_progress', 'completed', 'cancelled')),
  trigger_type VARCHAR(20) NOT NULL CHECK (trigger_type IN ('manual', 'geofence_exit', 'ai_high_risk')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  risk_score DOUBLE PRECISION CHECK (risk_score >= 0 AND risk_score <= 1),
  description TEXT,
  control_center_report_id VARCHAR(255),
  submitted_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_emergency_reports_patient_id ON emergency_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_emergency_reports_user_id ON emergency_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_emergency_reports_status ON emergency_reports(status);
CREATE INDEX IF NOT EXISTS idx_emergency_reports_created_at ON emergency_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_reports_trigger_type ON emergency_reports(trigger_type);

-- updated_at 자동 업데이트 트리거
CREATE TRIGGER update_emergency_reports_updated_at BEFORE UPDATE ON emergency_reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE emergency_reports ENABLE ROW LEVEL SECURITY;

-- 보호자는 자신의 환자에 대한 신고만 조회 가능
CREATE POLICY "Caregivers can view own patient reports" ON emergency_reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = emergency_reports.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- 보호자는 자신의 환자에 대한 신고만 생성 가능
CREATE POLICY "Caregivers can create own patient reports" ON emergency_reports
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = emergency_reports.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- 보호자는 자신의 환자에 대한 신고만 수정 가능
CREATE POLICY "Caregivers can update own patient reports" ON emergency_reports
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = emergency_reports.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- 보호자는 자신의 환자에 대한 신고만 삭제 가능
CREATE POLICY "Caregivers can delete own patient reports" ON emergency_reports
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = emergency_reports.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

