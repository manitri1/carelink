# Docker 문제 해결 가이드

## 🔴 오류: "unable to get image 'redis:7-alpine': request returned 500 Internal Server Error"

### 오류 원인

이 오류는 Docker Desktop의 API 버전 호환성 문제나 Docker 데몬 연결 문제로 발생합니다.

**주요 원인:**
1. Docker Desktop이 완전히 시작되지 않음
2. Docker 데몬 API 버전 불일치
3. Docker Desktop 업데이트 필요
4. Docker Desktop 재시작 필요

### 해결 방법

#### 방법 1: Docker Desktop 재시작 (가장 일반적)

1. **Docker Desktop 완전 종료**
   ```powershell
   # Docker Desktop 프로세스 확인
   Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
   
   # Docker Desktop 종료
   Stop-Process -Name "Docker Desktop" -Force -ErrorAction SilentlyContinue
   ```

2. **Docker Desktop 재시작**
   - Docker Desktop을 수동으로 시작
   - 완전히 시작될 때까지 대기 (시스템 트레이 아이콘이 안정될 때까지)

3. **Docker 상태 확인**
   ```powershell
   docker ps
   ```

4. **Redis 다시 시작**
   ```powershell
   cd carelink
   docker-compose up -d redis
   ```

#### 방법 2: Docker Desktop 설정 확인

1. **Docker Desktop 열기**
2. **Settings → General** 확인:
   - "Use the WSL 2 based engine" 활성화 확인
   - "Start Docker Desktop when you log in" 확인

3. **Settings → Resources** 확인:
   - 충분한 메모리 할당 (최소 2GB 권장)
   - 충분한 디스크 공간 확인

#### 방법 3: Docker 데몬 재시작

```powershell
# Docker Desktop에서 직접 재시작
# 또는 PowerShell에서:
Restart-Service docker
```

#### 방법 4: Docker 이미지 수동 다운로드

```powershell
# Redis 이미지 직접 다운로드
docker pull redis:7-alpine

# 다운로드 확인
docker images | Select-String "redis"

# Docker Compose 다시 실행
cd carelink
docker-compose up -d redis
```

#### 방법 5: Docker Desktop 업데이트

1. **Docker Desktop 버전 확인**
   ```powershell
   docker --version
   docker-compose --version
   ```

2. **최신 버전으로 업데이트**
   - [Docker Desktop 다운로드](https://www.docker.com/products/docker-desktop)
   - 기존 버전 제거 후 새 버전 설치

#### 방법 6: WSL 2 확인 (Windows)

```powershell
# WSL 2 버전 확인
wsl --list --verbose

# WSL 2 업데이트
wsl --update
```

### 단계별 진단

#### 1단계: Docker 데몬 연결 확인

```powershell
# Docker 데몬 연결 테스트
docker ps

# 오류가 발생하면 Docker Desktop이 실행 중인지 확인
Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
```

#### 2단계: Docker API 버전 확인

```powershell
# Docker 정보 확인
docker info

# Docker 버전 확인
docker version
```

#### 3단계: 네트워크 연결 확인

```powershell
# Docker 네트워크 확인
docker network ls

# Docker Compose 네트워크 확인
cd carelink
docker-compose config
```

### 대안: 다른 Redis 이미지 사용

Docker Compose 파일에서 Redis 이미지를 변경할 수 있습니다:

```yaml
# docker-compose.yml
services:
  redis:
    image: redis:7  # alpine 대신 일반 버전 사용
    # 또는
    image: redis:latest  # 최신 버전 사용
```

### 예방 방법

1. **Docker Desktop 자동 시작 설정**
   - Settings → General → "Start Docker Desktop when you log in"

2. **정기적인 Docker Desktop 업데이트**
   - 최신 버전 유지

3. **충분한 시스템 리소스 할당**
   - 메모리: 최소 2GB
   - CPU: 최소 2 코어

### 추가 확인 사항

#### Docker Desktop 로그 확인

```powershell
# Docker Desktop 로그 위치
# Windows: %LOCALAPPDATA%\Docker\log.txt
Get-Content "$env:LOCALAPPDATA\Docker\log.txt" -Tail 50
```

#### 포트 충돌 확인

```powershell
# 6379 포트 사용 확인
netstat -ano | findstr :6379
```

#### Docker Compose 파일 검증

```powershell
cd carelink
docker-compose config
```

### 빠른 해결 체크리스트

- [ ] Docker Desktop이 실행 중인지 확인
- [ ] Docker Desktop 재시작
- [ ] `docker ps` 명령어로 연결 확인
- [ ] Docker Desktop 업데이트 확인
- [ ] WSL 2 업데이트 (Windows)
- [ ] 시스템 리소스 확인
- [ ] Redis 이미지 수동 다운로드 시도

### 여전히 문제가 발생하는 경우

1. **Docker Desktop 완전 제거 후 재설치**
2. **Windows 재시작**
3. **다른 Redis 이미지 버전 사용**
4. **로컬 Redis 설치 고려** (Docker 대신)

## 🔗 관련 문서

- [Redis 설정 가이드](./REDIS_SETUP_GUIDE.md)
- [통합 체크리스트](./INTEGRATION_CHECKLIST.md)
- [Docker 공식 문서](https://docs.docker.com/)
