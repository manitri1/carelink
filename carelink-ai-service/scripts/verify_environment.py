"""
가상환경 및 의존성 확인 스크립트
"""
import sys
import io
from pathlib import Path

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

print("="*70)
print("CareLink 가상환경 확인")
print("="*70)

# 1. Python 버전 확인
print(f"\n[1] Python 버전: {sys.version}")
print(f"    실행 경로: {sys.executable}")

# 2. 필수 패키지 확인
print("\n[2] 필수 패키지 확인")
required_packages = {
    "numpy": "NumPy",
    "pandas": "Pandas",
    "sklearn": "scikit-learn",
    "torch": "PyTorch",
    "structlog": "structlog",
    "pydantic": "Pydantic",
    "pydantic_settings": "Pydantic Settings",
}

installed = {}
missing = []

for module, name in required_packages.items():
    try:
        if module == "sklearn":
            import sklearn
            version = sklearn.__version__
        elif module == "pydantic_settings":
            import pydantic_settings
            version = pydantic_settings.__version__
        else:
            mod = __import__(module)
            version = getattr(mod, "__version__", "unknown")
        installed[name] = version
        print(f"    ✓ {name}: {version}")
    except ImportError:
        missing.append(name)
        print(f"    ✗ {name}: 설치되지 않음")

if missing:
    print(f"\n[경고] 다음 패키지가 설치되지 않았습니다: {', '.join(missing)}")
else:
    print("\n[완료] 모든 필수 패키지가 설치되어 있습니다.")

# 3. 프로젝트 구조 확인
print("\n[3] 프로젝트 구조 확인")
project_root = Path(__file__).parent.parent

required_dirs = [
    "app",
    "app/models",
    "app/services",
    "scripts",
    "data",
    "models",
]

for dir_name in required_dirs:
    dir_path = project_root / dir_name
    if dir_path.exists():
        print(f"    ✓ {dir_name}/")
    else:
        print(f"    ✗ {dir_name}/ (없음)")

# 4. 모델 파일 확인
print("\n[4] 모델 파일 확인")
models_dir = project_root / "models"

lstm_model = models_dir / "location_pattern_lstm.pth"
if_model = models_dir / "wandering_anomaly_detector.pkl"

if lstm_model.exists():
    size = lstm_model.stat().st_size / (1024 * 1024)
    print(f"    ✓ LSTM 모델: {lstm_model.name} ({size:.2f} MB)")
else:
    print(f"    ✗ LSTM 모델: 없음")

if if_model.exists():
    size = if_model.stat().st_size / 1024
    print(f"    ✓ Isolation Forest 모델: {if_model.name} ({size:.2f} KB)")
else:
    print(f"    ✗ Isolation Forest 모델: 없음")

# 5. 데이터 파일 확인
print("\n[5] 데이터 파일 확인")
data_dir = project_root / "data" / "processed"

for file_name in ["train.json", "val.json", "test.json"]:
    file_path = data_dir / file_name
    if file_path.exists():
        import json
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        print(f"    ✓ {file_name}: {len(data)}개 시퀀스")
    else:
        print(f"    ✗ {file_name}: 없음")

print("\n" + "="*70)
print("환경 확인 완료")
print("="*70)

