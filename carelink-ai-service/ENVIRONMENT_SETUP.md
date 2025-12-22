# CareLink 가상환경 설정 및 확인 가이드

**작성일:** 2025-11-17

---

## 📋 목차

1. [가상환경 확인](#1-가상환경-확인)
2. [가상환경 활성화](#2-가상환경-활성화)
3. [환경 확인 스크립트](#3-환경-확인-스크립트)
4. [문제 해결](#4-문제-해결)

---

## 1. 가상환경 확인

### 가상환경 위치

```
carelink-ai-service/
└── venv/          # 가상환경 디렉토리
```

### 가상환경 존재 확인

**Windows (PowerShell):**
```powershell
Test-Path E:\work\Projects\CareLink\carelink\carelink-ai-service\venv
```

**한 줄 명령어:**
```powershell
Test-Path E:\work\Projects\CareLink\carelink\carelink-ai-service\venv
```

**Linux/Mac (Bash):**
```bash
test -d /path/to/carelink-ai-service/venv && echo "존재" || echo "없음"
```

---

## 2. 가상환경 활성화

### Windows (PowerShell)

**기본 방법:**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
venv\Scripts\activate
```

**한 줄 명령어:**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; venv\Scripts\activate
```

**실행 정책 문제 시:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; venv\Scripts\activate
```

**한 줄 명령어:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser; cd E:\work\Projects\CareLink\carelink\carelink-ai-service; venv\Scripts\activate
```

### Windows (CMD)

**기본 방법:**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
venv\Scripts\activate.bat
```

**한 줄 명령어:**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && venv\Scripts\activate.bat
```

### Linux/Mac (Bash)

**기본 방법:**
```bash
cd /path/to/carelink-ai-service
source venv/bin/activate
```

**한 줄 명령어:**
```bash
cd /path/to/carelink-ai-service && source venv/bin/activate
```

### 활성화 확인

**Python 경로 확인:**
```bash
python -c "import sys; print('Python:', sys.executable)"
```

**한 줄 명령어:**
```bash
python -c "import sys; print('Python:', sys.executable)"
```

**가상환경 활성화 확인:**
- 가상환경이 활성화되면 프롬프트에 `(venv)` 또는 경로가 표시됩니다.
- Python 실행 경로에 `venv` 또는 `CareLink`가 포함되어야 합니다.

---

## 3. 환경 확인 스크립트

### 실행

```bash
python scripts/verify_environment.py
```

**한 줄 명령어:**
```bash
python scripts/verify_environment.py
```

### 확인 항목

1. **Python 버전**: 3.12+
2. **필수 패키지**:
   - NumPy
   - Pandas
   - scikit-learn
   - PyTorch (선택적, DLL 문제 가능)
   - structlog
   - Pydantic
   - Pydantic Settings
3. **프로젝트 구조**: app/, scripts/, data/, models/
4. **모델 파일**: LSTM, Isolation Forest
5. **데이터 파일**: train.json, val.json, test.json

---

## 4. 문제 해결

### 4.1 가상환경이 없는 경우

**가상환경 생성:**
```bash
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
python -m venv venv
```

**한 줄 명령어:**
```bash
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && python -m venv venv
```

**패키지 설치:**
```bash
venv\Scripts\activate
pip install -r requirements.txt
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; python -m venv venv; venv\Scripts\activate; pip install -r requirements.txt
```

### 4.2 PowerShell 실행 정책 문제

**증상:** `cannot be loaded because running scripts is disabled on this system`

**해결:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**한 줄 명령어:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 4.3 가상환경이 활성화되지 않는 경우

**수동 활성화:**
```powershell
$env:VIRTUAL_ENV = "E:\work\Projects\CareLink\carelink\carelink-ai-service\venv"
$env:PATH = "$env:VIRTUAL_ENV\Scripts;$env:PATH"
```

**한 줄 명령어:**
```powershell
$env:VIRTUAL_ENV = "E:\work\Projects\CareLink\carelink\carelink-ai-service\venv"; $env:PATH = "$env:VIRTUAL_ENV\Scripts;$env:PATH"
```

---

## 빠른 참조

### 가상환경 활성화 (한 줄)

**PowerShell:**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; venv\Scripts\activate
```

**CMD:**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && venv\Scripts\activate.bat
```

**Bash:**
```bash
cd /path/to/carelink-ai-service && source venv/bin/activate
```

### 환경 확인 (한 줄)

```bash
python scripts/verify_environment.py
```

---

**마지막 업데이트:** 2025-11-17


