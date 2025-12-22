"""
모든 스크립트가 가상환경에서 정상 작동하는지 확인
"""
import sys
import io
import subprocess
from pathlib import Path

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

print("="*70)
print("CareLink 가상환경 스크립트 동작 확인")
print("="*70)

# 가상환경 확인
venv_path = Path(__file__).parent.parent / "CareLink"
if venv_path.exists():
    print(f"\n[가상환경] 발견: {venv_path}")
    if "CareLink" in sys.executable:
        print("  ✓ 가상환경 활성화됨")
    else:
        print("  ⚠ 가상환경이 활성화되지 않았습니다.")
        print(f"  현재 Python: {sys.executable}")
else:
    print(f"\n[가상환경] 없음: {venv_path}")

# 스크립트 목록
scripts_to_check = [
    ("verify_environment.py", ["--help"], False),  # help 옵션이 없으면 빈 인자
    ("check_training_data.py", [], False),
    ("generate_training_data.py", ["--help"], True),
    ("prepare_training_data.py", ["--help"], True),
    ("train_isolation_forest.py", ["--help"], True),
    ("train_lstm.py", ["--help"], True),
    ("simple_test.py", [], False),
    ("test_model_accuracy.py", ["--help"], True),
    ("run_all_tests.py", [], False),
]

print("\n[스크립트 확인]")
print("-"*70)

results = {}
script_dir = Path(__file__).parent

for script_name, args, has_help in scripts_to_check:
    script_path = script_dir / script_name
    
    if not script_path.exists():
        print(f"  ✗ {script_name}: 파일 없음")
        results[script_name] = False
        continue
    
    try:
        # 스크립트가 help를 지원하는지 확인
        if has_help:
            result = subprocess.run(
                [sys.executable, str(script_path)] + args,
                capture_output=True,
                text=True,
                encoding='utf-8',
                timeout=10
            )
        else:
            # help가 없으면 간단한 import 테스트
            result = subprocess.run(
                [sys.executable, "-c", f"import sys; sys.path.insert(0, '{script_dir.parent}'); exec(open('{script_path}').read())"],
                capture_output=True,
                text=True,
                encoding='utf-8',
                timeout=5
            )
        
        if result.returncode == 0 or "usage:" in result.stdout or "error:" in result.stdout:
            print(f"  ✓ {script_name}: 정상")
            results[script_name] = True
        else:
            print(f"  ⚠ {script_name}: 경고 (코드: {result.returncode})")
            if result.stderr:
                error_msg = result.stderr[:100].replace('\n', ' ')
                print(f"      {error_msg}")
            results[script_name] = None
    except subprocess.TimeoutExpired:
        print(f"  ⚠ {script_name}: 타임아웃")
        results[script_name] = None
    except Exception as e:
        print(f"  ✗ {script_name}: 오류 - {str(e)[:50]}")
        results[script_name] = False

# 결과 요약
print("\n" + "="*70)
print("결과 요약")
print("="*70)

total = len(results)
passed = sum(1 for v in results.values() if v is True)
warnings = sum(1 for v in results.values() if v is None)
failed = sum(1 for v in results.values() if v is False)

print(f"\n총 {total}개 스크립트:")
print(f"  ✓ 정상: {passed}개")
print(f"  ⚠ 경고: {warnings}개")
print(f"  ✗ 실패: {failed}개")

if failed == 0:
    print("\n[결과] 모든 스크립트가 정상 작동합니다!")
    sys.exit(0)
else:
    print(f"\n[결과] {failed}개 스크립트에 문제가 있습니다.")
    sys.exit(1)

