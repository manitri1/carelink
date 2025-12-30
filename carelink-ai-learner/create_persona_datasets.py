#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
페르소나별 데이터셋 자동 생성 스크립트

사용법:
    python create_persona_datasets.py

요구사항:
    - 백엔드 서버가 http://localhost:4001 에서 실행 중이어야 합니다.
"""

import requests
import json
import time
import sys
from typing import Dict, Any

# Windows 콘솔 인코딩 설정
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

API_BASE_URL = "http://localhost:4001/api/v1"

def create_dataset(config: Dict[str, Any]) -> Dict[str, Any]:
    """데이터셋 생성 API 호출"""
    url = f"{API_BASE_URL}/datasets"
    
    try:
        response = requests.post(
            url,
            json=config,
            headers={"Content-Type": "application/json"},
            timeout=300  # 5분 타임아웃
        )
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as e:
        print(f"[오류] 데이터셋 생성 실패: {e}")
        if hasattr(e.response, 'text'):
            print(f"   응답: {e.response.text}")
        raise

def wait_for_completion(dataset_id: str, max_wait: int = 300) -> bool:
    """데이터셋 생성 완료 대기 (간단한 체크)"""
    print(f"데이터셋 생성 대기 중... (최대 {max_wait}초)")
    # 실제로는 데이터셋 생성이 비동기일 수 있으므로, 
    # 여기서는 단순히 API 응답을 기다립니다.
    time.sleep(2)  # 짧은 대기
    return True

def create_mild_active_dataset():
    """경증 치매 - 활동적 데이터셋 생성"""
    print("\n" + "="*60)
    print("[1] 경증 치매 - 활동적 데이터셋 생성")
    print("="*60)
    
    config = {
        "name": "경증 치매 - 활동적 데이터셋 v1",
        "patternRatios": {
            "normal": 0.60,
            "anomaly": 0.25,
            "wandering": 0.15
        },
        "personaIds": {
            "normal": "mild-active",
            "anomaly": "mild-active",  # 또는 "moderate-wandering"
            "wandering": "moderate-wandering"
        },
        "totalSize": 1000,
        "sequenceConfig": {
            "duration": 30,  # 30분
            "interval": 30,   # 30초
            "radius": 500    # 500미터
        },
        "splitRatios": {
            "train": 0.70,
            "val": 0.15,
            "test": 0.15
        },
        "splitMethod": "stratified"
    }
    
    print(f"   설정:")
    print(f"   - 이름: {config['name']}")
    print(f"   - 패턴 비율: 정상 60%, 비정상 25%, 배회 15%")
    print(f"   - 페르소나: 정상=mild-active, 비정상=mild-active, 배회=moderate-wandering")
    print(f"   - 전체 크기: {config['totalSize']}개 시퀀스")
    print(f"   - 시퀀스 설정: 지속시간 {config['sequenceConfig']['duration']}분, 간격 {config['sequenceConfig']['interval']}초")
    
    result = create_dataset(config)
    dataset_id = result.get("dataset_id") or result.get("datasetId")
    
    print(f"\n✅ 데이터셋 생성 완료!")
    print(f"   데이터셋 ID: {dataset_id}")
    print(f"   상태: {result.get('status', 'created')}")
    
    wait_for_completion(dataset_id)
    
    return dataset_id

def create_moderate_wandering_dataset():
    """중등도 치매 - 배회 데이터셋 생성"""
    print("\n" + "="*60)
    print("[2] 중등도 치매 - 배회 데이터셋 생성")
    print("="*60)
    
    config = {
        "name": "중등도 치매 - 배회 데이터셋 v1",
        "patternRatios": {
            "normal": 0.50,
            "anomaly": 0.30,
            "wandering": 0.20
        },
        "personaIds": {
            "normal": "moderate-wandering",
            "anomaly": "moderate-wandering",
            "wandering": "moderate-wandering"
        },
        "totalSize": 1000,
        "sequenceConfig": {
            "duration": 30,
            "interval": 30,
            "radius": 500
        },
        "splitRatios": {
            "train": 0.70,
            "val": 0.15,
            "test": 0.15
        },
        "splitMethod": "stratified"
    }
    
    print(f"   설정:")
    print(f"   - 이름: {config['name']}")
    print(f"   - 패턴 비율: 정상 50%, 비정상 30%, 배회 20%")
    print(f"   - 페르소나: 모두 moderate-wandering")
    print(f"   - 전체 크기: {config['totalSize']}개 시퀀스")
    
    result = create_dataset(config)
    dataset_id = result.get("dataset_id") or result.get("datasetId")
    
    print(f"\n✅ 데이터셋 생성 완료!")
    print(f"   데이터셋 ID: {dataset_id}")
    print(f"   상태: {result.get('status', 'created')}")
    
    wait_for_completion(dataset_id)
    
    return dataset_id

def create_severe_sedentary_dataset():
    """중증 치매 - 거동 불편 데이터셋 생성"""
    print("\n" + "="*60)
    print("[3] 중증 치매 - 거동 불편 데이터셋 생성")
    print("="*60)
    
    config = {
        "name": "중증 치매 - 거동 불편 데이터셋 v1",
        "patternRatios": {
            "normal": 0.70,
            "anomaly": 0.20,
            "wandering": 0.10
        },
        "personaIds": {
            "normal": "severe-sedentary",
            "anomaly": "severe-sedentary",
            "wandering": "moderate-wandering"
        },
        "totalSize": 1000,
        "sequenceConfig": {
            "duration": 30,
            "interval": 30,
            "radius": 500
        },
        "splitRatios": {
            "train": 0.70,
            "val": 0.15,
            "test": 0.15
        },
        "splitMethod": "stratified"
    }
    
    print(f"   설정:")
    print(f"   - 이름: {config['name']}")
    print(f"   - 패턴 비율: 정상 70%, 비정상 20%, 배회 10%")
    print(f"   - 페르소나: 정상=severe-sedentary, 비정상=severe-sedentary, 배회=moderate-wandering")
    print(f"   - 전체 크기: {config['totalSize']}개 시퀀스")
    
    result = create_dataset(config)
    dataset_id = result.get("dataset_id") or result.get("datasetId")
    
    print(f"\n✅ 데이터셋 생성 완료!")
    print(f"   데이터셋 ID: {dataset_id}")
    print(f"   상태: {result.get('status', 'created')}")
    
    wait_for_completion(dataset_id)
    
    return dataset_id

def verify_server_connection():
    """서버 연결 확인"""
    try:
        response = requests.get(f"{API_BASE_URL.replace('/api/v1', '')}/health", timeout=5)
        if response.status_code == 200:
            print("[성공] 백엔드 서버 연결 확인됨")
            return True
        else:
            print(f"[경고] 서버 응답 코드: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"[오류] 백엔드 서버에 연결할 수 없습니다: {e}")
        print(f"   서버가 {API_BASE_URL.replace('/api/v1', '')} 에서 실행 중인지 확인하세요.")
        print(f"   서버 실행 방법:")
        print(f"   cd carelink-ai-learner")
        print(f"   python -m uvicorn carelink_core.main:app --host 0.0.0.0 --port 4001 --reload")
        return False

def main():
    """메인 함수"""
    print("="*60)
    print("페르소나별 데이터셋 자동 생성 스크립트")
    print("="*60)
    
    # 서버 연결 확인
    if not verify_server_connection():
        return
    
    results = {}
    
    try:
        # 1. 경증 치매 - 활동적 데이터셋
        results["mild-active"] = create_mild_active_dataset()
        
        # 2. 중등도 치매 - 배회 데이터셋
        results["moderate-wandering"] = create_moderate_wandering_dataset()
        
        # 3. 중증 치매 - 거동 불편 데이터셋
        results["severe-sedentary"] = create_severe_sedentary_dataset()
        
        # 결과 요약
        print("\n" + "="*60)
        print("생성 완료 요약")
        print("="*60)
        print(f"[완료] 경증 치매 - 활동적 데이터셋 v1: {results.get('mild-active', 'N/A')}")
        print(f"[완료] 중등도 치매 - 배회 데이터셋 v1: {results.get('moderate-wandering', 'N/A')}")
        print(f"[완료] 중증 치매 - 거동 불편 데이터셋 v1: {results.get('severe-sedentary', 'N/A')}")
        print("\n데이터셋 생성이 완료되었습니다!")
        print("   웹 UI에서 데이터셋 상세 정보를 확인할 수 있습니다.")
        
    except Exception as e:
        print(f"\n[오류] 오류 발생: {e}")
        print(f"   생성된 데이터셋:")
        for key, value in results.items():
            if value:
                print(f"   - {key}: {value}")
        raise

if __name__ == "__main__":
    main()

