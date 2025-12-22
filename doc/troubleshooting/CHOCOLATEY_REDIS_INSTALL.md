# Chocolatey로 Redis 설치 가이드

**프로젝트:** CareLink AI Service  
**작성일:** 2025년 11월

---

## ⚠️ 사전 준비

**관리자 권한이 필요합니다.**

1. **관리자 권한으로 PowerShell 실행:**
   - 시작 메뉴에서 "PowerShell" 검색
   - "Windows PowerShell" 우클릭
   - **"관리자 권한으로 실행"** 선택

2. **실행 정책 확인:**
   ```powershell
   Get-ExecutionPolicy
   # RemoteSigned 또는 Bypass여야 함
   ```

---

## 📋 설치 단계

### 1단계: Chocolatey 설치

관리자 권한 PowerShell에서 실행:

```powershell
# 실행 정책 설정
Set-ExecutionPolicy Bypass -Scope Process -Force

# TLS 1.2 활성화
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072

# Chocolatey 설치
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
```

**설치 확인:**
```powershell
choco --version
# 또는
& "C:\ProgramData\chocolatey\bin\choco.exe" --version
```

**예상 출력:**
```
2.x.x
```

---

### 2단계: Redis 설치

관리자 권한 PowerShell에서 실행:

```powershell
# Redis 설치 (자동으로 확인 메시지에 -y로 자동 응답)
choco install redis-64 -y
```

**설치 확인:**
```powershell
# Redis 버전 확인
redis-server --version

# 또는
redis-cli --version
```

---

### 3단계: Redis 시작

**방법 A: 수동 시작 (일반 권한으로도 가능)**

새 PowerShell 창에서 (관리자 권한 불필요):

```powershell
# Redis 서버 시작
redis-server

# 백그라운드로 실행하려면 새 창에서 실행하거나
Start-Process redis-server
```

**방법 B: Windows 서비스로 시작 (관리자 권한 필요)**

```powershell
# Redis를 Windows 서비스로 설치 (일부 Redis 패키지는 자동 설치)
# 서비스 확인
Get-Service | Where-Object {$_.Name -like "*redis*"}

# 서비스 시작
Start-Service redis
# 또는
net start redis
```

---

### 4단계: Redis 연결 확인

새 PowerShell 창에서 (일반 권한):

```powershell
# Redis 클라이언트로 연결 테스트
redis-cli ping

# 예상 응답: PONG
```

**추가 확인:**
```powershell
# Redis 정보 확인
redis-cli info server

# Redis에 데이터 저장/조회 테스트
redis-cli set test "hello"
redis-cli get test
# 예상 출력: "hello"
```

---

## 🔧 문제 해결

### 문제 1: Chocolatey 설치 실패

**증상:**
```
An existing Chocolatey installation was detected.
```

**해결:**
```powershell
# 기존 설치 확인
Test-Path "C:\ProgramData\chocolatey"

# 기존 설치 제거 후 재설치
Remove-Item -Recurse -Force "C:\ProgramData\chocolatey"
# 그 후 설치 스크립트 재실행
```

### 문제 2: choco 명령어를 찾을 수 없음

**증상:**
```
'choco' is not recognized as a cmdlet...
```

**해결:**
```powershell
# PATH 새로고침
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

# 또는 전체 경로로 실행
& "C:\ProgramData\chocolatey\bin\choco.exe" --version
```

### 문제 3: Redis 설치 실패

**증상:**
```
Error installing package 'redis-64'
```

**해결:**
```powershell
# Chocolatey 업그레이드
choco upgrade chocolatey -y

# Redis 재설치
choco uninstall redis-64 -y
choco install redis-64 -y
```

### 문제 4: Redis 서버가 시작되지 않음

**증상:**
```
Could not connect to Redis at 127.0.0.1:6379
```

**해결:**
```powershell
# Redis 프로세스 확인
Get-Process | Where-Object {$_.ProcessName -like "*redis*"}

# Redis 서버 수동 시작
redis-server

# 포트 확인 (다른 프로세스가 사용 중인지)
netstat -ano | findstr :6379
```

---

## ✅ 설치 확인 체크리스트

- [ ] Chocolatey 설치 완료 (`choco --version` 성공)
- [ ] Redis 설치 완료 (`redis-server --version` 성공)
- [ ] Redis 서버 실행 중 (`redis-cli ping` → PONG)
- [ ] 포트 6379 열림 (`netstat -ano | findstr :6379`)

---

## 🚀 다음 단계

Redis 설치가 완료되면:

1. **AI 서비스 재시작:**
   ```powershell
   cd E:\work\Projects\CareLink\carelink\carelink-ai-service
   conda activate CareLink
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Redis 연결 확인:**
   - 서비스 시작 시 "Redis connected" 메시지 확인
   - 이벤트 구독자 정상 작동 확인

---

## 📚 참고 자료

- [Chocolatey 공식 문서](https://chocolatey.org/docs)
- [Chocolatey Redis 패키지](https://community.chocolatey.org/packages/redis-64)
- [Redis Windows 설치 가이드](https://redis.io/docs/getting-started/installation/install-redis-on-windows/)

---

## 🔄 다른 설치 방법

Chocolatey를 사용하지 않고 Redis를 설치하려면:

**📖 [Redis 수동 설치 가이드](./MANUAL_REDIS_INSTALL.md) 참조**

다음 방법들을 사용할 수 있습니다:
- **방법 1:** Memurai (Windows 네이티브, 가장 쉬움)
- **방법 2:** WSL2에서 Redis 설치
- **방법 3:** Docker로 Redis 실행
- **방법 4:** GitHub에서 Windows용 Redis 포트 다운로드

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

