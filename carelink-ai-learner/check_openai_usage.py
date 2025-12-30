"""
OpenAI API 사용량 및 요금제 확인 스크립트
"""
import subprocess
import json
import sys
from datetime import datetime

# OpenAI API 키 (환경 변수에서 가져오기)
import os
API_KEY = os.getenv("OPENAI_API_KEY", "")

# OpenAI API 엔드포인트
USAGE_ENDPOINT = "https://api.openai.com/v1/usage"
SUBSCRIPTION_ENDPOINT = "https://api.openai.com/v1/dashboard/billing/subscription"


def check_usage():
    """OpenAI API 사용량 확인"""
    print("=" * 60)
    print("OpenAI API 사용량 확인")
    print("=" * 60)
    
    # 사용량 확인 (최근 100일)
    try:
        # 현재 날짜와 100일 전 날짜 계산
        from datetime import datetime, timedelta
        end_date = datetime.now()
        start_date = end_date - timedelta(days=100)
        
        url = f"{USAGE_ENDPOINT}?start_date={start_date.strftime('%Y-%m-%d')}&end_date={end_date.strftime('%Y-%m-%d')}"
        
        curl_cmd = [
            "curl",
            "-X", "GET",
            url,
            "-H", f"Authorization: Bearer {API_KEY}",
            "-H", "Content-Type: application/json"
        ]
        
        print(f"\n[사용량 조회] {start_date.strftime('%Y-%m-%d')} ~ {end_date.strftime('%Y-%m-%d')}")
        result = subprocess.run(curl_cmd, capture_output=True, text=True, check=True)
        
        if result.returncode == 0:
            usage_data = json.loads(result.stdout)
            print("\n✅ 사용량 조회 성공:")
            print(json.dumps(usage_data, indent=2, ensure_ascii=False))
        else:
            print(f"\n❌ 사용량 조회 실패: {result.stderr}")
            
    except subprocess.CalledProcessError as e:
        print(f"\n❌ curl 실행 오류: {e.stderr}")
    except json.JSONDecodeError as e:
        print(f"\n❌ JSON 파싱 오류: {e}")
    except Exception as e:
        print(f"\n❌ 오류 발생: {str(e)}")


def check_subscription():
    """OpenAI API 구독 정보 확인"""
    print("\n" + "=" * 60)
    print("OpenAI API 구독 정보 확인")
    print("=" * 60)
    
    try:
        curl_cmd = [
            "curl",
            "-X", "GET",
            SUBSCRIPTION_ENDPOINT,
            "-H", f"Authorization: Bearer {API_KEY}",
            "-H", "Content-Type: application/json"
        ]
        
        print("\n[구독 정보 조회]")
        result = subprocess.run(curl_cmd, capture_output=True, text=True, check=True)
        
        if result.returncode == 0:
            subscription_data = json.loads(result.stdout)
            print("\n✅ 구독 정보 조회 성공:")
            print(json.dumps(subscription_data, indent=2, ensure_ascii=False))
            
            # 주요 정보 추출
            if "hard_limit_usd" in subscription_data:
                print(f"\n📊 주요 정보:")
                print(f"  - 하드 리밋: ${subscription_data.get('hard_limit_usd', 'N/A')}")
                print(f"  - 소프트 리밋: ${subscription_data.get('soft_limit_usd', 'N/A')}")
                print(f"  - 시스템 하드 리밋: ${subscription_data.get('system_hard_limit_usd', 'N/A')}")
        else:
            print(f"\n❌ 구독 정보 조회 실패: {result.stderr}")
            
    except subprocess.CalledProcessError as e:
        print(f"\n❌ curl 실행 오류: {e.stderr}")
    except json.JSONDecodeError as e:
        print(f"\n❌ JSON 파싱 오류: {e}")
    except Exception as e:
        print(f"\n❌ 오류 발생: {str(e)}")


def main():
    """메인 함수"""
    print(f"\n{'=' * 60}")
    print("OpenAI API 요금제 및 사용량 확인")
    print(f"{'=' * 60}\n")
    print(f"확인 시간: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # API 키 확인
    if not API_KEY:
        print("❌ 오류: OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")
        print("   환경 변수를 설정하거나 .env 파일에 OPENAI_API_KEY를 추가하세요.")
        sys.exit(1)
    
    print(f"API 키: {API_KEY[:20]}...")
    
    # 구독 정보 확인
    check_subscription()
    
    # 사용량 확인
    check_usage()
    
    print("\n" + "=" * 60)
    print("확인 완료")
    print("=" * 60)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n사용자에 의해 중단되었습니다.")
        sys.exit(0)
    except Exception as e:
        print(f"\n\n예상치 못한 오류 발생: {str(e)}")
        sys.exit(1)

