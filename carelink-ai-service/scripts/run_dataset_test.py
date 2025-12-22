"""
테스트 데이터셋을 사용하여 API 테스트 실행 및 결과 정리

사용 방법:
1. 서버 실행: uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
2. 이 스크립트 실행: python scripts/run_dataset_test.py
"""
import json
import time
import statistics
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Any
from collections import defaultdict

try:
    import requests
except ImportError:
    print("❌ requests 라이브러리가 설치되지 않았습니다.")
    print("설치: pip install requests")
    exit(1)

# 테스트 데이터 경로
TEST_DATA_DIR = Path(__file__).parent.parent / "tests" / "data"
NORMAL_PATTERNS = TEST_DATA_DIR / "normal_patterns.json"
ANOMALY_PATTERNS = TEST_DATA_DIR / "anomaly_patterns.json"
EDGE_CASES = TEST_DATA_DIR / "edge_cases.json"

# API 엔드포인트
API_BASE_URL = "http://localhost:8000"
PREDICT_ENDPOINT = f"{API_BASE_URL}/api/v1/predict"


class TestResult:
    """테스트 결과 클래스"""
    def __init__(self):
        self.total_tests = 0
        self.successful_tests = 0
        self.failed_tests = 0
        self.results = []
        self.error_messages = []
        self.risk_scores = []
        self.response_times = []
        self.risk_level_distribution = defaultdict(int)
        self.anomaly_detection = {"true": 0, "false": 0}
    
    def add_result(self, result: Dict[str, Any]):
        """테스트 결과 추가"""
        self.results.append(result)
        self.total_tests += 1
        
        if result["success"]:
            self.successful_tests += 1
            if "prediction" in result:
                pred = result["prediction"]
                self.risk_scores.append(pred.get("riskScore", 0))
                self.risk_level_distribution[pred.get("riskLevel", "unknown")] += 1
                self.anomaly_detection["true" if pred.get("isAnomaly", False) else "false"] += 1
        else:
            self.failed_tests += 1
            if "error" in result:
                self.error_messages.append(result["error"])
        
        if "response_time" in result:
            self.response_times.append(result["response_time"])
    
    def get_statistics(self) -> Dict[str, Any]:
        """통계 정보 반환"""
        stats = {
            "total_tests": self.total_tests,
            "successful_tests": self.successful_tests,
            "failed_tests": self.failed_tests,
            "success_rate": (self.successful_tests / self.total_tests * 100) if self.total_tests > 0 else 0,
        }
        
        if self.risk_scores:
            stats["risk_score"] = {
                "mean": statistics.mean(self.risk_scores),
                "median": statistics.median(self.risk_scores),
                "min": min(self.risk_scores),
                "max": max(self.risk_scores),
                "stdev": statistics.stdev(self.risk_scores) if len(self.risk_scores) > 1 else 0,
            }
        
        if self.response_times:
            stats["response_time"] = {
                "mean": statistics.mean(self.response_times),
                "median": statistics.median(self.response_times),
                "min": min(self.response_times),
                "max": max(self.response_times),
            }
        
        stats["risk_level_distribution"] = dict(self.risk_level_distribution)
        stats["anomaly_detection"] = dict(self.anomaly_detection)
        
        return stats


def test_api_call(data: Dict[str, Any], timeout: int = 5) -> Dict[str, Any]:
    """API 호출 테스트"""
    start_time = time.time()
    
    try:
        response = requests.post(
            PREDICT_ENDPOINT,
            json=data,
            headers={"Content-Type": "application/json"},
            timeout=timeout
        )
        
        response_time = time.time() - start_time
        
        if response.status_code == 200:
            result = response.json()
            result["response_time"] = response_time
            result["status_code"] = response.status_code
            return result
        else:
            return {
                "success": False,
                "status_code": response.status_code,
                "error": response.text,
                "response_time": response_time,
            }
    
    except requests.exceptions.ConnectionError:
        return {
            "success": False,
            "error": "서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.",
            "response_time": time.time() - start_time,
        }
    except requests.exceptions.Timeout:
        return {
            "success": False,
            "error": "요청 시간 초과",
            "response_time": timeout,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "response_time": time.time() - start_time,
        }


def test_dataset(file_path: Path, dataset_name: str, sample_size: int = None) -> TestResult:
    """데이터셋 테스트"""
    print(f"\n{'='*60}")
    print(f"테스트 데이터셋: {dataset_name}")
    print(f"{'='*60}")
    
    if not file_path.exists():
        print(f"⚠️  파일을 찾을 수 없습니다: {file_path}")
        return TestResult()
    
    # 데이터 로드
    print(f"📂 데이터 로드 중: {file_path}")
    with open(file_path, "r", encoding="utf-8") as f:
        test_data = json.load(f)
    
    total_samples = len(test_data)
    print(f"📊 전체 샘플 수: {total_samples}")
    
    # 샘플 크기 제한
    if sample_size and sample_size < total_samples:
        test_data = test_data[:sample_size]
        print(f"📝 테스트 샘플 수: {len(test_data)} (제한: {sample_size})")
    
    # 테스트 실행
    result = TestResult()
    
    for i, data in enumerate(test_data, 1):
        patient_id = data.get("patientId", f"unknown-{i}")
        print(f"  [{i}/{len(test_data)}] 테스트 중: {patient_id}", end=" ... ")
        
        test_result = test_api_call(data)
        result.add_result(test_result)
        
        if test_result.get("success"):
            if "prediction" in test_result:
                pred = test_result["prediction"]
                risk_score = pred.get("riskScore", 0)
                risk_level = pred.get("riskLevel", "unknown")
                is_anomaly = pred.get("isAnomaly", False)
                print(f"✓ (riskScore: {risk_score:.3f}, level: {risk_level}, anomaly: {is_anomaly})")
            else:
                print("✓")
        else:
            error = test_result.get("error", "Unknown error")
            print(f"✗ {error[:50]}")
        
        # 진행 상황 표시 (10개마다)
        if i % 10 == 0:
            print(f"    진행률: {i}/{len(test_data)} ({i/len(test_data)*100:.1f}%)")
    
    return result


def generate_report(
    normal_result: TestResult,
    anomaly_result: TestResult,
    edge_result: TestResult,
    output_file: Path = None
) -> str:
    """테스트 결과 리포트 생성"""
    report = []
    report.append("=" * 80)
    report.append("CareLink AI Service - 테스트 데이터셋 테스트 결과 리포트")
    report.append("=" * 80)
    report.append(f"생성 일시: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    report.append("")
    
    # 전체 요약
    report.append("## 📊 전체 요약")
    report.append("")
    total_tests = normal_result.total_tests + anomaly_result.total_tests + edge_result.total_tests
    total_success = normal_result.successful_tests + anomaly_result.successful_tests + edge_result.successful_tests
    report.append(f"- 전체 테스트 수: {total_tests}")
    report.append(f"- 성공한 테스트: {total_success}")
    report.append(f"- 실패한 테스트: {total_tests - total_success}")
    report.append(f"- 성공률: {total_success/total_tests*100:.2f}%" if total_tests > 0 else "- 성공률: N/A")
    report.append("")
    
    # 정상 패턴 테스트 결과
    report.append("## ✅ 정상 패턴 테스트 결과")
    report.append("")
    normal_stats = normal_result.get_statistics()
    report.append(f"- 테스트 수: {normal_stats['total_tests']}")
    report.append(f"- 성공: {normal_stats['successful_tests']}")
    report.append(f"- 실패: {normal_stats['failed_tests']}")
    report.append(f"- 성공률: {normal_stats['success_rate']:.2f}%")
    report.append("")
    
    if normal_stats.get("risk_score"):
        rs = normal_stats["risk_score"]
        report.append("### 위험 점수 통계")
        report.append(f"- 평균: {rs['mean']:.3f}")
        report.append(f"- 중앙값: {rs['median']:.3f}")
        report.append(f"- 최소값: {rs['min']:.3f}")
        report.append(f"- 최대값: {rs['max']:.3f}")
        report.append(f"- 표준 편차: {rs['stdev']:.3f}")
        report.append("")
    
    if normal_stats.get("risk_level_distribution"):
        report.append("### 위험 레벨 분포")
        for level, count in sorted(normal_stats["risk_level_distribution"].items()):
            percentage = count / normal_stats['total_tests'] * 100
            report.append(f"- {level}: {count}개 ({percentage:.1f}%)")
        report.append("")
    
    if normal_stats.get("anomaly_detection"):
        ad = normal_stats["anomaly_detection"]
        report.append("### 이상 패턴 감지")
        report.append(f"- 정상으로 분류: {ad.get('false', 0)}개")
        report.append(f"- 이상으로 분류: {ad.get('true', 0)}개")
        report.append("")
    
    if normal_stats.get("response_time"):
        rt = normal_stats["response_time"]
        report.append("### 응답 시간")
        report.append(f"- 평균: {rt['mean']:.3f}초")
        report.append(f"- 중앙값: {rt['median']:.3f}초")
        report.append(f"- 최소: {rt['min']:.3f}초")
        report.append(f"- 최대: {rt['max']:.3f}초")
        report.append("")
    
    # 비정상 패턴 테스트 결과
    report.append("## ⚠️ 비정상 패턴 테스트 결과")
    report.append("")
    anomaly_stats = anomaly_result.get_statistics()
    report.append(f"- 테스트 수: {anomaly_stats['total_tests']}")
    report.append(f"- 성공: {anomaly_stats['successful_tests']}")
    report.append(f"- 실패: {anomaly_stats['failed_tests']}")
    report.append(f"- 성공률: {anomaly_stats['success_rate']:.2f}%")
    report.append("")
    
    if anomaly_stats.get("risk_score"):
        rs = anomaly_stats["risk_score"]
        report.append("### 위험 점수 통계")
        report.append(f"- 평균: {rs['mean']:.3f}")
        report.append(f"- 중앙값: {rs['median']:.3f}")
        report.append(f"- 최소값: {rs['min']:.3f}")
        report.append(f"- 최대값: {rs['max']:.3f}")
        report.append(f"- 표준 편차: {rs['stdev']:.3f}")
        report.append("")
    
    if anomaly_stats.get("risk_level_distribution"):
        report.append("### 위험 레벨 분포")
        for level, count in sorted(anomaly_stats["risk_level_distribution"].items()):
            percentage = count / anomaly_stats['total_tests'] * 100
            report.append(f"- {level}: {count}개 ({percentage:.1f}%)")
        report.append("")
    
    if anomaly_stats.get("anomaly_detection"):
        ad = anomaly_stats["anomaly_detection"]
        report.append("### 이상 패턴 감지")
        report.append(f"- 정상으로 분류: {ad.get('false', 0)}개")
        report.append(f"- 이상으로 분류: {ad.get('true', 0)}개")
        report.append("")
    
    # 엣지 케이스 테스트 결과
    report.append("## 🔍 엣지 케이스 테스트 결과")
    report.append("")
    edge_stats = edge_result.get_statistics()
    report.append(f"- 테스트 수: {edge_stats['total_tests']}")
    report.append(f"- 성공: {edge_stats['successful_tests']}")
    report.append(f"- 실패: {edge_stats['failed_tests']}")
    report.append(f"- 성공률: {edge_stats['success_rate']:.2f}%")
    report.append("")
    
    if edge_result.error_messages:
        report.append("### 에러 메시지 (최대 10개)")
        for i, error in enumerate(edge_result.error_messages[:10], 1):
            report.append(f"{i}. {error[:100]}")
        report.append("")
    
    # 분석 및 평가
    report.append("## 📈 분석 및 평가")
    report.append("")
    
    # 정상 패턴 평가
    if normal_stats.get("risk_score"):
        normal_mean = normal_stats["risk_score"]["mean"]
        if normal_mean <= 0.3:
            report.append("✅ 정상 패턴: 평균 위험 점수가 낮아 정상적으로 분류되고 있습니다.")
        elif normal_mean <= 0.5:
            report.append("⚠️ 정상 패턴: 평균 위험 점수가 중간 수준입니다. 모델 튜닝을 고려해보세요.")
        else:
            report.append("❌ 정상 패턴: 평균 위험 점수가 높아 오분류 가능성이 있습니다.")
        report.append("")
    
    # 비정상 패턴 평가
    if anomaly_stats.get("risk_score"):
        anomaly_mean = anomaly_stats["risk_score"]["mean"]
        if anomaly_mean >= 0.6:
            report.append("✅ 비정상 패턴: 평균 위험 점수가 높아 이상 패턴을 잘 감지하고 있습니다.")
        elif anomaly_mean >= 0.4:
            report.append("⚠️ 비정상 패턴: 평균 위험 점수가 중간 수준입니다. 모델 개선이 필요할 수 있습니다.")
        else:
            report.append("❌ 비정상 패턴: 평균 위험 점수가 낮아 이상 패턴을 제대로 감지하지 못하고 있습니다.")
        report.append("")
    
    # 성능 평가
    all_response_times = []
    if normal_stats.get("response_time"):
        all_response_times.extend(normal_result.response_times)
    if anomaly_stats.get("response_time"):
        all_response_times.extend(anomaly_result.response_times)
    
    if all_response_times:
        avg_response_time = statistics.mean(all_response_times)
        if avg_response_time <= 1.5:
            report.append(f"✅ 응답 시간: 평균 {avg_response_time:.3f}초로 목표(1.5초)를 만족합니다.")
        else:
            report.append(f"⚠️ 응답 시간: 평균 {avg_response_time:.3f}초로 목표(1.5초)를 초과합니다.")
        report.append("")
    
    report.append("=" * 80)
    
    report_text = "\n".join(report)
    
    # 파일로 저장
    if output_file:
        output_file.parent.mkdir(parents=True, exist_ok=True)
        with open(output_file, "w", encoding="utf-8") as f:
            f.write(report_text)
        print(f"\n📄 리포트 저장: {output_file}")
    
    return report_text


def main():
    """메인 함수"""
    print("=" * 80)
    print("CareLink AI Service - 테스트 데이터셋 테스트")
    print("=" * 80)
    
    # 서버 연결 확인
    print("\n🔍 서버 연결 확인 중...")
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=2)
        if response.status_code == 200:
            print("✅ 서버가 실행 중입니다.")
        else:
            print(f"⚠️ 서버 응답 코드: {response.status_code}")
    except Exception as e:
        print(f"❌ 서버에 연결할 수 없습니다: {e}")
        print("서버를 먼저 실행하세요: uvicorn app.main:app --reload")
        return
    
    # 테스트 실행
    # 샘플 크기 제한 (전체 테스트는 시간이 오래 걸릴 수 있음)
    SAMPLE_SIZE = 20  # 각 데이터셋에서 20개씩만 테스트
    
    normal_result = test_dataset(NORMAL_PATTERNS, "정상 패턴", SAMPLE_SIZE)
    anomaly_result = test_dataset(ANOMALY_PATTERNS, "비정상 패턴", SAMPLE_SIZE)
    edge_result = test_dataset(EDGE_CASES, "엣지 케이스", None)  # 엣지 케이스는 전체 테스트
    
    # 리포트 생성
    output_file = Path(__file__).parent.parent / "tests" / "test_report.md"
    report = generate_report(normal_result, anomaly_result, edge_result, output_file)
    
    # 콘솔에 요약 출력
    print("\n" + "=" * 80)
    print("테스트 완료!")
    print("=" * 80)
    print(report)


if __name__ == "__main__":
    main()

