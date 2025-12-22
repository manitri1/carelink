"""
스마트 태그2 위치 정보 수집 테스트 스크립트

사용 방법:
    python scripts/test_smarttag2_location.py \
      --device-id "smarttag2-001" \
      --duration 600 \
      --interval 5 \
      --output results/location_test.json
"""
import argparse
import json
import time
import sys
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Optional
from math import cos, radians

try:
    import requests
except ImportError:
    print("❌ requests 라이브러리가 설치되지 않았습니다.")
    print("설치: pip install requests")
    sys.exit(1)


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Haversine 거리 계산 (미터)"""
    from math import radians, sin, cos, sqrt, atan2
    
    R = 6371000  # 지구 반지름 (미터)
    
    lat1_rad, lon1_rad = radians(lat1), radians(lon1)
    lat2_rad, lon2_rad = radians(lat2), radians(lon2)
    
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad
    
    a = sin(dlat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    
    return R * c


def collect_location_data(
    device_id: str,
    duration: int,
    interval: int,
    api_url: str = "http://localhost:3000/api/location/receive"
) -> List[Dict]:
    """위치 정보 수집"""
    location_logs = []
    start_time = time.time()
    previous_location = None
    
    print(f"\n[테스트 시작]")
    print(f"  기기 ID: {device_id}")
    print(f"  지속 시간: {duration}초 ({duration/60:.1f}분)")
    print(f"  수집 간격: {interval}초")
    print(f"  API URL: {api_url}\n")
    
    attempt_count = 0
    
    while time.time() - start_time < duration:
        attempt_count += 1
        elapsed_time = time.time() - start_time
        
        # 시뮬레이션: 실제로는 스마트 태그2에서 GPS 데이터를 받아와야 함
        # 여기서는 이동 시뮬레이션 (서울 지역 기준)
        base_lat = 37.5665
        base_lon = 126.9780
        
        # 시간에 따라 위치 이동 시뮬레이션 (보행 속도: 약 1.5 m/s)
        distance_moved = elapsed_time * 1.5  # 미터
        lat_offset = distance_moved / 111000  # 위도 1도 ≈ 111km
        lon_offset = distance_moved / (111000 * cos(radians(base_lat)))  # 경도 오프셋
        
        location_data = {
            "deviceId": device_id,
            "location": {
                "latitude": base_lat + lat_offset,
                "longitude": base_lon + lon_offset,
                "accuracy": 10.0 + (time.time() % 10),  # 10-20미터 범위
                "timestamp": datetime.now().isoformat() + "Z",
                "speed": 1.5,
                "heading": 90.0 + (elapsed_time * 0.1) % 360  # 방향 변화
            },
            "batteryLevel": max(50, 100 - int(elapsed_time / 60)),  # 시간에 따라 감소
            "signalStrength": -65,
            "temperature": 25.0
        }
        
        # 속도 계산 (이전 위치와의 거리 기반)
        if previous_location:
            distance = haversine_distance(
                previous_location["latitude"],
                previous_location["longitude"],
                location_data["location"]["latitude"],
                location_data["location"]["longitude"]
            )
            time_diff = interval
            calculated_speed = distance / time_diff if time_diff > 0 else 0
            location_data["location"]["speed"] = calculated_speed
        
        # API 호출
        try:
            response = requests.post(
                api_url,
                json=location_data,
                timeout=5,
                headers={"Content-Type": "application/json"}
            )
            
            # 200 (OK) 또는 201 (Created) 모두 성공으로 처리
            if response.status_code in (200, 201):
                result = response.json()
                location_logs.append({
                    "timestamp": location_data["location"]["timestamp"],
                    "success": True,
                    "status_code": response.status_code,
                    "location_log_id": result.get("locationLog", {}).get("id"),
                    "data": location_data,
                    "response": result
                })
                print(f"[{attempt_count:03d}] ✅ 성공 ({response.status_code}): {location_data['location']['timestamp']} "
                      f"(정확도: {location_data['location']['accuracy']:.1f}m, "
                      f"속도: {location_data['location']['speed']:.2f}m/s)")
            else:
                location_logs.append({
                    "timestamp": location_data["location"]["timestamp"],
                    "success": False,
                    "status_code": response.status_code,
                    "error": response.text,
                    "data": location_data
                })
                print(f"[{attempt_count:03d}] ❌ 실패 ({response.status_code}): {response.text[:50]}")
        except requests.exceptions.Timeout:
            location_logs.append({
                "timestamp": location_data["location"]["timestamp"],
                "success": False,
                "status_code": None,
                "error": "Request timeout",
                "data": location_data
            })
            print(f"[{attempt_count:03d}] ⏱️ 타임아웃: API 응답 시간 초과")
        except requests.exceptions.ConnectionError:
            location_logs.append({
                "timestamp": location_data["location"]["timestamp"],
                "success": False,
                "status_code": None,
                "error": "Connection error",
                "data": location_data
            })
            print(f"[{attempt_count:03d}] 🔌 연결 오류: 서버에 연결할 수 없음")
        except Exception as e:
            location_logs.append({
                "timestamp": location_data["location"]["timestamp"],
                "success": False,
                "status_code": None,
                "error": str(e),
                "data": location_data
            })
            print(f"[{attempt_count:03d}] ❌ 오류: {e}")
        
        previous_location = {
            "latitude": location_data["location"]["latitude"],
            "longitude": location_data["location"]["longitude"],
            "timestamp": location_data["location"]["timestamp"]
        }
        
        time.sleep(interval)
    
    return location_logs


def analyze_test_results(location_logs: List[Dict]) -> Dict:
    """테스트 결과 분석"""
    if not location_logs:
        return {
            "total_attempts": 0,
            "success_count": 0,
            "failure_count": 0,
            "success_rate": 0.0,
            "average_accuracy": 0.0,
            "min_accuracy": 0.0,
            "max_accuracy": 0.0,
            "errors": []
        }
    
    total = len(location_logs)
    success_logs = [log for log in location_logs if log["success"]]
    failure_logs = [log for log in location_logs if not log["success"]]
    
    success = len(success_logs)
    failure = total - success
    success_rate = (success / total * 100) if total > 0 else 0
    
    # 위치 정확도 분석
    accuracies = [log["data"]["location"]["accuracy"] for log in success_logs]
    avg_accuracy = sum(accuracies) / len(accuracies) if accuracies else 0.0
    min_accuracy = min(accuracies) if accuracies else 0.0
    max_accuracy = max(accuracies) if accuracies else 0.0
    
    # 속도 분석
    speeds = [log["data"]["location"]["speed"] for log in success_logs]
    avg_speed = sum(speeds) / len(speeds) if speeds else 0.0
    
    # 오류 분석
    errors = {}
    for log in failure_logs:
        error = log.get("error", "Unknown error")
        errors[error] = errors.get(error, 0) + 1
    
    # 시간 간격 분석
    if len(success_logs) > 1:
        intervals = []
        for i in range(len(success_logs) - 1):
            t1 = datetime.fromisoformat(success_logs[i]["timestamp"].replace("Z", "+00:00"))
            t2 = datetime.fromisoformat(success_logs[i+1]["timestamp"].replace("Z", "+00:00"))
            interval = (t2 - t1).total_seconds()
            intervals.append(interval)
        
        avg_interval = sum(intervals) / len(intervals) if intervals else 0.0
    else:
        avg_interval = 0.0
    
    return {
        "total_attempts": total,
        "success_count": success,
        "failure_count": failure,
        "success_rate": round(success_rate, 2),
        "average_accuracy": round(avg_accuracy, 2),
        "min_accuracy": round(min_accuracy, 2),
        "max_accuracy": round(max_accuracy, 2),
        "average_speed": round(avg_speed, 2),
        "average_interval": round(avg_interval, 2),
        "errors": errors
    }


def generate_report(result: Dict, output_path: Path):
    """테스트 리포트 생성"""
    report_path = output_path.parent / f"{output_path.stem}_report.md"
    
    with open(report_path, 'w', encoding='utf-8') as f:
        f.write("# 스마트 태그2 위치 정보 수집 테스트 리포트\n\n")
        f.write(f"**테스트 일시:** {result['test_info']['test_time']}\n")
        f.write(f"**기기 ID:** {result['test_info']['device_id']}\n")
        f.write(f"**테스트 지속 시간:** {result['test_info']['duration']}초 ({result['test_info']['duration']/60:.1f}분)\n")
        f.write(f"**수집 간격:** {result['test_info']['interval']}초\n\n")
        f.write("---\n\n")
        
        f.write("## 테스트 결과 요약\n\n")
        analysis = result['analysis']
        f.write(f"- **총 시도 횟수:** {analysis['total_attempts']}회\n")
        f.write(f"- **성공 횟수:** {analysis['success_count']}회\n")
        f.write(f"- **실패 횟수:** {analysis['failure_count']}회\n")
        f.write(f"- **성공률:** {analysis['success_rate']:.1f}%\n\n")
        
        f.write("## 위치 데이터 분석\n\n")
        f.write(f"- **평균 GPS 정확도:** {analysis['average_accuracy']:.2f}미터\n")
        f.write(f"- **최소 정확도:** {analysis['min_accuracy']:.2f}미터\n")
        f.write(f"- **최대 정확도:** {analysis['max_accuracy']:.2f}미터\n")
        f.write(f"- **평균 속도:** {analysis['average_speed']:.2f} m/s\n")
        f.write(f"- **평균 수집 간격:** {analysis['average_interval']:.2f}초\n\n")
        
        if analysis['errors']:
            f.write("## 오류 분석\n\n")
            for error, count in analysis['errors'].items():
                f.write(f"- **{error}:** {count}회\n")
            f.write("\n")
        
        f.write("## 결론\n\n")
        if analysis['success_rate'] >= 95:
            f.write("✅ **테스트 통과:** 위치 정보 수집이 정상적으로 작동합니다.\n\n")
        else:
            f.write("⚠️ **테스트 실패:** 위치 정보 수집에 문제가 있습니다.\n\n")
        
        f.write("---\n\n")
        f.write(f"**리포트 생성일:** {datetime.now().strftime('%Y년 %m월 %d일 %H:%M:%S')}\n")
    
    print(f"\n[리포트 생성] {report_path}")


def main():
    parser = argparse.ArgumentParser(
        description='스마트 태그2 위치 정보 수집 테스트',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
예시:
  python scripts/test_smarttag2_location.py \\
    --device-id "smarttag2-001" \\
    --duration 600 \\
    --interval 5 \\
    --output results/location_test.json
        """
    )
    parser.add_argument('--device-id', type=str, required=True, help='스마트 태그2 기기 ID')
    parser.add_argument('--duration', type=int, default=600, help='테스트 지속 시간 (초, 기본값: 600)')
    parser.add_argument('--interval', type=int, default=5, help='위치 수집 간격 (초, 기본값: 5)')
    parser.add_argument('--api-url', type=str, default='http://localhost:3000/api/location/receive', help='API URL')
    parser.add_argument('--output', type=str, default='results/location_test.json', help='결과 파일 경로')
    
    args = parser.parse_args()
    
    # 출력 디렉토리 생성
    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    # 위치 정보 수집
    location_logs = collect_location_data(
        args.device_id,
        args.duration,
        args.interval,
        args.api_url
    )
    
    # 결과 분석
    analysis = analyze_test_results(location_logs)
    
    # 결과 저장
    result = {
        "test_info": {
            "device_id": args.device_id,
            "duration": args.duration,
            "interval": args.interval,
            "api_url": args.api_url,
            "test_time": datetime.now().isoformat()
        },
        "analysis": analysis,
        "location_logs": location_logs
    }
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    
    # 리포트 생성
    generate_report(result, output_path)
    
    # 결과 출력
    print("\n" + "=" * 60)
    print("테스트 완료")
    print("=" * 60)
    print(f"  총 시도: {analysis['total_attempts']}회")
    print(f"  성공: {analysis['success_count']}회")
    print(f"  실패: {analysis['failure_count']}회")
    print(f"  성공률: {analysis['success_rate']:.1f}%")
    print(f"  평균 정확도: {analysis['average_accuracy']:.2f}미터")
    print(f"  평균 속도: {analysis['average_speed']:.2f} m/s")
    print(f"  평균 수집 간격: {analysis['average_interval']:.2f}초")
    print(f"\n  결과 파일: {output_path}")
    print(f"  리포트 파일: {output_path.parent / f'{output_path.stem}_report.md'}")
    
    # 성공/실패 판정
    if analysis['success_rate'] >= 95:
        print("\n✅ 테스트 통과")
        return 0
    else:
        print("\n❌ 테스트 실패")
        return 1


if __name__ == '__main__':
    sys.exit(main())

