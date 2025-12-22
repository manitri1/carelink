# CareLink AI Service 빠른 시작 가이드

**가상환경:** CareLink  
**Python 버전:** 3.12+  
**작성일:** 2025-11-17

---

## 📋 목차

0. [가상환경 생성](#0-가상환경-생성)
1. [환경 확인](#1-환경-확인)
2. [데이터 준비](#2-데이터-준비)
3. [모델 학습](#3-모델-학습)
4. [모델 테스트](#4-모델-테스트)
5. [모델 평가](#5-모델-평가)

---

## 0. 가상환경 생성

### 가상환경이 없는 경우

**Windows (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
python -m venv CareLink
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; python -m venv CareLink
```

**Windows (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
python -m venv CareLink
```

**한 줄 명령어 (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && python -m venv CareLink
```

**Linux/Mac (Bash):**
```bash
cd /path/to/carelink-ai-service
python3 -m venv CareLink
```

**한 줄 명령어 (Bash):**
```bash
cd /path/to/carelink-ai-service && python3 -m venv CareLink
```

### 가상환경 생성 후 패키지 설치

**Windows (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate
pip install -r requirements.txt
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; CareLink\Scripts\activate; pip install -r requirements.txt
```

**Windows (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate.bat
pip install -r requirements.txt
```

**한 줄 명령어 (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && CareLink\Scripts\activate.bat && pip install -r requirements.txt
```

**Linux/Mac (Bash):**
```bash
cd /path/to/carelink-ai-service
source CareLink/bin/activate
pip install -r requirements.txt
```

**한 줄 명령어 (Bash):**
```bash
cd /path/to/carelink-ai-service && source CareLink/bin/activate && pip install -r requirements.txt
```

### VS Code에서 인터프리터 선택

**방법 1: 명령 팔레트 사용**
1. VS Code에서 `Ctrl+Shift+P` (Windows/Linux) 또는 `Cmd+Shift+P` (Mac) 누르기
2. `Python: Select Interpreter` 입력
3. `CareLink` 가상환경 선택
   - 경로: `.\CareLink\Scripts\python.exe` (Windows)
   - 경로: `./CareLink/bin/python` (Linux/Mac)

**방법 2: 상태 표시줄에서 선택**
1. VS Code 하단 상태 표시줄의 Python 버전 클릭
2. `CareLink` 가상환경 선택

**방법 3: 설정 파일 생성 (자동 선택)**

`.vscode/settings.json` 파일 생성:

**Windows:**
```json
{
  "python.defaultInterpreterPath": "${workspaceFolder}\\CareLink\\Scripts\\python.exe",
  "python.terminal.activateEnvironment": true
}
```

**Linux/Mac:**
```json
{
  "python.defaultInterpreterPath": "${workspaceFolder}/CareLink/bin/python",
  "python.terminal.activateEnvironment": true
}
```

**한 줄 명령어로 설정 파일 생성 (Windows PowerShell):**
```powershell
New-Item -ItemType Directory -Force -Path .vscode; @'
{
  "python.defaultInterpreterPath": "${workspaceFolder}\\CareLink\\Scripts\\python.exe",
  "python.terminal.activateEnvironment": true
}
'@ | Out-File -FilePath .vscode\settings.json -Encoding utf8
```

**한 줄 명령어로 설정 파일 생성 (Linux/Mac):**
```bash
mkdir -p .vscode && cat > .vscode/settings.json << 'EOF'
{
  "python.defaultInterpreterPath": "${workspaceFolder}/CareLink/bin/python",
  "python.terminal.activateEnvironment": true
}
EOF
```

---

## 1. 환경 확인

### 가상환경 활성화

**Windows (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; CareLink\Scripts\activate
```

**Windows (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate.bat
```

**한 줄 명령어 (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && CareLink\Scripts\activate.bat
```

**Linux/Mac (Bash):**
```bash
cd /path/to/carelink-ai-service && source CareLink/bin/activate
```

### 환경 확인 스크립트 실행

```bash
python scripts/verify_environment.py
```

**한 줄 명령어:**
```bash
python scripts/verify_environment.py
```

**확인 사항:**
- ✓ Python 버전: 3.12+
- ✓ 필수 패키지 설치 확인
- ✓ 프로젝트 구조 확인
- ✓ 모델 파일 확인
- ✓ 데이터 파일 확인

---

## 2. 데이터 준비

### 학습 데이터 생성

**모든 패턴 타입 생성:**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

**한 줄 명령어:**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

### 데이터 전처리 및 분할

```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --format json
```

**한 줄 명령어:**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --format json
```

### 생성된 데이터 확인

```bash
python scripts/check_training_data.py
```

**한 줄 명령어:**
```bash
python scripts/check_training_data.py
```

---

## 3. 모델 학습

### Isolation Forest 모델 학습

```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models
```

**한 줄 명령어:**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models
```

### LSTM 모델 학습

```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16
```

**한 줄 명령어:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16
```

---

## 4. 모델 테스트

### 간단한 통합 테스트

```bash
python scripts/simple_test.py
```

**한 줄 명령어:**
```bash
python scripts/simple_test.py
```

### 모델 정확도 테스트

```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**한 줄 명령어:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

### 전체 테스트 실행

```bash
python scripts/run_all_tests.py
```

**한 줄 명령어:**
```bash
python scripts/run_all_tests.py
```

---

## 5. 모델 평가

### 정확도 리포트 확인

**Windows PowerShell:**
```powershell
Get-Content results/accuracy_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
Get-Content results/accuracy_report.json
```

**Linux/Mac:**
```bash
cat results/accuracy_report.json
```

**한 줄 명령어 (Bash):**
```bash
cat results/accuracy_report.json
```

---

## 전체 워크플로우 (한 줄씩)

### 전체 프로세스 실행

```bash
# 0. 가상환경 생성 (없는 경우)
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && python -m venv CareLink

# 1. 가상환경 활성화
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && CareLink\Scripts\activate

# 2. 환경 확인
python scripts/verify_environment.py

# 3. 학습 데이터 생성
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train

# 4. 데이터 전처리
python scripts/prepare_training_data.py --input data/train --output data/processed --format json

# 5. Isolation Forest 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models

# 6. LSTM 학습 (선택적)
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16

# 7. 테스트 실행
python scripts/simple_test.py

# 8. 정확도 테스트
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest

# 9. 전체 테스트
python scripts/run_all_tests.py
```

---

## 문제 해결

### 가상환경이 인식되지 않는 경우

**VS Code에서 인터프리터 수동 선택:**
1. `Ctrl+Shift+P` → `Python: Select Interpreter`
2. `Enter interpreter path...` 선택
3. 다음 경로 입력:
   - Windows: `E:\work\Projects\CareLink\carelink\carelink-ai-service\CareLink\Scripts\python.exe`
   - Linux/Mac: `/path/to/carelink-ai-service/CareLink/bin/python`

**가상환경 재생성:**
```bash
# 기존 가상환경 삭제 후 재생성
rm -rf CareLink  # Linux/Mac
rmdir /s CareLink  # Windows CMD
Remove-Item -Recurse -Force CareLink  # Windows PowerShell

# 재생성
python -m venv CareLink
```

### NumPy 버전 호환성 문제

```bash
pip uninstall numpy scikit-learn -y && pip install "numpy<2.0" "scikit-learn>=1.3.0"
```

### PyTorch DLL 문제

**증상:**
```
OSError: [WinError 1114] DLL 초기화 루틴을 실행할 수 없습니다.
Error loading "...\torch\lib\c10.dll" or one of its dependencies.
```

**원인:**
1. Visual C++ Redistributable 누락 또는 버전 불일치
2. PyTorch 설치 손상
3. 가상환경 혼선 (venv와 CareLink 동시 활성화)

**해결 방법 1: 가상환경 정리 후 PyTorch 재설치**

**Windows (PowerShell):**
```powershell
# 1. 모든 가상환경 비활성화
deactivate

# 2. CareLink 가상환경만 활성화
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate

# 3. PyTorch 완전 제거 후 재설치
pip uninstall torch torchvision torchaudio -y
pip install torch --index-url https://download.pytorch.org/whl/cpu
```

**한 줄 명령어 (PowerShell):**
```powershell
deactivate; cd E:\work\Projects\CareLink\carelink\carelink-ai-service; CareLink\Scripts\activate; pip uninstall torch torchvision torchaudio -y; pip install torch --index-url https://download.pytorch.org/whl/cpu
```

**해결 방법 2: Visual C++ Redistributable 설치**

1. [Microsoft Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe) 다운로드 및 설치
2. 설치 후 컴퓨터 재시작
3. PyTorch 재설치

**해결 방법 3: CPU 전용 PyTorch 설치 (권장)**

```bash
# 기존 PyTorch 제거
pip uninstall torch torchvision torchaudio -y

# CPU 전용 버전 설치 (가장 안정적)
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu
```

**해결 방법 4: 가상환경 재생성**

```bash
# 기존 가상환경 삭제
Remove-Item -Recurse -Force CareLink  # PowerShell
# 또는
rmdir /s CareLink  # CMD

# 새로 생성
python -m venv CareLink
CareLink\Scripts\activate
pip install -r requirements.txt
```

### Conda libmamba-solver 오류

**증상:**
```
Error while loading conda entry point: conda-libmamba-solver 
(module 'libmambapy' has no attribute 'QueryFormat')
```

**원인:**
- `conda-libmamba-solver` 플러그인과 `libmambapy` 모듈 간 버전 호환성 문제
- conda 또는 libmamba-solver 버전 불일치

**해결 방법 1: libmamba-solver 재설치 (권장)**

**Windows (PowerShell):**
```powershell
# libmamba-solver 제거 후 재설치
conda remove conda-libmamba-solver -y
conda install conda-libmamba-solver -y
```

**한 줄 명령어:**
```powershell
conda remove conda-libmamba-solver -y; conda install conda-libmamba-solver -y
```

**해결 방법 2: Conda 업데이트**

```powershell
# Conda 전체 업데이트
conda update conda -y
conda update --all -y
```

**해결 방법 3: libmamba-solver 비활성화 (임시 해결)**

이 오류는 conda 기능에는 영향을 주지 않을 수 있습니다. 무시하고 사용해도 됩니다.

또는 기본 solver를 명시적으로 사용:

```powershell
# 기본 solver 사용 (libmamba-solver 사용 안 함)
conda install <package> --solver=classic
```

**해결 방법 4: Conda 재설치**

```powershell
# Anaconda 재설치 (최후의 수단)
# 1. Anaconda 제거
# 2. 최신 버전 다운로드: https://www.anaconda.com/download
# 3. 재설치
```

**참고:**
- 이 오류는 경고일 수 있으며, 실제 conda 명령어 실행에는 영향을 주지 않을 수 있습니다.
- `conda install`, `conda create` 등의 명령어가 정상 작동한다면 무시해도 됩니다.

### PyTorch ReduceLROnPlateau verbose 오류

**증상:**
```
TypeError: ReduceLROnPlateau.__init__() got an unexpected keyword argument 'verbose'
```

**원인:**
- PyTorch 2.0 이후 버전에서 `ReduceLROnPlateau`의 `verbose` 파라미터가 제거됨
- PyTorch 2.1.0을 사용 중인데 코드에서 `verbose=True`를 사용하고 있음

**해결 방법:**

`train_lstm.py` 파일에서 `verbose=True` 파라미터를 제거:

**수정 전:**
```python
scheduler = optim.lr_scheduler.ReduceLROnPlateau(
    optimizer, mode='min', factor=0.5, patience=5, verbose=True
)
```

**수정 후:**
```python
scheduler = optim.lr_scheduler.ReduceLROnPlateau(
    optimizer, mode='min', factor=0.5, patience=5
)
```

**참고:**
- PyTorch 2.0+ 버전에서는 `verbose` 파라미터가 deprecated되어 제거되었습니다.
- 학습률 변경은 자동으로 로그에 기록되므로 `verbose` 파라미터가 없어도 문제없습니다.
- 이미 `train_lstm.py` 파일이 수정되었습니다.

### 패키지 누락

```bash
pip install fastapi uvicorn structlog pydantic pydantic-settings pytest pytest-asyncio httpx
```

---

## 관련 문서

- [단계별 실행 가이드](./STEP_BY_STEP_GUIDE.md) - 상세한 단계별 가이드
- [모델 학습 가이드](../doc/model/TRAINING_GUIDE.md)
- [모델 테스트 가이드](../doc/model/TESTING_GUIDE.md)
- [모델 평가 가이드](../doc/model/EVALUATION_GUIDE.md)

---

**마지막 업데이트:** 2025-11-17
