-- SmartThings 토큰 저장 테이블
CREATE TABLE IF NOT EXISTS smartthings_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  token_type VARCHAR(50) DEFAULT 'Bearer',
  scope TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_smartthings_tokens_user_id ON smartthings_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_smartthings_tokens_expires_at ON smartthings_tokens(expires_at);

-- RLS (Row Level Security) 정책
ALTER TABLE smartthings_tokens ENABLE ROW LEVEL SECURITY;

-- RLS 정책: 사용자는 자신의 토큰만 조회 가능
CREATE POLICY "Users can view their own SmartThings tokens"
  ON smartthings_tokens
  FOR SELECT
  USING (
    user_id::text = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM users
      WHERE users.id::text = auth.uid()::text
      AND users.role = 'operator'
    )
  );

-- RLS 정책: 사용자는 자신의 토큰만 생성 가능
CREATE POLICY "Users can insert their own SmartThings tokens"
  ON smartthings_tokens
  FOR INSERT
  WITH CHECK (user_id::text = auth.uid()::text);

-- RLS 정책: 사용자는 자신의 토큰만 수정 가능
CREATE POLICY "Users can update their own SmartThings tokens"
  ON smartthings_tokens
  FOR UPDATE
  USING (user_id::text = auth.uid()::text);

-- RLS 정책: 사용자는 자신의 토큰만 삭제 가능
CREATE POLICY "Users can delete their own SmartThings tokens"
  ON smartthings_tokens
  FOR DELETE
  USING (user_id::text = auth.uid()::text);

-- updated_at 자동 업데이트 트리거
CREATE TRIGGER update_smartthings_tokens_updated_at
  BEFORE UPDATE ON smartthings_tokens
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

