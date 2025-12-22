# Uvicorn 실행 오류 해결 가이드

**프로젝트:** CareLink AI Service  
**작성일:** 2025년 11월

---

## 🔍 오류 분석

### 오류 1: Pydantic 경고 (Warning)

**오류 메시지:**
```
UserWarning: Field "model_path" has conflict with protected namespace "model_".
UserWarning: Field "model_version" has conflict with protected namespace "model_".
```

**원인:**
- Pydantic v2에서는 `model_`로 시작하는 필드명이 protected namespace로 간주됩니다.
- `model_path`와 `model_version` 필드가 이 규칙과 충돌합니다.
- 이는 경고일 뿐이며, 서비스는 정상적으로 실행됩니다.

**영향:**
- ⚠️ 경고 메시지만 출력됨
- ✅ 서비스는 정상 작동
- ⚠️ 향후 Pydantic 버전 업데이트 시 문제가 될 수 있음

**해결 방법:**

`app/config.py` 파일을 수정:

```python
from pydantic_settings import BaseSettings
from typing import Optional
from pydantic import ConfigDict


class Settings(BaseSettings):
    """애플리케이션 설정"""
    
    # Pydantic v2 설정: model_ 네임스페이스 보호 해제
    model_config = ConfigDict(
        protected_namespaces=('settings_',),  # model_ 제외
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )
    
    # 애플리케이션
    app_name: str = "CareLink AI Service"
    app_version: str = "1.0.0"
    debug: bool = False
    
    # 서버
    host: str = "0.0.0.0"
    port: int = 8000
    
    # 데이터베이스 (Supabase)
    database_url: Optional[str] = None
    supabase_url: Optional[str] = None
    supabase_key: Optional[str] = None
    
    # Redis (이벤트 버스)
    redis_url: str = "redis://localhost:6379"
    redis_db: int = 0
    
    # AI 모델
    model_path: str = "./models"
    lstm_model_path: str = "./models/location_pattern_lstm.pth"
    isolation_forest_model_path: str = "./models/wandering_anomaly_detector.pkl"
    model_version: str = "1.0.0"
    
    # 예측 설정
    sequence_length: int = 60
    feature_dim: int = 8
    prediction_timeout: float = 1.5
    
    # 로깅
    log_level: str = "INFO"
```

**또는 필드명 변경 (권장하지 않음):**

```python
# 필드명 변경 (기존 코드 수정 필요)
ai_model_path: str = "./models"
ai_model_version: str = "1.0.0"
```

---

### 오류 2: Redis 연결 실패 (Error)

**오류 메시지:**
```
ConnectionError: Error connecting to localhost:6379. 
Multiple exceptions: [Errno 10061] Connect call failed ('::1', 6379, 0, 0), 
[Errno 10061] Connect call failed ('127.0.0.1', 6379).
```

**원인:**
- Redis 서버가 실행되지 않았거나 접근할 수 없습니다.
- Windows에서 `Errno 10061`은 "연결 거부됨"을 의미합니다.
- 이벤트 구독자 서비스가 Redis 연결에 실패했습니다.

**영향:**
- ⚠️ 이벤트 구독 기능이 작동하지 않음
- ✅ API 서버는 정상 작동 (예측 API는 사용 가능)
- ⚠️ 실시간 위치 데이터 이벤트 처리 불가

**해결 방법:**

#### 방법 1: Docker로 Redis 실행 (권장)

```powershell
# Docker로 Redis 실행
docker run -d -p 6379:6379 --name redis redis:alpine

# Redis 연결 확인
docker exec -it redis redis-cli ping
# 응답: PONG
```

#### 방법 2: WSL2에서 Redis 실행

```powershell
# WSL2 접속
wsl

# Redis 설치 (Ubuntu/Debian)
sudo apt-get update
sudo apt-get install redis-server

# Redis 시작
sudo service redis-server start

# Redis 연결 확인
redis-cli ping
# 응답: PONG
```

#### 방법 3: Windows용 Redis 설치

**옵션 A: Memurai (Redis 호환)**

1. [Memurai 다운로드](https://www.memurai.com/)
2. 설치 후 서비스 시작
3. 기본 포트: 6379

**옵션 B: Chocolatey 사용**

**⚠️ 주의: 관리자 권한이 필요합니다.**

**상세 가이드:** [Chocolatey Redis 설치 가이드](./CHOCOLATEY_REDIS_INSTALL.md) 참조

**빠른 설치:**

1. **관리자 권한으로 PowerShell 실행:**
   - 시작 메뉴에서 "PowerShell" 검색
   - "Windows PowerShell" 우클릭 → "관리자 권한으로 실행"

2. **Chocolatey 설치 (없는 경우):**
   ```powershell
   Set-ExecutionPolicy Bypass -Scope Process -Force
   [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
   iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
   ```

3. **Redis 설치:**
   ```powershell
   choco install redis-64 -y
   ```

4. **Redis 시작:**
   ```powershell
   # 새 PowerShell 창에서 (일반 권한으로도 가능)
   redis-server
   
   # 또는 서비스로 시작 (관리자 권한 필요)
   # Redis는 Windows 서비스로 자동 설치됨
   ```

5. **Redis 연결 확인:**
   ```powershell
   redis-cli ping
   # 응답: PONG
   ```

**Chocolatey 설치 확인:**
```powershell
# Chocolatey 버전 확인
choco --version

# PATH에 등록되지 않은 경우
& "C:\ProgramData\chocolatey\bin\choco.exe" --version
```

#### 방법 4: 수동 설치 (Chocolatey 없이)

**📖 상세 가이드:** [Redis 수동 설치 가이드](./MANUAL_REDIS_INSTALL.md) 참조

다음 방법들을 사용할 수 있습니다:
- **Memurai:** Windows 네이티브 Redis 호환 서버 (가장 쉬움, 권장)
- **WSL2:** Linux 환경에서 Redis 실행
- **Docker:** 컨테이너로 Redis 실행
- **GitHub 포트:** Windows용 Redis 직접 다운로드

#### 방법 5: Redis 없이 실행 (개발/테스트용)

이벤트 구독 기능을 선택적으로 비활성화:

`app/main.py` 수정:

```python
async def lifespan(app: FastAPI):
    """애플리케이션 생명주기 관리"""
    # 시작
    logger.info("Starting CareLink AI Service", version="1.0.0")
    
    try:
        # Redis 연결 시도 (실패해도 계속 진행)
        try:
            await start_event_subscriber()
        except Exception as e:
            logger.warning("Event subscriber not available", error=str(e))
            logger.info("API service will continue without event subscription")
    except Exception as e:
        logger.error("Failed to start services", error=str(e))
        # 서비스는 계속 실행 (API만 사용)
    
    yield
    
    # 종료
    await stop_event_subscriber()
    logger.info("Shutting down CareLink AI Service")
```

---

## ✅ 해결 체크리스트

### Pydantic 경고 해결

- [ ] `app/config.py`에서 `model_config` 설정 추가
- [ ] 또는 필드명 변경 (`model_path` → `ai_model_path` 등)
- [ ] 서비스 재시작 후 경고 메시지 확인

### Redis 연결 해결

- [ ] Redis 서버 실행 확인
  - [ ] Docker: `docker ps | grep redis`
  - [ ] WSL2: `wsl redis-cli ping`
  - [ ] Windows: `redis-cli.exe ping`
- [ ] Redis 포트 확인 (기본: 6379)
- [ ] 방화벽 설정 확인
- [ ] `.env` 파일의 `REDIS_URL` 확인

---

## 🔧 빠른 해결 방법

### 1단계: Pydantic 경고 해결

```python
# app/config.py 수정
class Settings(BaseSettings):
    model_config = ConfigDict(
        protected_namespaces=('settings_',),
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )
    # ... 나머지 코드
```

### 2단계: Redis 실행

```powershell
# Docker 사용 (가장 간단)
docker run -d -p 6379:6379 --name redis redis:alpine

# 확인
docker exec -it redis redis-cli ping
```

### 3단계: 서비스 재시작

```powershell
# Conda 환경 활성화
conda activate CareLink

# 서비스 실행
cd carelink\carelink-ai-service
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

---

## 📊 오류 심각도

| 오류 | 심각도 | 영향 | 우선순위 |
|------|--------|------|----------|
| Pydantic 경고 | 낮음 | 경고 메시지만 출력 | 낮음 |
| Redis 연결 실패 | 중간 | 이벤트 구독 불가, API는 정상 | 중간 |

---

## 🚨 주의사항

1. **Redis 없이도 API는 작동합니다**
   - 예측 API (`/api/v1/predict`)는 정상 작동
   - 이벤트 기반 실시간 처리만 불가

2. **Pydantic 경고는 무시 가능**
   - 서비스 기능에는 영향 없음
   - 하지만 코드 품질을 위해 수정 권장

3. **프로덕션 환경**
   - Redis는 필수 (이벤트 버스)
   - Docker Compose 사용 권장

---

## 📚 참고 자료

- [Pydantic v2 Protected Namespaces](https://docs.pydantic.dev/2.0/usage/model_config/#protected-namespaces)
- [Redis Windows 설치 가이드](https://redis.io/docs/getting-started/installation/)
- [Docker Redis 이미지](https://hub.docker.com/_/redis)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

