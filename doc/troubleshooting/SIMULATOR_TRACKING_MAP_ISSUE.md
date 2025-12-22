# 시뮬레이터 트래킹 맵 데이터 미표시 문제 해결 가이드

## 문제 증상

- tracking-map 페이지에서 "위치 데이터가 없습니다" 메시지 표시
- localhost:3010에서 시뮬레이터가 실행 중이지만 데이터가 표시되지 않음

---

## 인증 토큰 얻는 방법

API를 호출하기 전에 인증 토큰이 필요합니다. 다음 방법 중 하나를 사용하세요:

### 방법 1: 브라우저에서 토큰 얻기 (가장 쉬운 방법)

1. CareLink 웹 애플리케이션(`http://localhost:3000`)에 로그인
2. 브라우저 개발자 도구(F12) 열기
3. **Application/Storage 탭** → **Cookies** → `http://localhost:3000` 선택
4. `auth-token` 쿠키의 **Value** 복사

**또는 브라우저 콘솔에서:**
```javascript
// 브라우저 콘솔(Console 탭)에서 실행
document.cookie.split('; ').find(row => row.startsWith('auth-token='))?.split('=')[1]
```

### 방법 2: 로그인 API로 토큰 얻기

**PowerShell:**
```powershell
$loginBody = @{
    email = "your-email@example.com"
    password = "your-password"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" `
    -Method POST `
    -Headers @{"Content-Type" = "application/json"} `
    -Body $loginBody

$token = $response.token
Write-Host "토큰: $token"
```

**CMD (curl 사용):**
```cmd
curl -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\": \"your-email@example.com\", \"password\": \"your-password\"}"
```

응답 예시:
```json
{
  "user": { ... },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "..."
}
```

`token` 필드의 값을 복사하여 `YOUR_TOKEN` 대신 사용하세요.

---

## 원인 분석

### 1. location-collector가 시작되지 않음 ⚠️ **가장 흔한 원인**

**문제:**
- 서버 시작 시 `startPollingForAllDevices()`가 자동으로 호출되지 않음
- 디바이스를 새로 등록할 때만 폴링이 시작됨
- 서버 재시작 후 기존 디바이스들의 폴링이 자동으로 재개되지 않음

**확인 방법:**
1. 서버 콘솔 로그 확인
   - `[Simulator Collector] Started polling for device ...` 메시지가 있는지 확인
   - 없으면 폴링이 시작되지 않은 것

2. 수동으로 폴링 시작 API 호출
   
   **먼저 인증 토큰을 얻어야 합니다:**
   
   **PowerShell (로그인하여 토큰 얻기):**
   ```powershell
   # 1. 로그인하여 토큰 얻기
   $loginBody = @{
       email = "your-email@example.com"
       password = "your-password"
   } | ConvertTo-Json
   
   $loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" `
       -Method POST `
       -Headers @{"Content-Type" = "application/json"} `
       -Body $loginBody
   
   $token = $loginResponse.token
   Write-Host "토큰: $token"
   
   # 2. 얻은 토큰으로 폴링 시작
   $headers = @{
       "Authorization" = "Bearer $token"
       "Content-Type" = "application/json"
   }
   $body = @{
       deviceId = "simulator-738327"
   } | ConvertTo-Json
   
   Invoke-RestMethod -Uri "http://localhost:3000/api/simulator/start" `
       -Method POST `
       -Headers $headers `
       -Body $body
   ```
   
   **CMD (curl 사용, Windows 10+):**
   ```cmd
   REM 1. 로그인하여 토큰 얻기
   curl -X POST http://localhost:3000/api/auth/login ^
     -H "Content-Type: application/json" ^
     -d "{\"email\": \"your-email@example.com\", \"password\": \"your-password\"}" > login_response.json
   
   REM 2. 응답에서 토큰 추출 (jq가 설치되어 있다면)
   REM 또는 브라우저 개발자 도구에서 토큰 복사
   
   REM 3. 얻은 토큰으로 폴링 시작
   curl -X POST http://localhost:3000/api/simulator/start ^
     -H "Authorization: Bearer YOUR_TOKEN" ^
     -H "Content-Type: application/json" ^
     -d "{\"deviceId\": \"simulator-738327\"}"
   ```
   
   **또는 브라우저에서 토큰 얻기:**
   1. CareLink 웹 애플리케이션에 로그인
   2. 브라우저 개발자 도구(F12) 열기
   3. Application/Storage 탭 → Cookies → `auth-token` 값 복사
   4. 또는 Console 탭에서 다음 명령 실행:
   ```javascript
   // 브라우저 콘솔에서 실행
   document.cookie.split('; ').find(row => row.startsWith('auth-token='))?.split('=')[1]
   ```

**해결 방법:**
- 아래 "즉시 해결 방법" 참조

---

### 2. 환자의 저장 모드가 'realtime'으로 설정됨

**문제:**
- 환자의 `locationSaveMode`가 'realtime'이면 DB에 저장되지 않음
- tracking-map은 DB에서 데이터를 조회하므로 데이터가 보이지 않음

**확인 방법:**
1. 데이터베이스에서 확인
   ```sql
   SELECT id, name, location_save_mode 
   FROM patients 
   WHERE id = 'YOUR_PATIENT_ID';
   ```

2. API로 확인
   
   **PowerShell:**
   ```powershell
   $headers = @{
       "Authorization" = "Bearer YOUR_TOKEN"
   }
   Invoke-RestMethod -Uri "http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode" `
       -Method GET `
       -Headers $headers
   ```
   
   **CMD (curl 사용):**
   ```cmd
   curl http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode ^
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

**해결 방법:**
- 저장 모드를 'save'로 변경
  
  **PowerShell:**
  ```powershell
  $headers = @{
      "Authorization" = "Bearer YOUR_TOKEN"
      "Content-Type" = "application/json"
  }
  $body = @{
      locationSaveMode = "save"
  } | ConvertTo-Json
  
  Invoke-RestMethod -Uri "http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode" `
      -Method PATCH `
      -Headers $headers `
      -Body $body
  ```
  
  **CMD (curl 사용):**
  ```cmd
  curl -X PATCH http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode ^
    -H "Authorization: Bearer YOUR_TOKEN" ^
    -H "Content-Type: application/json" ^
    -d "{\"locationSaveMode\": \"save\"}"
  ```

---

### 3. 시뮬레이터가 실행되지 않음

**문제:**
- localhost:3010에서 시뮬레이터가 실행 중이지 않음
- location-collector가 시뮬레이터 API를 호출할 수 없음

**확인 방법:**
1. 시뮬레이터 상태 확인
   
   **PowerShell:**
   ```powershell
   Invoke-RestMethod -Uri "http://localhost:3010/api/simulation/status?id=default"
   ```
   
   **CMD (curl 사용):**
   ```cmd
   curl http://localhost:3010/api/simulation/status?id=default
   ```

2. 서버 콘솔 로그 확인
   - `[Simulator Collector] Error collecting location` 에러 메시지 확인
   - `Simulator API error: 모든 경로 실패` 메시지 확인

**해결 방법:**
- 시뮬레이터를 실행
  
  **PowerShell:**
  ```powershell
  # 시뮬레이터 디렉토리로 이동
  cd C:\path\to\simulator
  npm start
  # 또는
  node server.js
  ```
  
  **CMD:**
  ```cmd
  REM 시뮬레이터 디렉토리로 이동
  cd C:\path\to\simulator
  npm start
  REM 또는
  node server.js
  ```

---

### 4. 디바이스가 비활성화됨

**문제:**
- 디바이스의 `isActive`가 `false`로 설정됨
- `autoStart`가 `false`로 설정됨

**확인 방법:**
1. 데이터베이스에서 확인
   ```sql
   SELECT id, device_id, is_active, simulator_config 
   FROM devices 
   WHERE device_id = 'simulator-738327';
   ```

**해결 방법:**
- 디바이스를 활성화하고 `autoStart`를 `true`로 설정

---

## 즉시 해결 방법

### 방법 1: 수동으로 폴링 시작 (빠른 해결)

**PowerShell:**
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_TOKEN"
    "Content-Type" = "application/json"
}
$body = @{
    deviceId = "simulator-738327"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/simulator/start" `
    -Method POST `
    -Headers $headers `
    -Body $body
```

**CMD (curl 사용, Windows 10+):**
```cmd
curl -X POST http://localhost:3000/api/simulator/start ^
  -H "Authorization: Bearer YOUR_TOKEN" ^
  -H "Content-Type: application/json" ^
  -d "{\"deviceId\": \"simulator-738327\"}"
```

**응답 확인:**
```json
{
  "success": true,
  "message": "Simulator 위치 수집이 시작되었습니다."
}
```

**서버 콘솔 로그 확인:**
```
[Simulator Collector] Started polling for device simulator-738327 (interval: 5000ms)
[Simulator Collector] 📍 위치 데이터 수집 시작: ...
```

---

### 방법 2: 저장 모드 확인 및 변경

**1. 현재 저장 모드 확인:**

**PowerShell:**
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_TOKEN"
}
Invoke-RestMethod -Uri "http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode" `
    -Method GET `
    -Headers $headers
```

**CMD (curl 사용):**
```cmd
curl http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode ^
  -H "Authorization: Bearer YOUR_TOKEN"
```

**2. 저장 모드가 'realtime'이면 'save'로 변경:**

**PowerShell:**
```powershell
$headers = @{
    "Authorization" = "Bearer YOUR_TOKEN"
    "Content-Type" = "application/json"
}
$body = @{
    locationSaveMode = "save"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode" `
    -Method PATCH `
    -Headers $headers `
    -Body $body
```

**CMD (curl 사용):**
```cmd
curl -X PATCH http://localhost:3000/api/patients/YOUR_PATIENT_ID/location-mode ^
  -H "Authorization: Bearer YOUR_TOKEN" ^
  -H "Content-Type: application/json" ^
  -d "{\"locationSaveMode\": \"save\"}"
```

**3. 몇 초 후 tracking-map에서 데이터 확인**

---

### 방법 3: 시뮬레이터 연결 확인

**1. 시뮬레이터 상태 확인:**

**PowerShell:**
```powershell
Invoke-RestMethod -Uri "http://localhost:3010/api/simulation/status?id=default"
```

**CMD (curl 사용):**
```cmd
curl http://localhost:3010/api/simulation/status?id=default
```

**2. 시뮬레이터가 실행되지 않았으면 실행:**

**PowerShell:**
```powershell
# 시뮬레이터 디렉토리로 이동
cd C:\path\to\simulator
npm start
```

**CMD:**
```cmd
REM 시뮬레이터 디렉토리로 이동
cd C:\path\to\simulator
npm start
```

**3. 환경 변수 확인:**

**PowerShell에서 확인:**
```powershell
$env:SIMULATOR_API_URL
```

**CMD에서 확인:**
```cmd
echo %SIMULATOR_API_URL%
```

**환경 변수 설정 (PowerShell):**
```powershell
# 현재 세션에만 적용
$env:SIMULATOR_API_URL = "http://localhost:3010"

# 영구적으로 설정 (시스템 환경 변수)
[System.Environment]::SetEnvironmentVariable("SIMULATOR_API_URL", "http://localhost:3010", "User")
```

**환경 변수 설정 (CMD):**
```cmd
REM 현재 세션에만 적용
set SIMULATOR_API_URL=http://localhost:3010

REM 영구적으로 설정 (사용자 환경 변수)
setx SIMULATOR_API_URL "http://localhost:3010"
```

**또는 `.env.local` 파일에 추가:**
```env
SIMULATOR_API_URL=http://localhost:3010
```

---

## 체크리스트

문제 해결을 위해 다음을 순서대로 확인하세요:

- [ ] **1. 시뮬레이터가 실행 중인가?**
  - PowerShell: `Invoke-RestMethod -Uri "http://localhost:3010/api/simulation/status?id=default"`
  - CMD: `curl http://localhost:3010/api/simulation/status?id=default`

- [ ] **2. location-collector가 시작되었는가?**
  - 서버 콘솔에서 `[Simulator Collector] Started polling` 로그 확인
  - 없으면 `/api/simulator/start` API 호출

- [ ] **3. 환자의 저장 모드가 'save'인가?**
  - `/api/patients/{patientId}/location-mode` API로 확인
  - 'realtime'이면 'save'로 변경

- [ ] **4. 디바이스가 활성화되어 있는가?**
  - 데이터베이스에서 `is_active = true` 확인
  - `simulator_config.autoStart !== false` 확인

- [ ] **5. 데이터가 수집되고 있는가?**
  - 서버 콘솔에서 `[Simulator Collector] 위치 데이터 전송 완료` 로그 확인
  - 에러 메시지 확인

- [ ] **6. 데이터가 DB에 저장되었는가?**
  ```sql
  SELECT COUNT(*) 
  FROM location_logs 
  WHERE device_id = 'simulator-738327' 
    AND is_simulation = true;
  ```

- [ ] **7. tracking-map에서 올바른 데이터 소스를 선택했는가?**
  - "시뮬레이션 데이터" 탭 선택 확인
  - 또는 "전체" 탭 선택

---

## 예상되는 로그 메시지

### 정상 작동 시

```
[Simulator Collector] Started polling for device simulator-738327 (interval: 5000ms)
[Simulator Collector] 📍 위치 데이터 수집 시작: { deviceId: 'simulator-738327', ... }
[Simulator Collector] 내부 API 호출: http://localhost:3000/api/location/receive
[Location Receive API] 실시간 이벤트 브로드캐스트 완료
[Location Receive API] 저장 모드 - DB 저장 시작
[Location Receive API] DB 저장 완료: {locationLogId}
[Simulator Collector] 위치 데이터 전송 완료: { saveMode: 'save', broadcasted: true, saved: true }
[Simulator Collector] Successfully collected location for device simulator-738327
```

### 문제 발생 시

```
[Simulator Collector] Error collecting location for device simulator-738327: ...
[Simulator Collector] ⚠️ 모든 경로 실패. 마지막 에러: ...
[Location Receive API] 실시간 모드 - DB 저장 생략
```

---

## 근본적인 해결 방법 (장기)

### 서버 시작 시 자동 폴링 초기화 ✅ **구현 완료**

**문제:** 서버 재시작 후 기존 디바이스들의 폴링이 자동으로 재개되지 않음

**해결:** `instrumentation.ts` 파일을 생성하여 서버 시작 시 자동으로 폴링 시작

**구현된 파일:** `src/instrumentation.ts`
```typescript
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
      
      console.log('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 시작...');
      await startPollingForAllDevices();
      console.log('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 완료');
    } catch (error) {
      console.error('[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 실패:', error);
    }
  }
}
```

**구현된 설정:** `next.config.ts`
```typescript
experimental: {
  instrumentationHook: true,
}
```

**동작:**
- 서버 시작 시 자동으로 모든 활성화된 시뮬레이터 디바이스의 폴링이 시작됩니다
- 서버 재시작 후에도 자동으로 폴링이 재개됩니다
- 서버 콘솔에서 `[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 완료` 메시지를 확인할 수 있습니다

---

## Windows 환경 변수 설정

### PowerShell에서 환경 변수 설정

**현재 세션에만 적용:**
```powershell
$env:SIMULATOR_API_URL = "http://localhost:3010"
$env:CARE_LINK_API_URL = "http://localhost:3000"
```

**영구적으로 설정 (사용자 환경 변수):**
```powershell
[System.Environment]::SetEnvironmentVariable("SIMULATOR_API_URL", "http://localhost:3010", "User")
[System.Environment]::SetEnvironmentVariable("CARE_LINK_API_URL", "http://localhost:3000", "User")
```

**영구적으로 설정 (시스템 환경 변수 - 관리자 권한 필요):**
```powershell
[System.Environment]::SetEnvironmentVariable("SIMULATOR_API_URL", "http://localhost:3010", "Machine")
[System.Environment]::SetEnvironmentVariable("CARE_LINK_API_URL", "http://localhost:3000", "Machine")
```

### CMD에서 환경 변수 설정

**현재 세션에만 적용:**
```cmd
set SIMULATOR_API_URL=http://localhost:3010
set CARE_LINK_API_URL=http://localhost:3000
```

**영구적으로 설정 (사용자 환경 변수):**
```cmd
setx SIMULATOR_API_URL "http://localhost:3010"
setx CARE_LINK_API_URL "http://localhost:3000"
```

**참고:** `setx` 명령어는 현재 세션에는 적용되지 않습니다. 새 터미널을 열어야 합니다.

### 환경 변수 확인

**PowerShell:**
```powershell
$env:SIMULATOR_API_URL
$env:CARE_LINK_API_URL
```

**CMD:**
```cmd
echo %SIMULATOR_API_URL%
echo %CARE_LINK_API_URL%
```

---

## 추가 도움말

### 디버깅 팁

1. **브라우저 개발자 도구 콘솔 확인**
   - `[Tracking Map] 위치 데이터 조회:` 로그 확인
   - API 응답 확인

2. **서버 콘솔 로그 확인**
   - `[Simulator Collector]` 로그 확인
   - `[Location Receive API]` 로그 확인
   - `[Location Device API]` 로그 확인

3. **네트워크 탭 확인**
   - `/api/location/device/{deviceId}` 요청 확인
   - 응답 데이터 확인

### 문의

문제가 지속되면 다음 정보를 포함하여 문의하세요:
- 서버 콘솔 로그 (전체)
- 브라우저 콘솔 로그
- API 응답 데이터
- 데이터베이스 쿼리 결과

