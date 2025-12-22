"""
단위 테스트 실행 스크립트 (conftest.py 의존성 없이)
"""
import sys
import subprocess
from pathlib import Path

def main():
    """단위 테스트 실행"""
    project_root = Path(__file__).parent.parent
    
    # 단위 테스트만 실행 (conftest.py 제외)
    test_files = [
        "tests/unit/test_preprocessing.py",
        "tests/unit/test_lstm_model.py",
        "tests/unit/test_isolation_forest.py",
    ]
    
    results = []
    
    for test_file in test_files:
        test_path = project_root / test_file
        if test_path.exists():
            print(f"\n[실행] {test_file}")
            try:
                result = subprocess.run(
                    [sys.executable, "-m", "pytest", str(test_path), "-v", "--tb=short"],
                    cwd=str(project_root),
                    capture_output=True,
                    text=True,
                    encoding='utf-8'
                )
                print(result.stdout)
                if result.stderr:
                    print(result.stderr, file=sys.stderr)
                results.append((test_file, result.returncode == 0))
            except Exception as e:
                print(f"[오류] {test_file} 실행 실패: {e}")
                results.append((test_file, False))
        else:
            print(f"[경고] {test_file} 파일을 찾을 수 없습니다.")
            results.append((test_file, None))
    
    # 결과 요약
    print("\n" + "="*60)
    print("[테스트 결과 요약]")
    print("="*60)
    
    passed = sum(1 for _, r in results if r is True)
    failed = sum(1 for _, r in results if r is False)
    skipped = sum(1 for _, r in results if r is None)
    
    for test_file, result in results:
        if result is True:
            status = "✅ 통과"
        elif result is False:
            status = "❌ 실패"
        else:
            status = "⏭️  건너뜀"
        print(f"  {status}: {test_file}")
    
    print(f"\n총 {len(results)}개 테스트: {passed}개 통과, {failed}개 실패, {skipped}개 건너뜀")
    
    return 0 if failed == 0 else 1

if __name__ == "__main__":
    sys.exit(main())

