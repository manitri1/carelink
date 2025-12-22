# .env.local SmartThings 환경 변수 설정 가이드

**작성일:** 2025년 1월  
**목적:** `.env.local` 파일의 SmartThings 관련 환경 변수 설정을 위한 단계별 가이드

---

## 📋 목차

1. [개요](#1-개요)
2. [Samsung Developers 계정 생성](#2-samsung-developers-계정-생성)
3. [SmartThings 앱 등록](#3-smartthings-앱-등록)
4. [OAuth 클라이언트 생성](#4-oauth-클라이언트-생성)
5. [환경 변수 설정](#5-환경-변수-설정)
6. [설정 검증](#6-설정-검증)
7. [문제 해결](#7-문제-해결)
8. [추가 참고사항](#8-추가-참고사항)
9. [체크리스트](#9-체크리스트)
10. [로컬 개발 환경 설정](#10-로컬-개발-환경-설정)
11. [관련 문서](#11-관련-문서)

---

## 1. 개요

이 가이드는 CareLink 프로젝트에서 SmartThings Find API를 사용하기 위해 필요한 환경 변수를 설정하는 방법을 설명합니다.

### 필요한 환경 변수

```env
# SmartThings API 설정 (10-16번째 줄)
SMARTTHINGS_CLIENT_ID=your_client_id_here
SMARTTHINGS_CLIENT_SECRET=your_client_secret_here
SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 사전 요구사항

- Samsung Developers 계정
- SmartThings 앱 등록 완료
- OAuth 클라이언트 ID 및 Secret 발급 완료

---

## 2. Samsung Developers 계정 생성

### 2.1 계정 생성

1. [Samsung Developers](https://developer.samsung.com/) 웹사이트 접속
2. 우측 상단 **"Sign In"** 또는 **"Sign Up"** 클릭
3. Samsung 계정으로 로그인 또는 새 계정 생성
   - 기존 Samsung 계정이 있으면 로그인
   - 없으면 새 계정 생성 (이메일 인증 필요)

### 2.2 SmartThings Developer Workspace 접속

SmartThings 개발자 콘솔에 접속하는 방법은 두 가지가 있습니다:

**방법 1: Developer Workspace 직접 접속 (권장)**

1. [https://developer.smartthings.com/workspace/](https://developer.smartthings.com/workspace/) 직접 접속
2. **"Sign In With Samsung Account"** 버튼 클릭
3. Samsung 계정으로 로그인
4. 로그인 후 Workspace 메인 페이지에서 프로젝트 생성 및 관리

**방법 2: Samsung Developers 메인 페이지에서 접속**

1. [https://developer.samsung.com/](https://developer.samsung.com/) 접속
2. 로그인 후 상단 메뉴에서 **"Develop"** 클릭
3. 드롭다운 메뉴에서 **"Platform"** 섹션 찾기
4. **"SmartThings"** 링크 클릭
   - 또는 직접 URL: `https://developer.samsung.com/smartthings`
5. SmartThings 사이트에서 **"Workspace"** 또는 **"Developer Workspace"** 메뉴 클릭

**Workspace 접속 후:**

1. **프로젝트 생성:**
   - **"Get Started Today"** 또는 **"New Project"** 버튼 클릭
   - 프로젝트 이름 입력 및 타입 선택

2. **Connector 설정:**
   - 프로젝트 내에서 **"Connector"** 섹션으로 이동
   - Connector를 생성하여 OAuth 클라이언트 정보 획득

**레거시 방법: Tools 메뉴 사용**

기존 방식으로 접속하려면:
1. [https://developer.smartthings.com/](https://developer.smartthings.com/) 접속
2. 로그인 후 상단 메뉴에서 **"Tools"** 버튼 클릭
3. 드롭다운 메뉴에서 다음 도구 중 선택:
   - **"Schema Cloud Connector"** - OAuth 클라이언트 생성 및 관리 (레거시)
   - **"Certification Console"** - 제품 인증 관리
   - **"Device Profile Builder"** - 기기 프로필 생성

**처음 접속하는 경우:**
- SmartThings 개발자 콘솔에 처음 접속하면 개발자 약관 동의가 필요할 수 있습니다
- 약관에 동의하고 필요한 정보를 입력하면 콘솔에 접근할 수 있습니다

**접속이 안 되는 경우:**
- 브라우저 캐시 및 쿠키 삭제 후 재시도
- 다른 브라우저(Chrome, Edge, Firefox)로 시도
- 시크릿/프라이빗 모드로 접속 시도
- VPN 사용 중이라면 비활성화 후 재시도
- Samsung 계정이 정상적으로 로그인되어 있는지 확인

---

## 3. SmartThings 앱 등록

### 3.1 Workspace를 통한 앱 등록 (권장 방법)

SmartThings의 새로운 **Developer Workspace**를 통해 앱을 등록하고 OAuth 클라이언트를 생성합니다.

1. **SmartThings Developer Workspace 접속**
   - [https://developer.smartthings.com/workspace/](https://developer.smartthings.com/workspace/) 접속
   - **"Sign In With Samsung Account"** 버튼 클릭하여 Samsung 계정으로 로그인

2. **새 프로젝트 생성**
   - Workspace 메인 페이지에서 **"Get Started Today"** 또는 **"New Project"** 버튼 클릭
   - 프로젝트 이름 입력 (예: `CareLink` 또는 `CPT-AUTOMATION`)
   - 프로젝트 타입 선택:
     - **"Devices"** - 기기 통합용
     - **"Automations"** - 자동화용
   - **"Create"** 또는 **"Save"** 버튼 클릭

3. **Connector 설정**
   - 생성된 프로젝트 페이지로 이동
   - 프로젝트 내에서 **"Connector"** 또는 **"Add Connector"** 섹션 찾기
   - Connector 설정 페이지로 이동
     - URL 형식: `https://developer.smartthings.com/workspace/projects/{PROJECT_NAME}/{PROJECT_ID}/connector`

4. **Connector 정보 입력**

   Connector 설정 페이지에서 다음 정보를 입력합니다:

   **기본 정보:**
   - **Connector Name** (또는 **Display Name**, **App Name**): `CareLink` (또는 원하는 이름)
   - **Description**: 선택 사항, 프로젝트 설명 입력
   - **App Type** (앱 유형): 
     - **"Web Application"** 또는 **"Cloud Connected Device"** 선택
     - 스마트 태그 2 위치 추적의 경우 **"Cloud Connected Device"** 권장

   **웹훅 설정 (Webhook Configuration):**
   - **Target URL** (또는 **Webhook URL**, **Endpoint URL**): 
     - ⚠️ **중요:** SmartThings는 **HTTPS URL만 허용**합니다. HTTP는 사용할 수 없습니다.
     - **개발 환경 옵션:**
       1. **로컬 터널링 서비스 사용 (권장):**
          - [ngrok](https://ngrok.com/) 또는 [localtunnel](https://localtunnel.github.io/www/) 사용
          - 예: `https://abc123.ngrok.io/api/webhooks/smartthings`
          - 자세한 설정 방법은 아래 [로컬 개발 환경 설정](#로컬-개발-환경-설정) 섹션 참조
       2. **프로덕션 URL 사용:**
          - 테스트용 프로덕션 URL 사용
          - 예: `https://your-domain.com/api/webhooks/smartthings`
     - **프로덕션 환경:**
       - `https://your-domain.com/api/webhooks/smartthings`
       - ⚠️ **중요:** 유효한 SSL 인증서가 필요합니다
     - ⚠️ **참고:** 이 URL은 SmartThings에서 이벤트를 전송받을 웹훅 URL입니다. OAuth 콜백 URL과는 다릅니다.

   **OAuth 설정:**
   - **Redirect URI** (또는 **Callback URL**, **OAuth Redirect URI**):
     - ⚠️ **중요:** SmartThings는 **HTTPS URL만 허용**합니다. HTTP는 사용할 수 없습니다.
     - **개발 환경 옵션:**
       1. **로컬 터널링 서비스 사용 (권장):**
          - ngrok 또는 localtunnel 사용
          - 예: `https://abc123.ngrok.io/api/smartthings/callback`
          - 자세한 설정 방법은 아래 [로컬 개발 환경 설정](#로컬-개발-환경-설정) 섹션 참조
       2. **프로덕션 URL 사용:**
          - 테스트용 프로덕션 URL 사용
          - 예: `https://your-domain.com/api/smartthings/callback`
     - **프로덕션 환경:**
       - `https://your-domain.com/api/smartthings/callback`
     - ⚠️ **중요:** 이 URI는 `.env.local`의 `SMARTTHINGS_REDIRECT_URI`와 정확히 일치해야 합니다
     - 여러 Redirect URI를 추가할 수 있는 경우, 개발/프로덕션 모두 추가 가능

   **OAuth Scope (권한 범위):**
   - 다음 권한을 선택하거나 입력 (스마트 태그 2 위치 추적용):
     - `r:devices:*` - 모든 기기 읽기 (필수)
     - `r:locations:*` - 모든 위치 읽기 (필수, 스마트 태그 위치 추적에 필요)
     - `r:scenes:*` - 모든 씬 읽기 (선택 사항)
     - `x:devices:*` - 모든 기기 제어 (선택 사항)
   - ⚠️ **참고:** 스마트 태그 2의 위치 정보를 읽으려면 `r:locations:*` 권한이 반드시 필요합니다

   **기기 타입 설정 (Device Type):**
   - 스마트 태그 2를 등록하는 경우:
     - **Device Type** 또는 **Device Profile**에서 **"SmartTag"** 또는 **"Location Tracker"** 선택
     - 또는 **"Custom Device"** 선택 후 기기 프로필 설정

5. **Connector 저장**
   - 모든 정보 입력 후 **"Save"**, **"Create"**, **"Register"**, 또는 **"Submit"** 버튼 클릭
   - Connector가 생성되면 OAuth 클라이언트 정보가 자동으로 생성됩니다
   - 생성 완료 후 Client ID와 Client Secret이 표시됩니다

### 3.2 OAuth 클라이언트 정보 확인

Connector 생성이 완료되면, OAuth 클라이언트 정보를 확인할 수 있습니다.

**방법 1: Connector 설정 페이지에서 확인**

1. 프로젝트의 Connector 설정 페이지로 이동
   - URL: `https://developer.smartthings.com/workspace/projects/{PROJECT_NAME}/{PROJECT_ID}/connector`
2. **"Credentials"**, **"OAuth Credentials"**, 또는 **"API Keys"** 섹션 찾기
3. 다음 정보를 확인:
   - **Client ID** (또는 **OAuth Client ID**, **App ID**)
   - **Client Secret** (또는 **OAuth Client Secret**, **App Secret**)
   - ⚠️ **중요:** Client Secret은 한 번만 표시되거나 "Show Secret" 버튼을 클릭해야 표시됩니다
   - 반드시 복사하여 안전하게 보관하세요

**방법 2: 프로젝트 대시보드에서 확인**

1. 프로젝트 대시보드로 이동
2. **"Settings"**, **"Configuration"**, 또는 **"API Credentials"** 메뉴 클릭
3. OAuth 클라이언트 정보 확인

**방법 3: Connector 생성 완료 후 즉시 확인**

Connector 생성이 완료되면 화면에 Client ID와 Client Secret이 표시될 수 있습니다.
이 정보를 즉시 복사하여 안전한 곳에 보관하세요.

### 3.3 대안: Schema Cloud Connector 사용 (레거시 방법)

Workspace를 사용할 수 없는 경우, 기존의 Schema Cloud Connector를 사용할 수 있습니다.

1. **SmartThings Developer Console 접속**
   - [https://developer.smartthings.com/](https://developer.smartthings.com/) 접속
   - 로그인 후 상단 메뉴에서 **"Tools"** → **"Schema Cloud Connector"** 선택
   - 또는 직접 URL: `https://developer.smartthings.com/schema-app-builder`

2. **새 Schema App 생성**
   - **"Create New App"** 또는 **"Register Schema App"** 버튼 클릭
   - Schema App 정보 입력 및 등록
   - 등록 완료 후 OAuth 클라이언트 정보 확인

**⚠️ 참고:**
- Workspace 방식이 최신 방법이며 권장됩니다
- Schema Cloud Connector는 레거시 방법이지만 여전히 사용 가능합니다
- 두 방법 모두 동일한 OAuth 클라이언트 정보를 제공합니다

---

## 4. OAuth 클라이언트 정보 확인 및 저장

### 4.1 Workspace Connector를 통한 OAuth 클라이언트 (권장)

Workspace에서 Connector를 생성하면 SmartThings에서 OAuth 클라이언트가 자동으로 생성됩니다.

1. **Connector 생성 완료 후:**
   - Connector 설정 페이지에서 **"Credentials"**, **"OAuth Credentials"**, 또는 **"API Keys"** 섹션으로 이동
   - 또는 프로젝트 대시보드에서 **"Settings"** → **"API Credentials"** 메뉴 클릭

2. **Client ID와 Client Secret 복사:**
   - **Client ID**: 예) `abc123def456-ghi789jkl012-mno345pqr678`
   - **Client Secret**: 예) `xyz789uvw012-abc345def678-ghi901jkl234`
   - ⚠️ **중요:** Client Secret은 한 번만 표시되거나 "Show Secret" 버튼을 클릭해야 표시됩니다
   - 즉시 복사하여 안전한 곳에 보관하세요

3. **Connector 설정 확인:**
   - **Redirect URI**가 `.env.local`의 `SMARTTHINGS_REDIRECT_URI`와 일치하는지 확인
   - **OAuth Scope**가 필요한 권한을 포함하는지 확인

### 4.2 대안: Schema Cloud Connector 사용 (레거시)

Workspace를 사용할 수 없는 경우, 기존의 Schema Cloud Connector를 사용할 수 있습니다.

1. **SmartThings Developer Console 접속**
   - [https://developer.smartthings.com/](https://developer.smartthings.com/) 접속
   - 로그인 후 **"Tools"** → **"Schema Cloud Connector"** 선택

2. **Schema App 생성 및 등록:**
   - **"Create New App"** 또는 **"Register Schema App"** 버튼 클릭
   - Schema App 정보 입력 및 등록
   - 등록 완료 후 OAuth 클라이언트 정보 확인

### 4.3 클라이언트 정보 발급

1. **Connector 또는 Schema App 생성 완료 후:**
   - 생성 완료 화면에서 **Client ID**와 **Client Secret** 확인
   - 또는 설정 페이지에서 **"Credentials"** 섹션으로 이동하여 확인

2. 생성된 클라이언트 정보 확인:
   - **Client ID** (예: `abc123def456...`)
     - 즉시 복사 가능하며, 나중에 다시 확인 가능
   - **Client Secret** (예: `xyz789uvw012...`)
     - ⚠️ **중요:** Client Secret은 한 번만 표시되므로 반드시 복사하여 안전하게 보관하세요
     - 일부 콘솔에서는 "Show Secret" 버튼을 클릭해야 표시됩니다

3. 정보 저장:
   - Client ID와 Secret을 안전한 곳에 복사해 두세요
   - 다음 단계에서 `.env.local` 파일에 입력할 예정입니다

### 4.4 Client Secret 복구

만약 Client Secret을 잃어버렸다면:

**Workspace 방식:**
1. 프로젝트의 Connector 설정 페이지로 이동
2. **"Credentials"** 또는 **"API Keys"** 섹션에서
3. **"Regenerate Secret"**, **"Reset Secret"**, 또는 **"Rotate Secret"** 버튼 클릭
4. 확인 다이얼로그에서 확인
5. 새로운 Secret 생성 (기존 Secret은 즉시 무효화됨)

**Schema Cloud Connector 방식:**
1. Schema App 대시보드에서 해당 앱 선택
2. **"Credentials"** 섹션에서 Secret 재생성 옵션 찾기
3. Secret 재생성

⚠️ **주의:** Secret을 재생성하면 기존에 사용 중인 토큰이 무효화될 수 있습니다

---

## 5. 환경 변수 설정

### 5.1 .env.local 파일 생성

1. 프로젝트 루트 디렉토리(`carelink/`)로 이동
2. `.env.local` 파일이 없으면 생성
   - Windows: 메모장으로 새 파일 생성 후 `.env.local`로 저장
   - Mac/Linux: `touch .env.local` 명령어 사용

### 5.2 기존 환경 변수 확인

`.env.local` 파일에 다음 환경 변수가 이미 있는지 확인:

```env
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# JWT 설정
JWT_SECRET=...
JWT_REFRESH_SECRET=...
```

### 5.3 SmartThings 환경 변수 추가

`.env.local` 파일의 끝에 다음 내용을 추가합니다 (10-16번째 줄 위치):

```env
# SmartThings API 설정
# Samsung Developers에서 발급받은 Client ID와 Secret을 입력하세요
# https://developer.samsung.com/ 에서 SmartThings 앱을 등록하고 OAuth 클라이언트를 생성하세요
SMARTTHINGS_CLIENT_ID=your_client_id_here
SMARTTHINGS_CLIENT_SECRET=your_client_secret_here
SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5.4 실제 값으로 교체

1. **SMARTTHINGS_CLIENT_ID** 교체:
   ```env
   SMARTTHINGS_CLIENT_ID=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
   ```
   - Samsung Developers에서 발급받은 실제 Client ID로 교체
   - `your_client_id_here` 부분을 삭제하고 실제 값 입력

2. **SMARTTHINGS_CLIENT_SECRET** 교체:
   ```env
   SMARTTHINGS_CLIENT_SECRET=xyz789uvw012abc345def678ghi901jkl234mno567pqr890stu
   ```
   - Samsung Developers에서 발급받은 실제 Client Secret으로 교체
   - `your_client_secret_here` 부분을 삭제하고 실제 값 입력

3. **SMARTTHINGS_REDIRECT_URI** 확인:
   ```env
   SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback
   ```
   - 개발 환경: 위 값 그대로 사용
   - 프로덕션: `https://your-domain.com/api/smartthings/callback`로 변경
   - ⚠️ Samsung Developers에 등록한 Redirect URI와 정확히 일치해야 합니다

4. **NEXT_PUBLIC_APP_URL** 확인:
   ```env
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
   - 개발 환경: 위 값 그대로 사용
   - 프로덕션: `https://your-domain.com`으로 변경

### 5.5 최종 .env.local 파일 예시

```env
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=https://cqdqgsacnwesqghgnigk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# JWT 설정
JWT_SECRET=d27249313d4908effe88bda98e631e7cffcb83666f5f0c8891e970def20847ba...
JWT_REFRESH_SECRET=bed7ec595018e71e94f4702f7868903baf3bea1a41a1c5163c88b14f35b...

# SmartThings API 설정
SMARTTHINGS_CLIENT_ID=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
SMARTTHINGS_CLIENT_SECRET=xyz789uvw012abc345def678ghi901jkl234mno567pqr890stu
SMARTTHINGS_REDIRECT_URI=http://localhost:3000/api/smartthings/callback

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5.6 파일 저장 및 보안

1. 파일 저장 (UTF-8 인코딩)
2. `.env.local` 파일은 `.gitignore`에 포함되어 있어 Git에 커밋되지 않습니다
3. ⚠️ **절대 공개 저장소에 업로드하지 마세요**
4. 팀원과 공유할 때는 안전한 방법(비밀 관리 도구 등)을 사용하세요

---

## 6. 설정 검증

### 6.1 개발 서버 재시작

환경 변수를 변경한 후 반드시 개발 서버를 재시작해야 합니다:

```bash
# 현재 실행 중인 서버 중지 (Ctrl+C)
# 서버 재시작
npm run dev
```

### 6.2 환경 변수 로드 확인

서버 시작 시 다음 로그가 표시되면 정상입니다:

```
✅ [JWT] JWT_SECRET이 환경 변수에서 로드되었습니다.
```

### 6.3 SmartThings 연결 테스트

1. 브라우저에서 `http://localhost:3000/settings` 접속
2. 로그인 후 **"기기"** 탭 선택
3. **"SmartThings 연동"** 카드에서 **"SmartThings 연결"** 버튼 클릭
4. 정상 작동 시:
   - SmartThings 로그인 페이지로 리다이렉트됨
   - 로그인 후 권한 승인 페이지 표시
   - 승인 후 자동으로 설정 페이지로 돌아옴

### 6.4 에러 확인

만약 500 에러가 발생한다면:

1. **브라우저 개발자 도구** (F12) → **Console** 탭 확인
2. **서버 터미널**에서 에러 메시지 확인
3. 일반적인 에러:
   - `SmartThings API credentials are not configured`
     - → 환경 변수가 제대로 설정되지 않음
     - → `.env.local` 파일 확인 및 서버 재시작
   - `Invalid redirect_uri`
     - → Redirect URI가 Samsung Developers 설정과 일치하지 않음
     - → 양쪽 설정 확인

---

## 7. 문제 해결

### 7.1 환경 변수가 로드되지 않음

**증상:**
- 서버 시작 시 환경 변수 관련 경고 메시지
- API 호출 시 "not configured" 에러

**해결 방법:**

1. `.env.local` 파일 위치 확인
   - 파일이 `carelink/` 디렉토리 루트에 있어야 함
   - `carelink/.env.local` (올바름)
   - `carelink/src/.env.local` (잘못됨)

2. 파일 이름 확인
   - `.env.local` (올바름)
   - `.env.local.txt` (잘못됨 - 확장자 제거)
   - `env.local` (잘못됨 - 앞의 점 필요)

3. 서버 재시작
   ```bash
   # 서버 완전히 중지 후 재시작
   npm run dev
   ```

4. 환경 변수 형식 확인
   ```env
   # 올바른 형식
   SMARTTHINGS_CLIENT_ID=abc123def456
   
   # 잘못된 형식
   SMARTTHINGS_CLIENT_ID = abc123def456  # 공백 있음
   SMARTTHINGS_CLIENT_ID="abc123def456"  # 따옴표 불필요
   SMARTTHINGS_CLIENT_ID=abc 123 def     # 공백 포함
   ```

### 7.2 "Please enter a valid HTTPS URL" 오류

**증상:**
- Target URL 또는 Redirect URI 입력 시 "Please enter a valid HTTPS URL" 오류 발생
- HTTP URL을 입력할 수 없음

**원인:**
- SmartThings는 보안상의 이유로 **HTTPS URL만 허용**합니다
- 로컬 개발 환경의 `http://localhost:3000`은 사용할 수 없습니다

**해결 방법:**

**방법 1: ngrok 사용 (권장)**

1. **ngrok 설치:**
   ```bash
   # Windows (Chocolatey)
   choco install ngrok
   
   # 또는 ngrok 웹사이트에서 다운로드
   # https://ngrok.com/download
   ```

2. **ngrok 실행:**
   ```bash
   # 터미널에서 실행 (개발 서버와 별도 터미널)
   ngrok http 3000
   ```

3. **HTTPS URL 확인:**
   - ngrok이 생성한 HTTPS URL 확인 (예: `https://abc123.ngrok.io`)
   - 이 URL을 SmartThings Connector 설정에 사용:
     - **Target URL**: `https://abc123.ngrok.io/api/webhooks/smartthings`
     - **Redirect URI**: `https://abc123.ngrok.io/api/smartthings/callback`

4. **환경 변수 업데이트:**
   ```env
   # .env.local 파일 수정
   SMARTTHINGS_REDIRECT_URI=https://abc123.ngrok.io/api/smartthings/callback
   NEXT_PUBLIC_APP_URL=https://abc123.ngrok.io
   ```

5. **⚠️ 주의사항:**
   - ngrok 무료 버전은 재시작 시마다 URL이 변경됩니다
   - URL이 변경되면 SmartThings Connector 설정도 업데이트해야 합니다
   - ngrok Pro를 사용하면 고정 URL을 사용할 수 있습니다

**방법 2: localtunnel 사용**

1. **localtunnel 설치:**
   ```bash
   npm install -g localtunnel
   ```

2. **localtunnel 실행:**
   ```bash
   lt --port 3000
   ```

3. **생성된 HTTPS URL 사용:**
   - localtunnel이 생성한 URL을 SmartThings 설정에 사용
   - 환경 변수도 해당 URL로 업데이트

**방법 3: 프로덕션 URL 사용**

개발 중에도 프로덕션 URL을 사용할 수 있습니다:
- 프로덕션 서버가 이미 배포되어 있는 경우
- 테스트용 프로덕션 환경 사용

### 7.3 OAuth 인증 실패

**증상:**
- "Invalid redirect_uri" 에러
- OAuth 페이지에서 에러 메시지 표시

**해결 방법:**

1. Redirect URI 일치 확인
   - `.env.local`의 `SMARTTHINGS_REDIRECT_URI`
   - SmartThings Workspace Connector 설정의 Redirect URI
   - 두 값이 정확히 일치해야 함 (대소문자, 슬래시, 프로토콜 포함)

2. 프로토콜 확인
   - ⚠️ **중요:** SmartThings는 HTTPS만 허용합니다
   - 개발 환경: ngrok 등을 사용한 HTTPS URL
   - 프로덕션: `https://your-domain.com/...`

3. 포트 번호 확인
   - 개발 서버가 3000번 포트에서 실행 중인지 확인
   - 다른 포트 사용 시 URI도 변경 필요

4. ngrok URL 변경 시
   - ngrok 재시작 시 URL이 변경되면 Connector 설정도 업데이트 필요
   - 환경 변수도 함께 업데이트

### 7.3 Client Secret 관련 문제

**증상:**
- "Invalid client credentials" 에러
- "authentication_failed" 에러

**해결 방법:**

1. Client ID/Secret 복사 확인
   - 공백이나 줄바꿈이 포함되지 않았는지 확인
   - 전체 문자열이 복사되었는지 확인

2. Secret 재생성
   - Samsung Developers에서 Secret 재생성
   - `.env.local`에 새 Secret 업데이트
   - 서버 재시작

### 7.4 프로덕션 환경 설정

**프로덕션 환경 변수:**

```env
# 프로덕션 .env.local 또는 배포 플랫폼 환경 변수 설정
SMARTTHINGS_CLIENT_ID=your_production_client_id
SMARTTHINGS_CLIENT_SECRET=your_production_client_secret
SMARTTHINGS_REDIRECT_URI=https://your-domain.com/api/smartthings/callback
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

**Vercel 배포 시:**

1. Vercel Dashboard → 프로젝트 선택
2. **Settings** → **Environment Variables**
3. 각 환경 변수 추가:
   - `SMARTTHINGS_CLIENT_ID`
   - `SMARTTHINGS_CLIENT_SECRET`
   - `SMARTTHINGS_REDIRECT_URI`
   - `NEXT_PUBLIC_APP_URL`
4. **Production**, **Preview**, **Development** 환경별로 설정

---

## 8. 추가 참고사항

### 8.1 환경 변수 우선순위

Next.js에서 환경 변수는 다음 순서로 로드됩니다:

1. `.env.local` (최우선, Git에 커밋되지 않음)
2. `.env.development` 또는 `.env.production`
3. `.env`

### 8.2 보안 모범 사례

1. **절대 공개하지 마세요**
   - `.env.local` 파일을 Git에 커밋하지 마세요
   - 공개 저장소에 업로드하지 마세요
   - 스크린샷에 노출하지 마세요

2. **팀원과 공유**
   - 비밀 관리 도구 사용 (1Password, LastPass 등)
   - 안전한 메시징 앱 사용 (암호화된 채널)
   - 직접 이메일이나 일반 채팅으로 보내지 마세요

3. **정기적 갱신**
   - Secret이 유출되었다고 생각되면 즉시 재생성
   - 정기적으로 Secret 갱신 고려

### 8.3 개발/프로덕션 분리

- **개발 환경:** `.env.local` 사용
- **프로덕션 환경:** 배포 플랫폼의 환경 변수 설정 사용
  - Vercel: Dashboard → Environment Variables
  - 다른 플랫폼: 해당 플랫폼의 환경 변수 설정 사용

---

## 9. 체크리스트

설정 완료 후 다음 항목을 확인하세요:

- [ ] Samsung Developers 계정 생성 완료
- [ ] SmartThings Developer Workspace 접속 완료
- [ ] Workspace에서 프로젝트 생성 완료
- [ ] 프로젝트에 Connector 생성 완료
- [ ] Connector 설정에서 Redirect URI 설정 완료
- [ ] OAuth Client ID 및 Secret 발급 완료
- [ ] `.env.local` 파일에 환경 변수 추가 완료
- [ ] 실제 값으로 환경 변수 교체 완료
- [ ] Redirect URI가 Workspace Connector 설정과 일치
- [ ] 개발 서버 재시작 완료
- [ ] SmartThings 연결 테스트 성공
- [ ] 프로덕션 환경 변수 설정 (배포 시)

---

## 10. 로컬 개발 환경 설정

### 10.1 ngrok을 사용한 HTTPS 터널링

SmartThings는 HTTPS URL만 허용하므로, 로컬 개발 환경에서는 ngrok 같은 터널링 서비스를 사용해야 합니다.

**1단계: ngrok 설치**

- **Windows:**
  ```bash
  # Chocolatey 사용
  choco install ngrok
  
  # 또는 수동 설치
  # https://ngrok.com/download 에서 다운로드
  ```

- **Mac:**
  ```bash
  brew install ngrok/ngrok/ngrok
  ```

- **Linux:**
  ```bash
  # 공식 설치 스크립트
  curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | \
    sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && \
    echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | \
    sudo tee /etc/apt/sources.list.d/ngrok.list && \
    sudo apt update && sudo apt install ngrok
  ```

**2단계: ngrok 계정 생성 및 인증**

1. [https://ngrok.com/](https://ngrok.com/) 접속하여 무료 계정 생성
2. 대시보드에서 인증 토큰(Auth Token) 복사
3. ngrok 인증:
   ```bash
   ngrok config add-authtoken YOUR_AUTH_TOKEN
   ```

**3단계: ngrok 실행**

```bash
# 개발 서버와 별도 터미널에서 실행
ngrok http 3000
```

**4단계: HTTPS URL 확인**

ngrok 실행 후 다음과 같은 정보가 표시됩니다:

```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

이 `https://abc123.ngrok.io` URL을 사용합니다.

**5단계: SmartThings Connector 설정**

1. **Target URL**: `https://abc123.ngrok.io/api/webhooks/smartthings`
2. **Redirect URI**: `https://abc123.ngrok.io/api/smartthings/callback`

**6단계: 환경 변수 업데이트**

`.env.local` 파일 수정:

```env
# ngrok URL 사용
SMARTTHINGS_REDIRECT_URI=https://abc123.ngrok.io/api/smartthings/callback
NEXT_PUBLIC_APP_URL=https://abc123.ngrok.io
```

**7단계: 개발 서버 재시작**

```bash
npm run dev
```

**⚠️ 주의사항:**

- ngrok 무료 버전은 재시작 시마다 URL이 변경됩니다
- URL이 변경되면:
  1. SmartThings Connector 설정 업데이트
  2. `.env.local` 파일 업데이트
  3. 개발 서버 재시작
- ngrok Pro를 사용하면 고정 URL을 사용할 수 있습니다

### 10.2 localtunnel 사용 (대안)

ngrok 대신 localtunnel을 사용할 수도 있습니다:

```bash
# 설치
npm install -g localtunnel

# 실행
lt --port 3000

# 고정 서브도메인 사용 (선택 사항, Pro 계정 필요)
lt --port 3000 --subdomain your-subdomain
```

### 10.3 프로덕션 URL 사용

개발 중에도 프로덕션 URL을 사용할 수 있습니다:
- 이미 배포된 프로덕션 서버가 있는 경우
- 테스트용 프로덕션 환경 사용

---

## 11. 관련 문서

- [Schema App 등록 가이드](./SCHEMA_APP_REGISTRATION_GUIDE.md) - Schema App Details 폼 작성 가이드 (새로 추가)
- [SmartThings 통합 가이드](./SMARTTHINGS_INTEGRATION_GUIDE.md) - 전체 통합 가이드
- [Samsung Developers 공식 문서](https://developer.samsung.com/smartthings)
- [SmartThings OAuth 가이드](https://developer.samsung.com/smartthings/docs/guides/oauth)
- [SmartThings Developer Workspace](https://developer.smartthings.com/workspace/)
- [ngrok 공식 문서](https://ngrok.com/docs)
- [localtunnel GitHub](https://github.com/localtunnel/localtunnel)

---

**문서 버전:** 2.0  
**최종 수정일:** 2025년 1월

