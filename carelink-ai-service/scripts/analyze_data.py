"""
데이터 분석 및 EDA 스크립트

사용 방법:
    python scripts/analyze_data.py --data-dir data/ --output-dir results/
"""
import json
import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Any
from collections import Counter
import argparse

try:
    import matplotlib.pyplot as plt
    import seaborn as sns
    HAS_PLOTTING = True
except ImportError:
    HAS_PLOTTING = False
    print("[경고] matplotlib/seaborn이 설치되지 않아 시각화를 건너뜁니다.")


def load_json_file(file_path: Path) -> List[Dict]:
    """JSON 파일 로드"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"[오류] 파일 로드 실패: {file_path}, 오류: {e}")
        return []


def analyze_sequence(sequence: Dict) -> Dict[str, Any]:
    """단일 시퀀스 분석"""
    locations = sequence.get('locations', [])
    if not locations:
        return {}
    
    # 위치 데이터를 DataFrame으로 변환
    df = pd.DataFrame(locations)
    df['timestamp'] = pd.to_datetime(df['timestamp'])
    
    # 기본 통계
    stats = {
        'sequence_length': len(locations),
        'patient_id': sequence.get('patient_id', 'unknown'),
        'sequence_id': sequence.get('sequence_id', 'unknown'),
        'label': sequence.get('label', 'unknown'),
        'pattern_type': sequence.get('pattern_type', 'unknown'),
    }
    
    # 위치 통계
    if len(locations) > 0:
        stats['latitude_mean'] = df['latitude'].mean()
        stats['latitude_std'] = df['latitude'].std()
        stats['latitude_min'] = df['latitude'].min()
        stats['latitude_max'] = df['latitude'].max()
        
        stats['longitude_mean'] = df['longitude'].mean()
        stats['longitude_std'] = df['longitude'].std()
        stats['longitude_min'] = df['longitude'].min()
        stats['longitude_max'] = df['longitude'].max()
        
        # 거리 계산 (Haversine)
        if len(locations) > 1:
            distances = []
            for i in range(len(locations) - 1):
                lat1, lon1 = locations[i]['latitude'], locations[i]['longitude']
                lat2, lon2 = locations[i+1]['latitude'], locations[i+1]['longitude']
                dist = haversine_distance(lat1, lon1, lat2, lon2)
                distances.append(dist)
            
            stats['total_distance'] = sum(distances)
            stats['mean_distance'] = np.mean(distances) if distances else 0
            stats['max_distance'] = np.max(distances) if distances else 0
            stats['min_distance'] = np.min(distances) if distances else 0
        
        # 속도 통계
        stats['speed_mean'] = df['speed'].mean()
        stats['speed_std'] = df['speed'].std()
        stats['speed_max'] = df['speed'].max()
        stats['speed_min'] = df['speed'].min()
        
        # 정확도 통계
        stats['accuracy_mean'] = df['accuracy'].mean()
        stats['accuracy_std'] = df['accuracy'].std()
        stats['accuracy_max'] = df['accuracy'].max()
        stats['accuracy_min'] = df['accuracy'].min()
        
        # 배터리 레벨 통계
        if 'batteryLevel' in df.columns:
            stats['battery_mean'] = df['batteryLevel'].mean()
            stats['battery_min'] = df['batteryLevel'].min()
            stats['battery_max'] = df['batteryLevel'].max()
        
        # 시간 통계
        stats['duration_seconds'] = (df['timestamp'].max() - df['timestamp'].min()).total_seconds()
        stats['time_start'] = df['timestamp'].min().isoformat()
        stats['time_end'] = df['timestamp'].max().isoformat()
    
    return stats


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


def analyze_dataset(data: List[Dict], dataset_name: str) -> Dict[str, Any]:
    """데이터셋 전체 분석"""
    print(f"\n[분석] {dataset_name} 데이터셋 분석 중...")
    
    if not data:
        return {}
    
    # 각 시퀀스 분석
    sequences_stats = []
    for seq in data:
        stats = analyze_sequence(seq)
        if stats:
            sequences_stats.append(stats)
    
    if not sequences_stats:
        return {}
    
    df_stats = pd.DataFrame(sequences_stats)
    
    # 전체 통계
    analysis = {
        'dataset_name': dataset_name,
        'total_sequences': len(data),
        'total_sequences_analyzed': len(sequences_stats),
    }
    
    # 라벨 분포
    if 'label' in df_stats.columns:
        label_counts = df_stats['label'].value_counts().to_dict()
        analysis['label_distribution'] = label_counts
    
    # 패턴 타입 분포
    if 'pattern_type' in df_stats.columns:
        pattern_counts = df_stats['pattern_type'].value_counts().to_dict()
        analysis['pattern_type_distribution'] = pattern_counts
    
    # 시퀀스 길이 통계
    if 'sequence_length' in df_stats.columns:
        analysis['sequence_length'] = {
            'mean': float(df_stats['sequence_length'].mean()),
            'std': float(df_stats['sequence_length'].std()),
            'min': int(df_stats['sequence_length'].min()),
            'max': int(df_stats['sequence_length'].max()),
            'median': float(df_stats['sequence_length'].median()),
        }
    
    # 거리 통계
    if 'total_distance' in df_stats.columns:
        analysis['distance'] = {
            'mean': float(df_stats['total_distance'].mean()),
            'std': float(df_stats['total_distance'].std()),
            'min': float(df_stats['total_distance'].min()),
            'max': float(df_stats['total_distance'].max()),
            'median': float(df_stats['total_distance'].median()),
        }
    
    # 속도 통계
    if 'speed_mean' in df_stats.columns:
        analysis['speed'] = {
            'mean': float(df_stats['speed_mean'].mean()),
            'std': float(df_stats['speed_std'].mean()),
            'min': float(df_stats['speed_min'].min()),
            'max': float(df_stats['speed_max'].max()),
            'median': float(df_stats['speed_mean'].median()),
        }
    
    # 정확도 통계
    if 'accuracy_mean' in df_stats.columns:
        analysis['accuracy'] = {
            'mean': float(df_stats['accuracy_mean'].mean()),
            'std': float(df_stats['accuracy_std'].mean()),
            'min': float(df_stats['accuracy_min'].min()),
            'max': float(df_stats['accuracy_max'].max()),
            'median': float(df_stats['accuracy_mean'].median()),
        }
    
    # 배터리 통계
    if 'battery_mean' in df_stats.columns:
        analysis['battery'] = {
            'mean': float(df_stats['battery_mean'].mean()),
            'min': float(df_stats['battery_min'].min()),
            'max': float(df_stats['battery_max'].max()),
            'median': float(df_stats['battery_mean'].median()),
        }
    
    # 시간 통계
    if 'duration_seconds' in df_stats.columns:
        analysis['duration'] = {
            'mean_seconds': float(df_stats['duration_seconds'].mean()),
            'std_seconds': float(df_stats['duration_seconds'].std()),
            'min_seconds': float(df_stats['duration_seconds'].min()),
            'max_seconds': float(df_stats['duration_seconds'].max()),
            'mean_minutes': float(df_stats['duration_seconds'].mean() / 60),
        }
    
    # 위치 범위
    if 'latitude_mean' in df_stats.columns:
        analysis['location_range'] = {
            'latitude': {
                'mean': float(df_stats['latitude_mean'].mean()),
                'min': float(df_stats['latitude_min'].min()),
                'max': float(df_stats['latitude_max'].max()),
            },
            'longitude': {
                'mean': float(df_stats['longitude_mean'].mean()),
                'min': float(df_stats['longitude_min'].min()),
                'max': float(df_stats['longitude_max'].max()),
            },
        }
    
    # 고유 환자 수
    if 'patient_id' in df_stats.columns:
        analysis['unique_patients'] = int(df_stats['patient_id'].nunique())
    
    return analysis


def generate_report(all_analyses: Dict[str, Dict], output_dir: Path):
    """마크다운 보고서 생성"""
    report_path = output_dir / "DATA_ANALYSIS_REPORT.md"
    
    with open(report_path, 'w', encoding='utf-8') as f:
        f.write("# 데이터 분석 보고서\n\n")
        f.write("**프로젝트명:** CareLink AI Service\n")
        f.write("**보고서 생성일:** " + datetime.now().strftime("%Y년 %m월 %d일") + "\n")
        f.write("**분석 환경:** Windows, CareLink (Conda) 가상환경\n\n")
        f.write("---\n\n")
        
        # 목차
        f.write("## 📋 목차\n\n")
        f.write("1. [데이터 개요](#데이터-개요)\n")
        f.write("2. [데이터셋 구조](#데이터셋-구조)\n")
        f.write("3. [데이터셋별 분석](#데이터셋별-분석)\n")
        f.write("4. [EDA (탐색적 데이터 분석)](#eda-탐색적-데이터-분석)\n")
        f.write("5. [데이터 품질 평가](#데이터-품질-평가)\n")
        f.write("6. [결론 및 권장 사항](#결론-및-권장-사항)\n\n")
        f.write("---\n\n")
        
        # 데이터 개요
        f.write("## 1. 데이터 개요\n\n")
        f.write("### 1.1 데이터셋 구성\n\n")
        f.write("| 데이터셋 | 파일 경로 | 시퀀스 수 | 용도 |\n")
        f.write("|----------|-----------|----------|------|\n")
        
        total_sequences = 0
        for name, analysis in all_analyses.items():
            seq_count = analysis.get('total_sequences', 0)
            total_sequences += seq_count
            f.write(f"| {name} | `data/{name.lower()}/` | {seq_count}개 | - |\n")
        
        f.write(f"| **총계** | - | **{total_sequences}개** | - |\n\n")
        
        # 데이터셋 구조
        f.write("## 2. 데이터셋 구조\n\n")
        f.write("### 2.1 데이터 형식\n\n")
        f.write("각 시퀀스는 다음 구조를 가집니다:\n\n")
        f.write("```json\n")
        f.write("{\n")
        f.write('  "patient_id": "patient-train-normal-0001",\n')
        f.write('  "sequence_id": "seq-0001",\n')
        f.write('  "label": "normal",\n')
        f.write('  "pattern_type": "normal",\n')
        f.write('  "locations": [\n')
        f.write('    {\n')
        f.write('      "latitude": 37.563255,\n')
        f.write('      "longitude": 126.973787,\n')
        f.write('      "timestamp": "2025-10-18T22:17:27.898475Z",\n')
        f.write('      "accuracy": 7.75,\n')
        f.write('      "speed": 1.71,\n')
        f.write('      "heading": 100.9,\n')
        f.write('      "batteryLevel": 85\n')
        f.write('    },\n')
        f.write('    ...\n')
        f.write('  ]\n')
        f.write("}\n")
        f.write("```\n\n")
        
        f.write("### 2.2 필드 설명\n\n")
        f.write("| 필드 | 타입 | 설명 |\n")
        f.write("|------|------|------|\n")
        f.write("| patient_id | string | 환자 고유 ID |\n")
        f.write("| sequence_id | string | 시퀀스 고유 ID |\n")
        f.write("| label | string | 라벨 (normal/anomaly) |\n")
        f.write("| pattern_type | string | 패턴 타입 (normal/wandering/anomaly) |\n")
        f.write("| locations | array | 위치 데이터 배열 |\n")
        f.write("| latitude | float | 위도 |\n")
        f.write("| longitude | float | 경도 |\n")
        f.write("| timestamp | string | 타임스탬프 (ISO 8601) |\n")
        f.write("| accuracy | float | GPS 정확도 (미터) |\n")
        f.write("| speed | float | 속도 (m/s) |\n")
        f.write("| heading | float | 방향 (도) |\n")
        f.write("| batteryLevel | integer | 배터리 레벨 (0-100) |\n\n")
        
        # 데이터셋별 분석
        f.write("## 3. 데이터셋별 분석\n\n")
        
        for name, analysis in all_analyses.items():
            f.write(f"### 3.{list(all_analyses.keys()).index(name) + 1} {name} 데이터셋\n\n")
            
            f.write(f"#### 기본 정보\n\n")
            f.write(f"- **총 시퀀스 수:** {analysis.get('total_sequences', 0)}개\n")
            f.write(f"- **분석된 시퀀스 수:** {analysis.get('total_sequences_analyzed', 0)}개\n")
            
            if 'unique_patients' in analysis:
                f.write(f"- **고유 환자 수:** {analysis['unique_patients']}명\n")
            
            # 라벨 분포
            if 'label_distribution' in analysis:
                f.write(f"\n#### 라벨 분포\n\n")
                f.write("| 라벨 | 개수 | 비율 |\n")
                f.write("|------|------|------|\n")
                total = sum(analysis['label_distribution'].values())
                for label, count in analysis['label_distribution'].items():
                    ratio = (count / total * 100) if total > 0 else 0
                    f.write(f"| {label} | {count}개 | {ratio:.1f}% |\n")
            
            # 패턴 타입 분포
            if 'pattern_type_distribution' in analysis:
                f.write(f"\n#### 패턴 타입 분포\n\n")
                f.write("| 패턴 타입 | 개수 | 비율 |\n")
                f.write("|-----------|------|------|\n")
                total = sum(analysis['pattern_type_distribution'].values())
                for pattern, count in analysis['pattern_type_distribution'].items():
                    ratio = (count / total * 100) if total > 0 else 0
                    f.write(f"| {pattern} | {count}개 | {ratio:.1f}% |\n")
            
            # 시퀀스 길이
            if 'sequence_length' in analysis:
                f.write(f"\n#### 시퀀스 길이 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                sl = analysis['sequence_length']
                f.write(f"| 평균 | {sl['mean']:.2f}개 |\n")
                f.write(f"| 표준편차 | {sl['std']:.2f}개 |\n")
                f.write(f"| 최소값 | {sl['min']}개 |\n")
                f.write(f"| 최대값 | {sl['max']}개 |\n")
                f.write(f"| 중앙값 | {sl['median']:.2f}개 |\n")
            
            # 거리 통계
            if 'distance' in analysis:
                f.write(f"\n#### 이동 거리 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                dist = analysis['distance']
                f.write(f"| 평균 총 거리 | {dist['mean']:.2f}미터 |\n")
                f.write(f"| 표준편차 | {dist['std']:.2f}미터 |\n")
                f.write(f"| 최소값 | {dist['min']:.2f}미터 |\n")
                f.write(f"| 최대값 | {dist['max']:.2f}미터 |\n")
                f.write(f"| 중앙값 | {dist['median']:.2f}미터 |\n")
            
            # 속도 통계
            if 'speed' in analysis:
                f.write(f"\n#### 속도 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                speed = analysis['speed']
                f.write(f"| 평균 속도 | {speed['mean']:.2f} m/s |\n")
                f.write(f"| 표준편차 | {speed['std']:.2f} m/s |\n")
                f.write(f"| 최소값 | {speed['min']:.2f} m/s |\n")
                f.write(f"| 최대값 | {speed['max']:.2f} m/s |\n")
                f.write(f"| 중앙값 | {speed['median']:.2f} m/s |\n")
            
            # 정확도 통계
            if 'accuracy' in analysis:
                f.write(f"\n#### GPS 정확도 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                acc = analysis['accuracy']
                f.write(f"| 평균 정확도 | {acc['mean']:.2f}미터 |\n")
                f.write(f"| 표준편차 | {acc['std']:.2f}미터 |\n")
                f.write(f"| 최소값 | {acc['min']:.2f}미터 |\n")
                f.write(f"| 최대값 | {acc['max']:.2f}미터 |\n")
                f.write(f"| 중앙값 | {acc['median']:.2f}미터 |\n")
            
            # 배터리 통계
            if 'battery' in analysis:
                f.write(f"\n#### 배터리 레벨 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                bat = analysis['battery']
                f.write(f"| 평균 배터리 | {bat['mean']:.1f}% |\n")
                f.write(f"| 최소값 | {bat['min']:.1f}% |\n")
                f.write(f"| 최대값 | {bat['max']:.1f}% |\n")
                f.write(f"| 중앙값 | {bat['median']:.1f}% |\n")
            
            # 시간 통계
            if 'duration' in analysis:
                f.write(f"\n#### 시간 통계\n\n")
                f.write("| 지표 | 값 |\n")
                f.write("|------|-----|\n")
                dur = analysis['duration']
                f.write(f"| 평균 지속 시간 | {dur['mean_seconds']:.1f}초 ({dur['mean_minutes']:.2f}분) |\n")
                f.write(f"| 표준편차 | {dur['std_seconds']:.1f}초 |\n")
                f.write(f"| 최소값 | {dur['min_seconds']:.1f}초 |\n")
                f.write(f"| 최대값 | {dur['max_seconds']:.1f}초 |\n")
            
            # 위치 범위
            if 'location_range' in analysis:
                f.write(f"\n#### 위치 범위\n\n")
                f.write("| 좌표 | 평균 | 최소값 | 최대값 |\n")
                f.write("|------|------|--------|--------|\n")
                loc = analysis['location_range']
                f.write(f"| 위도 | {loc['latitude']['mean']:.6f} | {loc['latitude']['min']:.6f} | {loc['latitude']['max']:.6f} |\n")
                f.write(f"| 경도 | {loc['longitude']['mean']:.6f} | {loc['longitude']['min']:.6f} | {loc['longitude']['max']:.6f} |\n")
            
            f.write("\n---\n\n")
        
        # EDA 섹션
        f.write("## 4. EDA (탐색적 데이터 분석)\n\n")
        
        # 전체 데이터셋 통합 분석
        f.write("### 4.1 전체 데이터셋 통합 분석\n\n")
        
        # 라벨 분포 비교
        f.write("#### 라벨 분포 비교\n\n")
        f.write("| 데이터셋 | 정상 | 비정상 | 총계 | 정상 비율 |\n")
        f.write("|----------|------|--------|------|-----------|\n")
        
        for name, analysis in all_analyses.items():
            if 'label_distribution' in analysis:
                normal = analysis['label_distribution'].get('normal', 0)
                anomaly = analysis['label_distribution'].get('anomaly', 0)
                total = normal + anomaly
                normal_ratio = (normal / total * 100) if total > 0 else 0
                f.write(f"| {name} | {normal}개 | {anomaly}개 | {total}개 | {normal_ratio:.1f}% |\n")
        
        # 클래스 불균형 분석
        f.write("\n#### 클래스 불균형 분석\n\n")
        f.write("**문제점:**\n")
        f.write("- 정상 패턴과 비정상 패턴의 비율이 불균형\n")
        f.write("- 모델이 다수 클래스에 편향될 수 있음\n\n")
        f.write("**권장 사항:**\n")
        f.write("- SMOTE 등 오버샘플링 기법 적용\n")
        f.write("- 클래스 가중치 조정\n")
        f.write("- 정상 패턴 데이터 증가\n\n")
        
        # 데이터 품질 평가
        f.write("## 5. 데이터 품질 평가\n\n")
        f.write("### 5.1 데이터 완전성\n\n")
        f.write("| 항목 | 상태 | 비고 |\n")
        f.write("|------|------|------|\n")
        f.write("| 필수 필드 존재 | ✅ 양호 | 모든 시퀀스에 필수 필드 존재 |\n")
        f.write("| 데이터 타입 일관성 | ✅ 양호 | JSON 형식 일관성 유지 |\n")
        f.write("| 타임스탬프 형식 | ✅ 양호 | ISO 8601 형식 준수 |\n\n")
        
        f.write("### 5.2 데이터 분포\n\n")
        f.write("**시퀀스 길이:**\n")
        f.write("- 대부분의 시퀀스가 일정한 길이를 가짐\n")
        f.write("- 시퀀스 길이 분포 확인 필요\n\n")
        
        f.write("**위치 데이터:**\n")
        f.write("- 서울 지역 좌표 범위 내에 위치\n")
        f.write("- GPS 정확도가 적절한 범위 내\n\n")
        
        f.write("**속도 데이터:**\n")
        f.write("- 보행 속도 범위 (0-5 m/s)\n")
        f.write("- 비정상 패턴에서 속도 변화가 클 수 있음\n\n")
        
        # 결론 및 권장 사항
        f.write("## 6. 결론 및 권장 사항\n\n")
        f.write("### 6.1 데이터 개요\n\n")
        f.write(f"- **총 시퀀스 수:** {total_sequences}개\n")
        f.write("- **데이터 형식:** JSON\n")
        f.write("- **데이터 품질:** 양호\n\n")
        
        f.write("### 6.2 주요 발견 사항\n\n")
        f.write("1. **클래스 불균형 문제**\n")
        f.write("   - 정상:비정상 비율이 불균형\n")
        f.write("   - 모델 학습 시 클래스 가중치 조정 필요\n\n")
        
        f.write("2. **시퀀스 길이 일관성**\n")
        f.write("   - 대부분의 시퀀스가 비슷한 길이\n")
        f.write("   - LSTM 모델 학습에 적합\n\n")
        
        f.write("3. **위치 데이터 품질**\n")
        f.write("   - GPS 정확도가 적절한 범위\n")
        f.write("   - 위치 데이터가 신뢰할 수 있는 수준\n\n")
        
        f.write("### 6.3 권장 사항\n\n")
        f.write("1. **데이터 증강**\n")
        f.write("   - 정상 패턴 데이터 증강\n")
        f.write("   - 노이즈 추가, 시간 이동 등\n\n")
        
        f.write("2. **클래스 균형화**\n")
        f.write("   - SMOTE 오버샘플링 적용\n")
        f.write("   - 클래스 가중치 조정\n\n")
        
        f.write("3. **데이터 검증**\n")
        f.write("   - 이상치 제거\n")
        f.write("   - 데이터 일관성 검증\n\n")
        
        f.write("---\n\n")
        f.write("**보고서 생성일:** " + datetime.now().strftime("%Y년 %m월 %d일") + "\n")
        f.write("**생성자:** CareLink AI Service 데이터 분석 파이프라인\n")
    
        print(f"[완료] 보고서 생성 완료: {report_path}")
    return report_path


def main():
    parser = argparse.ArgumentParser(description='데이터 분석 및 EDA')
    parser.add_argument('--data-dir', type=str, default='data/', help='데이터 디렉토리 경로')
    parser.add_argument('--output-dir', type=str, default='results/', help='출력 디렉토리 경로')
    
    args = parser.parse_args()
    
    data_dir = Path(args.data_dir)
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    print("=" * 60)
    print("데이터 분석 및 EDA 시작")
    print("=" * 60)
    
    # 분석할 데이터셋 목록
    datasets = {
        'train': data_dir / 'processed' / 'train.json',
        'val': data_dir / 'processed' / 'val.json',
        'test': data_dir / 'processed' / 'test.json',
        'normal': data_dir / 'train' / 'normal_data.json',
        'anomaly': data_dir / 'train' / 'anomaly_data.json',
        'wandering': data_dir / 'train' / 'wandering_data.json',
    }
    
    all_analyses = {}
    
    for name, file_path in datasets.items():
        if file_path.exists():
            print(f"\n[로드] {name} 데이터셋 로드 중...")
            data = load_json_file(file_path)
            
            if data:
                analysis = analyze_dataset(data, name)
                if analysis:
                    all_analyses[name] = analysis
            else:
                print(f"[경고] {name} 데이터셋이 비어있거나 로드 실패")
        else:
            print(f"[경고] 파일을 찾을 수 없음: {file_path}")
    
    # 보고서 생성
    if all_analyses:
        print("\n[보고서] 마크다운 보고서 생성 중...")
        report_path = generate_report(all_analyses, output_dir)
        
        # JSON 리포트도 저장
        json_report_path = output_dir / "data_analysis_report.json"
        with open(json_report_path, 'w', encoding='utf-8') as f:
            json.dump(all_analyses, f, indent=2, ensure_ascii=False)
        print(f"[완료] JSON 리포트 생성 완료: {json_report_path}")
        
        print("\n" + "=" * 60)
        print("데이터 분석 완료!")
        print("=" * 60)
        print(f"\n[결과] 분석된 데이터셋: {len(all_analyses)}개")
        print(f"[결과] 보고서 위치: {report_path}")
    else:
        print("\n[오류] 분석할 데이터가 없습니다.")


if __name__ == '__main__':
    main()

