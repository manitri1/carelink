-- 활동 로그 테이블
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN ('walking', 'resting', 'eating', 'medication', 'bathroom', 'other')),
  description TEXT,
  location JSONB,
  duration INTEGER CHECK (duration >= 0 AND duration <= 1440),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  mood VARCHAR(20) CHECK (mood IN ('happy', 'calm', 'agitated', 'sad', 'neutral')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_activity_logs_patient_id ON activity_logs(patient_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON activity_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_activity_type ON activity_logs(activity_type);

-- updated_at 트리거 생성
CREATE TRIGGER update_activity_logs_updated_at BEFORE UPDATE ON activity_logs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) 정책 설정
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- RLS 정책: 사용자는 자신의 환자에 대한 활동 로그만 조회 가능
CREATE POLICY "Users can view activity logs for their patients"
  ON activity_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = activity_logs.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 활동 로그를 생성 가능
CREATE POLICY "Users can create activity logs for their patients"
  ON activity_logs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = activity_logs.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 활동 로그를 수정 가능
CREATE POLICY "Users can update activity logs for their patients"
  ON activity_logs
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = activity_logs.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

-- RLS 정책: 사용자는 자신의 환자에 대한 활동 로그를 삭제 가능
CREATE POLICY "Users can delete activity logs for their patients"
  ON activity_logs
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM patients
      WHERE patients.id = activity_logs.patient_id
      AND patients.user_id::text = auth.uid()::text
    )
  );

