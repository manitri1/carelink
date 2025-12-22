# SmartThings Schema App 등록 가이드 - CareLink

**작성일:** 2025년 1월  
**목적:** SmartThings Schema App 등록 시 각 입력 항목 설명 및 CareLink 프로젝트용 예시 값

---

## 📋 Schema App 등록 접속 방법

### Schema Cloud Connector 접속 (레거시 방법)

이 가이드는 **Schema Cloud Connector**를 사용한 등록 방법입니다.

**정확한 메뉴 경로:**
1. SmartThings Developer Console 접속: https://developer.smartthings.com/
2. 로그인 후 상단 메뉴에서 **"Tools"** 버튼 클릭
3. 드롭다운 메뉴에서 **"Schema Cloud Connector"** 선택
   - 또는 직접 URL: https://developer.smartthings.com/schema-app-builder
4. **"Create New App"** 또는 **"Register Schema App"** 버튼 클릭
5. 3단계 등록 프로세스 시작:
   - **1단계: Schema App Type** - 호스팅 방식 선택 (AWS Lambda 또는 Webhook Endpoint)
   - **2단계: Schema App Details** - 이 가이드에서 설명하는 폼 작성
   - **3단계: Registration Summary** - 등록 정보 확인

---

## 📋 Schema App Details 폼 작성 가이드

### 1. Onboarding Info (온보딩 정보)

#### Schema App Display Name *
- **설명:** SmartThings 앱의 Developer Mode에서 "My Testing Devices" 섹션에 표시될 이름입니다.
- **입력 예시:**
  ```
  CareLink
  ```
- **참고사항:**
  - 사용자가 SmartThings 앱에서 이 통합을 식별하는 이름입니다
  - 간결하고 명확한 이름을 사용하세요
  - 특수문자 사용 가능 (일반적으로 영문, 숫자, 공백, 하이픈 사용)

---

### 2. Target URL (타겟 URL)

#### URL *
- **설명:** SmartThings가 HTTP POST 요청으로 JSON 페이로드를 전송할 보안 URL입니다.
- **Helper Text:** "The URL your application will receive events at."
- **⚠️ 중요 사항:**
  - **HTTPS URL만 허용됩니다** (HTTP는 사용 불가)
  - 로컬 개발 환경에서는 ngrok 또는 localtunnel 같은 터널링 서비스 사용 필요
  - 유효한 SSL 인증서가 필요합니다

- **입력 예시 (개발 환경 - ngrok 사용):**
  ```
  https://abc123.ngrok.io/api/webhooks/smartthings
  ```
  - ngrok 실행 후 생성된 HTTPS URL 사용
  - `/api/webhooks/smartthings` 엔드포인트는 CareLink 프로젝트에서 구현해야 함

- **입력 예시 (프로덕션 환경):**
  ```
  https://carelink.yourdomain.com/api/webhooks/smartthings
  ```

- **설정 방법:**
  1. ngrok 설치 및 실행 (로컬 개발 시):
     ```bash
     ngrok http 3000
     ```
  2. 생성된 HTTPS URL 확인 (예: `https://abc123.ngrok.io`)
  3. 위 URL에 `/api/webhooks/smartthings` 경로 추가
  4. SmartThings Connector 설정에 입력

- **⚠️ 주의사항:**
  - ngrok 무료 버전은 재시작 시마다 URL이 변경됩니다
  - URL 변경 시 Connector 설정도 업데이트 필요
  - 프로덕션 환경에서는 고정 도메인 사용 권장

---

### 3. Device Cloud Credentials (기기 클라우드 인증 정보)

이 섹션은 OAuth 2.0 인증을 위한 정보를 입력합니다. CareLink 프로젝트가 SmartThings와 통신하기 위한 OAuth 클라이언트 정보입니다.

**⚠️ 중요:** Schema App 등록 과정에서 이 섹션의 정보를 입력하는 방법은 두 가지입니다:

1. **처음 등록하는 경우 (새 Schema App 생성):**
   - 이 섹션의 일부 필드는 **등록 완료 후 자동으로 생성**됩니다
   - 등록 완료 후 표시되는 Credentials 정보를 복사하여 나중에 사용합니다
   - 또는 등록 과정에서 일부 정보를 직접 입력할 수도 있습니다

2. **이미 OAuth 클라이언트가 있는 경우:**
   - 기존에 생성한 OAuth 클라이언트 정보를 입력합니다
   - 아래 메뉴 경로에서 확인한 정보를 입력합니다

**Device Cloud Credentials 정보 확인 메뉴 경로 (이미 등록된 앱이 있는 경우):**

**방법 1: Schema App 등록 완료 후 즉시 확인 (가장 쉬운 방법)**
1. Schema App 등록 3단계 완료 후
2. **"Registration Summary"** 화면에서
3. **"OAuth Credentials"** 또는 **"Credentials"** 섹션에 표시됨
4. Client ID, Client Secret 등 모든 정보가 표시됩니다

**방법 2: Schema Cloud Connector 대시보드에서 확인 (레거시 방법)**
1. SmartThings Developer Console 접속: https://developer.smartthings.com/
2. 상단 메뉴에서 **"Tools"** 클릭
3. 드롭다운 메뉴에서 **"Schema Cloud Connector"** 선택
   - 또는 직접 URL: https://developer.smartthings.com/schema-app-builder
4. 등록한 Schema App 목록에서 **"CareLink"** (또는 등록한 앱 이름) 클릭
5. Schema App 상세 페이지에서:
   - **"Credentials"** 탭 또는 섹션 클릭
   - 또는 **"OAuth Credentials"** 섹션 확인
   - 또는 **"API Keys"** 섹션 확인
6. 다음 정보 확인:
   - **Client ID** (또는 **OAuth Client ID**, **App ID**)
   - **Client Secret** (또는 **OAuth Client Secret**, **App Secret**) - "Show Secret" 버튼 클릭 필요할 수 있음
   - **OAuth URL** (일반적으로 `https://account.smartthings.com/oauth/authorize`)
   - **Token Refresh URL** (일반적으로 `https://account.smartthings.com/oauth/token`)

**방법 3: Developer Workspace에서 확인 (최신 방법, 권장)**
1. SmartThings Developer Workspace 접속: https://developer.smartthings.com/workspace/
2. 프로젝트 목록에서 해당 프로젝트 클릭 (예: `CPT-AUTOMATION` 또는 `CareLink`)
3. 프로젝트 페이지에서:
   - 왼쪽 사이드바 또는 상단 탭에서 **"Connector"** 클릭
   - 또는 **"Settings"** → **"Connector"** 클릭
   - URL 형식: `https://developer.smartthings.com/workspace/projects/{PROJECT_NAME}/{PROJECT_ID}/connector`
4. Connector 설정 페이지에서:
   - **"Credentials"** 섹션 또는 탭 클릭
   - 또는 **"OAuth Credentials"** 섹션 확인
   - 또는 **"API Keys"** 섹션 확인
5. 다음 정보 확인:
   - **Client ID**
   - **Client Secret** - "Show Secret" 또는 "Reveal Secret" 버튼 클릭 필요할 수 있음
   - **OAuth URL** (일반적으로 `https://account.smartthings.com/oauth/authorize`)
   - **Token Refresh URL** (일반적으로 `https://account.smartthings.com/oauth/token`)

**⚠️ 참고:**
- **Schema App을 처음 등록하는 경우**: 
  - 등록 과정에서 일부 정보는 직접 입력하고, 일부는 등록 완료 후 자동 생성됩니다
  - 등록 완료 후 "Registration Summary" 화면에서 생성된 Credentials 정보를 확인하고 복사합니다
  - 이 정보는 나중에 `.env.local` 파일에 입력하거나, 다른 Schema App 등록 시 사용할 수 있습니다
- **이미 등록된 Schema App이 있는 경우**: 
  - 위의 방법 2 또는 3을 사용하여 Credentials 섹션에서 확인합니다
  - 확인한 정보를 새 Schema App 등록 폼에 입력합니다
- Client Secret은 보안상의 이유로 가려져 있을 수 있으며, "Show Secret" 버튼을 클릭해야 표시됩니다

**Schema App 등록 과정에서의 입력 방법:**

**⚠️ 중요:** Schema App 등록 폼에서 **Client ID**와 **Client Secret**은 필수 필드입니다. 처음 등록하는 경우, 먼저 OAuth 클라이언트를 생성해야 합니다.

**시나리오 A: 처음 등록하는 경우 - OAuth 클라이언트 먼저 생성 (필수)**

**1단계: Developer Workspace에서 Connector 생성하여 OAuth 클라이언트 발급받기**

1. **SmartThings Developer Workspace 접속**
   - https://developer.smartthings.com/workspace/ 접속
   - 로그인 후 프로젝트 선택 또는 새 프로젝트 생성

2. **Connector 생성**
   - 프로젝트 페이지에서 **"Connector"** 또는 **"Add Connector"** 클릭
   - Connector 설정 페이지로 이동
   - 기본 정보 입력:
     - **Connector Name**: `CareLink` (또는 원하는 이름)
     - **Target URL**: `https://abc123.ngrok.io/api/webhooks/smartthings` (ngrok URL 사용)
     - **Redirect URI**: `https://abc123.ngrok.io/api/smartthings/callback` (ngrok URL 사용)
   - **"Save"** 또는 **"Create"** 버튼 클릭

3. **OAuth 클라이언트 정보 확인**
   - Connector 생성 완료 후, **"Credentials"** 섹션으로 이동
   - 또는 Connector 설정 페이지에서 **"Credentials"** 탭 클릭
   - 다음 정보 확인 및 복사:
     - **Client ID** 복사
     - **Client Secret** 복사 (Show Secret 버튼 클릭 필요할 수 있음)
   - ⚠️ **중요:** 이 정보를 안전한 곳에 저장하세요

**2단계: Schema App 등록 폼에 정보 입력**

이제 Schema App 등록 폼의 Device Cloud Credentials 섹션에 다음 정보를 입력합니다:

1. **Client ID**: 위에서 복사한 Client ID 입력
2. **Client Secret**: 위에서 복사한 Client Secret 입력
3. **OAuth URL**: `https://account.smartthings.com/oauth/authorize` 입력
4. **OAuth Scope**: `r:devices:* r:locations:* r:scenes:*` 입력
5. **Token Refresh URL**: `https://account.smartthings.com/oauth/token` 입력
6. **Alert Notification Email**: 프로젝트 관리자 이메일 입력 (예: `carelink@yourdomain.com`)

**대안: Schema Cloud Connector에서 OAuth 클라이언트 생성**

Workspace를 사용할 수 없는 경우:

1. **SmartThings Developer Console 접속**
   - https://developer.smartthings.com/ 접속
   - 상단 메뉴에서 **"Tools"** → **"Schema Cloud Connector"** 선택

2. **기존 Schema App이 있다면:**
   - 등록된 Schema App 목록에서 앱 선택
   - **"Credentials"** 탭에서 Client ID와 Client Secret 확인

3. **기존 Schema App이 없다면:**
   - 먼저 간단한 Schema App을 등록하여 OAuth 클라이언트 생성
   - 또는 Workspace 방법 사용 권장

**시나리오 B: 이미 OAuth 클라이언트가 있는 경우**
1. 위의 "방법 2" 또는 "방법 3"을 사용하여 기존 Credentials 확인
2. 확인한 정보를 Schema App 등록 폼에 입력:
   - **Client ID**: e2098eec-059a-4893-b20f-4e29ec2173a1
   - **Client Secret**: 0e375328-381f-4b9d-a82a-afe3487e7f90
   - **OAuth URL**: `https://account.smartthings.com/oauth/authorize` 입력
   - **OAuth Scope**: `r:devices:* r:locations:* r:scenes:*` 입력
   - **Token Refresh URL**: `https://account.smartthings.com/oauth/token` 입력
   - **Alert Notification Email**: 프로젝트 관리자 이메일 입력

#### Client ID *
- **설명:** 기기 클라우드를 식별하는 고유한 공개 문자열입니다.
- **Helper Text:** "A unique public string used to identify the device cloud."
- **입력 예시:**
  ```
  abc123def456-ghi789jkl012-mno345pqr678
  ```
- **설정 방법:**
  
  **방법 1: Schema App 등록 완료 후 즉시 확인**
  1. Schema App 등록 완료 후 표시되는 완료 화면에서
  2. **"Client ID"** 또는 **"OAuth Client ID"** 필드에서 값 복사
  3. 즉시 `.env.local` 파일에 저장 (나중에 다시 확인 가능하지만, 편의를 위해 저장 권장)

  **방법 2: Schema App 대시보드에서 확인 (레거시 방법)**
  1. SmartThings Developer Console 접속: https://developer.smartthings.com/
  2. 상단 메뉴에서 **"Tools"** 클릭
  3. 드롭다운 메뉴에서 **"Schema Cloud Connector"** 선택
  4. 등록한 Schema App 목록에서 **"CareLink"** (또는 등록한 앱 이름) 클릭
  5. Schema App 상세 페이지에서:
     - **"Credentials"** 탭 또는 섹션 클릭
     - 또는 **"OAuth Credentials"** 섹션 확인
     - 또는 **"API Keys"** 섹션 확인
  6. **"Client ID"** (또는 **"OAuth Client ID"**, **"App ID"**) 필드에서 값 복사

  **방법 3: Developer Workspace에서 확인 (최신 방법, 권장)**
  1. SmartThings Developer Workspace 접속: https://developer.smartthings.com/workspace/
  2. 프로젝트 목록에서 해당 프로젝트 클릭 (예: `CPT-AUTOMATION` 또는 `CareLink`)
  3. 프로젝트 페이지에서:
     - 왼쪽 사이드바 또는 상단 탭에서 **"Connector"** 클릭
     - 또는 **"Settings"** → **"Connector"** 클릭
     - URL 형식: `https://developer.smartthings.com/workspace/projects/{PROJECT_NAME}/{PROJECT_ID}/connector`
  4. Connector 설정 페이지에서:
     - **"Credentials"** 섹션 또는 탭 클릭
     - 또는 **"OAuth Credentials"** 섹션 확인
     - 또는 **"API Keys"** 섹션 확인
  5. **"Client ID"** (또는 **"OAuth Client ID"**, **"App ID"**) 필드에서 값 복사
  6. `.env.local` 파일의 `SMARTTHINGS_CLIENT_ID`에도 동일한 값 입력

- **⚠️ 중요:**
  - 이 값은 `.env.local` 파일의 `SMARTTHINGS_CLIENT_ID`와 동일해야 합니다
  - 공백이나 줄바꿈 없이 정확히 복사하세요

#### Client Secret *
- **설명:** Access Token URI로 인증하는 데 사용됩니다. Client ID와 함께 요청을 식별합니다.
- **Helper Text:** "Used to authenticate with the Access Token URI. This is combined with the client ID to identify the request."
- **입력 예시:**
  ```
  xyz789uvw012-abc345def678-ghi901jkl234
  ```
- **설정 방법:**
  
  **방법 1: Schema App 등록 완료 후 즉시 확인**
  1. Schema App 등록 완료 후 표시되는 완료 화면에서
  2. **"Client Secret"** 또는 **"OAuth Client Secret"** 필드에서 값 복사
  3. ⚠️ **중요:** Client Secret은 한 번만 표시될 수 있으므로 즉시 복사하여 안전하게 보관
  4. `.env.local` 파일에 저장

  **방법 2: Schema App 대시보드에서 확인**
  1. SmartThings Developer Console 접속: https://developer.smartthings.com/
  2. 상단 메뉴에서 **"Tools"** 클릭
  3. 드롭다운 메뉴에서 **"Schema Cloud Connector"** 선택
  4. 등록한 Schema App 목록에서 **"CareLink"** (또는 등록한 앱 이름) 클릭
  5. Schema App 상세 페이지에서:
     - **"Credentials"** 탭 또는 섹션 클릭
     - **"Show Secret"** 또는 **"Reveal Secret"** 버튼 클릭 (필요한 경우)
  6. **"Client Secret"** (또는 **"OAuth Client Secret"**, **"App Secret"**) 필드에서 값 복사
  7. ⚠️ **중요:** Client Secret은 보안상의 이유로 가려져 있을 수 있으며, "Show Secret" 버튼을 클릭해야 표시됩니다

  **방법 3: Developer Workspace에서 확인 (최신 방법)**
  1. SmartThings Developer Workspace 접속: https://developer.smartthings.com/workspace/
  2. 프로젝트 목록에서 해당 프로젝트 클릭 (예: `CPT-AUTOMATION` 또는 `CareLink`)
  3. 프로젝트 페이지에서:
     - 왼쪽 사이드바 또는 상단 탭에서 **"Connector"** 클릭
     - 또는 **"Settings"** → **"Connector"** 클릭
  4. Connector 설정 페이지에서:
     - **"Credentials"** 섹션 또는 탭 클릭
     - **"Show Secret"** 또는 **"Reveal Secret"** 버튼 클릭 (필요한 경우)
  5. **"Client Secret"** 필드에서 값 복사
  6. `.env.local` 파일의 `SMARTTHINGS_CLIENT_SECRET`에도 동일한 값 입력
  7. ⚠️ **중요:** Client Secret은 한 번만 표시되거나 "Show Secret" 버튼을 클릭해야 표시됩니다

- **⚠️ 중요:**
  - Client Secret은 한 번만 표시될 수 있으므로 즉시 복사하여 안전하게 보관하세요
  - 이 값은 `.env.local` 파일의 `SMARTTHINGS_CLIENT_SECRET`와 동일해야 합니다
  - 절대 공개 저장소에 업로드하지 마세요

#### OAuth URL *
- **설명:** OAuth 애플리케이션에서 제공하는 인증 URL입니다.
- **Helper Text:** "The authorization URL provided by your OAuth application."
- **입력 예시:**
  ```
  https://account.smartthings.com/oauth/authorize
  ```
- **설정 방법:**
  - SmartThings의 표준 OAuth 인증 URL 사용
  - 일반적으로 `https://account.smartthings.com/oauth/authorize` 사용
  - SmartThings 공식 문서에서 최신 URL 확인

- **⚠️ 참고:**
  - CareLink 프로젝트에서는 이 URL로 사용자를 리다이렉트하여 인증을 시작합니다
  - 코드에서 `getAuthorizationUrl()` 함수가 이 URL을 사용합니다

#### OAuth Scope (선택 사항)
- **설명:** SmartThings Cloud와 통신하기 위해 필요한 OAuth 범위를 지정합니다.
- **Helper Text:** "Specifies the OAuth scopes required for your cloud to communicate with the SmartThings Cloud."
- **입력 예시:**
  ```
  r:devices:* r:locations:* r:scenes:*
  ```
- **권장 범위 (스마트 태그 2 위치 추적용):**
  - `r:devices:*` - 모든 기기 읽기 (필수)
  - `r:locations:*` - 모든 위치 읽기 (필수, 스마트 태그 위치 추적에 필요)
  - `r:scenes:*` - 모든 씬 읽기 (선택 사항)
  - `x:devices:*` - 모든 기기 제어 (선택 사항)

- **⚠️ 중요:**
  - 스마트 태그 2의 위치 정보를 읽으려면 `r:locations:*` 권한이 반드시 필요합니다
  - 여러 범위는 공백으로 구분하여 입력합니다
  - 이 값은 `.env.local` 파일에는 저장하지 않지만, OAuth 인증 요청 시 사용됩니다

#### Token Refresh URL *
- **설명:** OAuth 애플리케이션에서 제공하는 토큰 갱신 URL입니다.
- **Helper Text:** "The refresh token URL provided by your OAuth application."
- **입력 예시:**
  ```
  https://account.smartthings.com/oauth/token
  ```
- **설정 방법:**
  - SmartThings의 표준 토큰 갱신 URL 사용
  - 일반적으로 `https://account.smartthings.com/oauth/token` 사용
  - SmartThings 공식 문서에서 최신 URL 확인

- **⚠️ 참고:**
  - Access Token이 만료되면 이 URL을 사용하여 Refresh Token으로 새 Access Token을 발급받습니다
  - CareLink 프로젝트의 토큰 갱신 로직에서 사용됩니다

#### Alert Notification Email *
- **설명:** SmartThings 플랫폼에서 오류가 식별될 때 알림을 받을 이메일 주소입니다.
- **Helper Text:** "Email address used to inform you when errors are identified on the SmartThings platform."
- **입력 예시:**
  ```
  carelink@yourdomain.com
  ```
  또는
  ```
  your-email@gmail.com
  ```
- **설정 방법:**
  - 프로젝트 관리자 또는 개발팀의 이메일 주소 입력
  - SmartThings에서 통합 오류나 문제 발생 시 이 이메일로 알림이 전송됩니다
  - 정기적으로 확인할 수 있는 이메일 주소를 사용하세요

- **⚠️ 중요:**
  - 유효한 이메일 주소를 입력해야 합니다
  - 이메일 인증이 필요할 수 있습니다

---

### 4. App-to-App Linking (앱 간 연결, 선택 사항)

이 섹션은 선택 사항입니다. 모바일 앱이 있는 경우에만 설정합니다.

#### Android App-to-App Link (선택 사항)
- **설명:** 사용자의 모바일 기기에 CareLink 앱과 SmartThings 앱이 모두 설치되어 있을 때, 사용자가 CareLink 앱에서 직접 SmartThings 계정을 연결할 수 있도록 합니다.
- **Helper Text:** "Enable users to connect their integration with SmartThings used authentication from your Android App."
- **입력 예시:**
  ```
  (비워둠 - CareLink는 웹 앱이므로 선택 사항)
  ```
- **설정 방법:**
  - CareLink는 현재 웹 애플리케이션이므로 이 필드는 비워둘 수 있습니다
  - 향후 Android 네이티브 앱을 개발하는 경우:
    - Android App의 Deep Link URL 입력
    - 예: `carelink://oauth/callback`
    - 자세한 내용은 [App-to-App Linking 문서](https://developer.samsung.com/smartthings/docs/guides/app-to-app-linking) 참조

- **⚠️ 참고:**
  - 이 기능은 모바일 네이티브 앱이 있는 경우에만 필요합니다
  - 웹 애플리케이션만 있는 경우 비워둬도 됩니다

---

## 📝 전체 입력 예시 (CareLink 프로젝트용)

### 개발 환경 (ngrok 사용 시)

```
Onboarding Info:
  Schema App Display Name: CareLink

Target URL:
  URL: https://abc123.ngrok.io/api/webhooks/smartthings

Device Cloud Credentials:
  Client ID: abc123def456-ghi789jkl012-mno345pqr678
  Client Secret: xyz789uvw012-abc345def678-ghi901jkl234
  OAuth URL: https://account.smartthings.com/oauth/authorize
  OAuth Scope: r:devices:* r:locations:* r:scenes:*
  Token Refresh URL: https://account.smartthings.com/oauth/token
  Alert Notification Email: carelink@yourdomain.com
   - **Client ID**: e2098eec-059a-4893-b20f-4e29ec2173a1
   - **Client Secret**: 0e375328-381f-4b9d-a82a-afe3487e7f90
   - **OAuth URL**: `https://account.smartthings.com/oauth/authorize` 입력
   - **OAuth Scope**: `r:devices:* r:locations:* r:scenes:*` 입력
   - **Token Refresh URL**: `https://account.smartthings.com/oauth/token` 입력
   - **Alert Notification Email**: 프로젝트 관리자 이메일 입력
App-to-App Linking:
  Android App-to-App Link: (비워둠)
```

### 프로덕션 환경

```
Onboarding Info:
  Schema App Display Name: CareLink

Target URL:
  URL: https://carelink.yourdomain.com/api/webhooks/smartthings

Device Cloud Credentials:
  Client ID: abc123def456-ghi789jkl012-mno345pqr678
  Client Secret: xyz789uvw012-abc345def678-ghi901jkl234
  OAuth URL: https://account.smartthings.com/oauth/authorize
  OAuth Scope: r:devices:* r:locations:* r:scenes:*
  Token Refresh URL: https://account.smartthings.com/oauth/token
  Alert Notification Email: carelink@yourdomain.com

App-to-App Linking:
  Android App-to-App Link: (비워둠)
```

---

## ✅ 등록 전 체크리스트

등록하기 전에 다음 항목을 확인하세요:

- [ ] **Schema App Display Name** 입력 완료
- [ ] **Target URL**이 HTTPS URL인지 확인
- [ ] **Target URL**이 실제로 접근 가능한지 확인 (ngrok 실행 중인지 확인)
- [ ] **Client ID**와 **Client Secret**이 SmartThings Workspace에서 발급받은 값인지 확인
- [ ] **Client ID**와 **Client Secret**이 `.env.local` 파일과 일치하는지 확인
- [ ] **OAuth URL**이 올바른 SmartThings 인증 URL인지 확인
- [ ] **OAuth Scope**에 `r:locations:*`가 포함되어 있는지 확인 (스마트 태그 위치 추적용)
- [ ] **Token Refresh URL**이 올바른 SmartThings 토큰 갱신 URL인지 확인
- [ ] **Alert Notification Email**이 유효한 이메일 주소인지 확인
- [ ] 모든 필수 필드(*)가 입력되었는지 확인

---

## 🔗 관련 문서

- [.env.local SmartThings 환경 변수 설정 가이드](./ENV_LOCAL_SMARTTHINGS_SETUP.md)
- [SmartThings 공식 문서](https://developer.samsung.com/smartthings)
- [SmartThings OAuth 가이드](https://developer.samsung.com/smartthings/docs/guides/oauth)
- [App-to-App Linking 문서](https://developer.samsung.com/smartthings/docs/guides/app-to-app-linking)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 1월

