# Redis 수동 설치 가이드 (옵션 3)

**프로젝트:** CareLink AI Service  
**작성일:** 2025년 11월

---

## 📋 개요

Chocolatey를 사용하지 않고 Redis를 Windows에 수동으로 설치하는 방법입니다.  
다음 4가지 방법 중 하나를 선택할 수 있습니다.

---

## 🎯 방법 선택 가이드

| 방법 | 난이도 | 권한 필요 | 추천 대상 |
|------|--------|----------|----------|
| **방법 1: Memurai** | ⭐ 쉬움 | 관리자 권한 | Windows 네이티브 환경 선호 |
| **방법 2: WSL2** | ⭐⭐ 보통 | 관리자 권한 (WSL2 설치 시) | Linux 환경 경험자 |
| **방법 3: Docker** | ⭐⭐ 보통 | Docker 설치 필요 | 컨테이너 환경 선호 |
| **방법 4: GitHub 포트** | ⭐⭐⭐ 어려움 | 관리자 권한 | 최신 버전 필요 시 |

---

## 방법 1: Memurai 사용 (가장 쉬움, 권장)

**Memurai**는 Windows용 Redis 호환 서버입니다. 공식 Redis와 100% 호환되며 Windows 서비스로 실행됩니다.

### 장점
- ✅ Windows 네이티브 실행
- ✅ Windows 서비스로 자동 설치
- ✅ GUI 설치 프로그램 제공
- ✅ 공식 Redis와 완전 호환

### 단점
- ⚠️ 상업적 사용 시 라이선스 필요 (개인/비상업적 사용 무료)

### 설치 단계

1. **Memurai 다운로드**
   - 공식 사이트: https://www.memurai.com/
   - "Download Memurai Developer" 클릭
   - Windows용 설치 프로그램 다운로드

2. **설치 실행**
   - 다운로드한 `.msi` 파일 실행
   - 설치 마법사 따라 진행
   - 기본 설정으로 설치 (포트 6379)

3. **서비스 확인**
   ```powershell
   # Memurai 서비스 확인
   Get-Service | Where-Object {$_.Name -like "*memurai*"}
   
   # 서비스 시작 (이미 자동 시작됨)
   Start-Service Memurai
   ```

4. **연결 확인**
   ```powershell
   # Memurai CLI로 연결 테스트
   # Memurai는 redis-cli와 호환됨
   # 설치 경로: C:\Program Files\Memurai\
   
   & "C:\Program Files\Memurai\memurai-cli.exe" ping
   # 예상 응답: PONG
   ```

5. **PATH에 추가 (선택사항)**
   ```powershell
   # 환경 변수에 Memurai 경로 추가
   $memuraiPath = "C:\Program Files\Memurai"
   $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
   [Environment]::SetEnvironmentVariable("Path", "$currentPath;$memuraiPath", "User")
   
   # 새 PowerShell 창에서 확인
   redis-cli ping
   ```

---

## 방법 2: WSL2에서 Redis 설치

WSL2(Windows Subsystem for Linux 2)가 설치되어 있다면 Linux 환경에서 Redis를 실행할 수 있습니다.

### 장점
- ✅ 공식 Redis 사용 가능
- ✅ Linux 환경과 동일한 설정
- ✅ 최신 버전 사용 가능

### 단점
- ⚠️ WSL2 설치 필요
- ⚠️ Linux 명령어 사용 필요

### 설치 단계

1. **WSL2 확인**
   ```powershell
   # WSL 버전 확인
   wsl --version
   
   # WSL2가 설치되어 있지 않다면
   wsl --install
   # 컴퓨터 재시작 필요
   ```

2. **WSL2 접속**
   ```powershell
   wsl
   ```

3. **Redis 설치 (WSL2 내부에서)**
   ```bash
   # 패키지 목록 업데이트
   sudo apt-get update
   
   # Redis 설치
   sudo apt-get install redis-server -y
   ```

4. **Redis 설정 (WSL2 내부에서)**
   ```bash
   # Redis 설정 파일 편집
   sudo nano /etc/redis/redis.conf
   
   # 다음 설정 확인/수정:
   # bind 127.0.0.1 → bind 0.0.0.0 (Windows에서 접근 가능하도록)
   # protected-mode no (보안 설정 해제, 개발 환경용)
   ```

5. **Redis 시작 (WSL2 내부에서)**
   ```bash
   # Redis 서비스 시작
   sudo service redis-server start
   
   # 자동 시작 설정
   sudo systemctl enable redis-server
   
   # Redis 상태 확인
   sudo service redis-server status
   ```

6. **연결 확인**
   ```bash
   # WSL2 내부에서
   redis-cli ping
   # 예상 응답: PONG
   ```

   ```powershell
   # Windows PowerShell에서
   wsl redis-cli ping
   # 예상 응답: PONG
   ```

7. **Windows에서 WSL2 Redis 접근**
   - WSL2의 IP 주소 확인:
     ```powershell
     wsl hostname -I
     # 예: 172.x.x.x
     ```
   - `.env` 파일에서 Redis URL 설정:
     ```env
     REDIS_URL=redis://172.x.x.x:6379
     # 또는 localhost 사용 (WSL2 포트 포워딩)
     REDIS_URL=redis://localhost:6379
     ```

---

## 방법 3: Docker로 Redis 실행

Docker Desktop이 설치되어 있다면 컨테이너로 Redis를 실행할 수 있습니다.

### 장점
- ✅ 간단한 설치 및 실행
- ✅ 격리된 환경
- ✅ 쉽게 제거 가능

### 단점
- ⚠️ Docker Desktop 설치 필요
- ⚠️ Docker가 실행 중이어야 함

### 설치 단계

1. **Docker Desktop 확인**
   ```powershell
   docker --version
   # Docker가 설치되어 있지 않다면
   # https://www.docker.com/products/docker-desktop 에서 다운로드
   ```

2. **Redis 컨테이너 실행**
   ```powershell
   # Redis 컨테이너 실행 (백그라운드)
   docker run -d -p 6379:6379 --name redis redis:alpine
   
   # 또는 데이터 영속성을 위해 볼륨 마운트
   docker run -d -p 6379:6379 --name redis -v redis-data:/data redis:alpine redis-server --appendonly yes
   ```

3. **컨테이너 상태 확인**
   ```powershell
   # 실행 중인 컨테이너 확인
   docker ps
   
   # Redis 로그 확인
   docker logs redis
   ```

4. **연결 확인**
   ```powershell
   # Docker 컨테이너 내부에서 Redis CLI 실행
   docker exec -it redis redis-cli ping
   # 예상 응답: PONG
   
   # 또는 Windows에서 직접 연결 (redis-cli가 설치된 경우)
   redis-cli -h localhost -p 6379 ping
   ```

5. **컨테이너 관리**
   ```powershell
   # Redis 컨테이너 중지
   docker stop redis
   
   # Redis 컨테이너 시작
   docker start redis
   
   # Redis 컨테이너 제거
   docker rm -f redis
   ```

6. **자동 시작 설정**
   ```powershell
   # 컨테이너 재시작 정책 설정
   docker update --restart unless-stopped redis
   ```

---

## 방법 4: GitHub에서 Windows용 Redis 포트 다운로드

Microsoft가 유지보수하던 Windows용 Redis 포트가 있습니다. (현재는 더 이상 업데이트되지 않음)

### 장점
- ✅ Windows 네이티브 실행
- ✅ 추가 소프트웨어 불필요

### 단점
- ⚠️ 오래된 버전 (Redis 3.x)
- ⚠️ 더 이상 업데이트되지 않음
- ⚠️ 수동 설정 필요

### 설치 단계

1. **Redis 다운로드**
   - GitHub 릴리스 페이지: https://github.com/microsoftarchive/redis/releases
   - 최신 버전 `.zip` 파일 다운로드
   - 예: `Redis-x64-3.0.504.zip`

2. **압축 해제**
   ```powershell
   # 다운로드 폴더에서 압축 해제
   Expand-Archive -Path "Redis-x64-3.0.504.zip" -DestinationPath "C:\Redis"
   ```

3. **Redis 서버 실행**
   ```powershell
   # Redis 서버 시작
   cd C:\Redis
   .\redis-server.exe
   
   # 또는 백그라운드로 실행
   Start-Process -FilePath "C:\Redis\redis-server.exe" -WindowStyle Hidden
   ```

4. **연결 확인**
   ```powershell
   # Redis CLI로 연결 테스트
   .\redis-cli.exe ping
   # 예상 응답: PONG
   ```

5. **PATH에 추가 (선택사항)**
   ```powershell
   # 환경 변수에 Redis 경로 추가
   $redisPath = "C:\Redis"
   $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
   [Environment]::SetEnvironmentVariable("Path", "$currentPath;$redisPath", "User")
   ```

6. **Windows 서비스로 등록 (선택사항)**
   ```powershell
   # 관리자 권한 PowerShell에서
   # NSSM (Non-Sucking Service Manager) 사용
   # https://nssm.cc/download 에서 다운로드
   
   nssm install Redis "C:\Redis\redis-server.exe"
   nssm start Redis
   ```

---

## ✅ 설치 확인 체크리스트

설치 완료 후 다음을 확인하세요:

- [ ] Redis 서버 실행 중
- [ ] 포트 6379 열림 (`netstat -ano | findstr :6379`)
- [ ] `redis-cli ping` → `PONG` 응답
- [ ] AI 서비스에서 Redis 연결 성공

---

## 🔧 문제 해결

### 문제 1: 포트 6379가 이미 사용 중

**증상:**
```
Error: bind: Address already in use
```

**해결:**
```powershell
# 포트 사용 중인 프로세스 확인
netstat -ano | findstr :6379

# 프로세스 종료 (PID 확인 후)
taskkill /PID <PID> /F

# 또는 다른 포트 사용
# Redis 설정 파일에서 포트 변경
```

### 문제 2: Windows 방화벽 차단

**증상:**
```
Connection refused
```

**해결:**
```powershell
# Windows 방화벽 규칙 추가
New-NetFirewallRule -DisplayName "Redis" -Direction Inbound -LocalPort 6379 -Protocol TCP -Action Allow
```

### 문제 3: WSL2에서 Windows 접근 불가

**증상:**
```
Windows에서 WSL2 Redis에 연결 실패
```

**해결:**
```powershell
# WSL2 IP 주소 확인
wsl hostname -I

# .env 파일에서 IP 주소 사용
REDIS_URL=redis://<WSL2_IP>:6379

# 또는 WSL2 포트 포워딩 설정
netsh interface portproxy add v4tov4 listenport=6379 listenaddress=0.0.0.0 connectport=6379 connectaddress=<WSL2_IP>
```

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

- [Memurai 공식 사이트](https://www.memurai.com/)
- [Redis 공식 문서](https://redis.io/docs/)
- [WSL2 설치 가이드](https://learn.microsoft.com/en-us/windows/wsl/install)
- [Docker Desktop](https://www.docker.com/products/docker-desktop)
- [Redis Windows 포트 (GitHub)](https://github.com/microsoftarchive/redis/releases)

---

## 💡 추천 방법

**개발 환경:**
- **1순위:** Memurai (가장 간단하고 안정적)
- **2순위:** Docker (컨테이너 환경 선호 시)
- **3순위:** WSL2 (Linux 환경 경험자)

**프로덕션 환경:**
- Linux 서버에서 공식 Redis 사용 권장
- Windows 서버의 경우 Memurai Enterprise 사용

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

