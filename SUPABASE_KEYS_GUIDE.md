# Supabase API 키 찾기 가이드

## 📍 Supabase 대시보드에서 API 키 찾는 방법

### 1단계: Supabase 로그인 및 프로젝트 선택

1. [https://supabase.com](https://supabase.com) 접속
2. 로그인 (또는 계정 생성)
3. 프로젝트 목록에서 사용할 프로젝트 선택

### 2단계: Settings 메뉴로 이동

1. 왼쪽 사이드바에서 **Settings** (⚙️ 아이콘) 클릭
2. **API** 메뉴 클릭

### 3단계: API 키 확인

Settings → API 페이지에서 다음 정보를 확인할 수 있습니다:

#### 🔗 Project URL
- **위치**: "Project URL" 섹션
- **형태**: `https://xxxxxxxxxxxxx.supabase.co`
- **용도**: `.env.local`의 `NEXT_PUBLIC_SUPABASE_URL`에 사용

#### 🔑 anon/public key
- **위치**: "Project API keys" 섹션의 **anon public** 키
- **형태**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (긴 문자열)
- **용도**: `.env.local`의 `NEXT_PUBLIC_SUPABASE_ANON_KEY`에 사용
- **주의**: 클라이언트 사이드에서 사용 가능 (공개 키)

#### 🔐 service_role key
- **위치**: "Project API keys" 섹션의 **service_role** 키
- **형태**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (긴 문자열)
- **용도**: `.env.local`의 `SUPABASE_SERVICE_ROLE_KEY`에 사용
- **주의**: 
  - ⚠️ **절대 클라이언트 사이드에 노출하지 마세요!**
  - 서버 사이드에서만 사용
  - RLS 정책을 우회할 수 있는 권한이 있음

### 4단계: 키 복사 및 환경 변수 설정

1. 각 키 옆의 **복사 버튼** (📋) 클릭
2. 프로젝트 루트에 `.env.local` 파일 생성 (없는 경우)
3. 다음 형식으로 붙여넣기:

```env
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# JWT 설정
JWT_SECRET=your_jwt_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
```

## 📸 시각적 가이드

```
Supabase 대시보드
├── 왼쪽 사이드바
│   ├── Home
│   ├── Table Editor
│   ├── SQL Editor
│   ├── Authentication
│   ├── Storage
│   └── Settings ⚙️  ← 여기 클릭!
│       ├── General
│       ├── API        ← 여기 클릭!
│       ├── Database
│       └── ...
│
Settings → API 페이지:
│
├── Project URL
│   └── https://xxxxxxxxxxxxx.supabase.co  [복사]
│
└── Project API keys
    ├── anon public
    │   └── eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  [복사]
    │
    └── service_role
        └── eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  [복사]
```

## ⚠️ 중요 주의사항

### Service Role Key 보안
- **절대** 클라이언트 사이드 코드에 포함하지 마세요
- **절대** GitHub 등 공개 저장소에 커밋하지 마세요
- `.env.local`은 `.gitignore`에 포함되어 있어야 합니다

### anon/public Key
- 클라이언트 사이드에서 사용 가능
- RLS (Row Level Security) 정책이 적용됨
- 공개되어도 상대적으로 안전 (RLS로 보호)

## 🔍 키가 보이지 않는 경우

1. **프로젝트가 생성 중인 경우**: 프로젝트가 완전히 생성될 때까지 기다리세요
2. **권한이 없는 경우**: 프로젝트 소유자에게 권한을 요청하세요
3. **다른 프로젝트를 보고 있는 경우**: 올바른 프로젝트를 선택했는지 확인하세요

## ✅ 확인 방법

환경 변수를 설정한 후:

1. 개발 서버 재시작:
   ```bash
   npm run dev
   ```

2. 콘솔에서 확인:
   - Supabase 연결 성공 시 로그 확인
   - 에러가 없으면 정상 작동

3. 브라우저 개발자 도구:
   - Network 탭에서 Supabase API 호출 확인

## 📚 추가 리소스

- [Supabase 공식 문서 - API Keys](https://supabase.com/docs/guides/api/api-keys)
- [Supabase 공식 문서 - Getting Started](https://supabase.com/docs/guides/getting-started)

