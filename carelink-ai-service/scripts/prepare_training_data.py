"""
학습 데이터 전처리 스크립트

생성된 학습 데이터를 모델 학습에 적합한 형식으로 변환합니다.
"""
import json
import argparse
from pathlib import Path
from typing import List, Dict
import random
from datetime import datetime
import sys
import io

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# pandas는 선택적 (CSV 형식이 필요한 경우만)
# import는 함수 내부에서 지연 로딩
HAS_PANDAS = None

def check_pandas():
    """pandas 사용 가능 여부 확인"""
    global HAS_PANDAS
    if HAS_PANDAS is None:
        try:
            import pandas as pd
            HAS_PANDAS = True
        except (ImportError, ValueError, AttributeError):
            HAS_PANDAS = False
    return HAS_PANDAS


def load_training_data(data_dir: Path) -> List[Dict]:
    """학습 데이터 로드"""
    data = []
    
    # JSON 파일 로드
    for json_file in data_dir.glob("*.json"):
        print(f"[로딩] {json_file}")
        with open(json_file, 'r', encoding='utf-8') as f:
            file_data = json.load(f)
            if isinstance(file_data, list):
                data.extend(file_data)
            else:
                data.append(file_data)
    
    return data


def split_data(
    data: List[Dict],
    train_split: float = 0.8,
    val_split: float = 0.1,
    test_split: float = 0.1
) -> Dict[str, List[Dict]]:
    """데이터를 train/val/test로 분할"""
    # 라벨별로 분리
    normal_data = [d for d in data if d.get("label") == "normal"]
    anomaly_data = [d for d in data if d.get("label") == "anomaly"]
    
    print(f"[통계] 데이터 통계:")
    print(f"   - 정상 패턴: {len(normal_data)}개")
    print(f"   - 비정상 패턴: {len(anomaly_data)}개")
    print(f"   - 총 시퀀스: {len(data)}개")
    
    # 셔플
    random.shuffle(normal_data)
    random.shuffle(anomaly_data)
    
    # 분할
    def split_list(lst, train_split, val_split):
        n = len(lst)
        train_end = int(n * train_split)
        val_end = train_end + int(n * val_split)
        return lst[:train_end], lst[train_end:val_end], lst[val_end:]
    
    normal_train, normal_val, normal_test = split_list(normal_data, train_split, val_split)
    anomaly_train, anomaly_val, anomaly_test = split_list(anomaly_data, train_split, val_split)
    
    return {
        "train": normal_train + anomaly_train,
        "val": normal_val + anomaly_val,
        "test": normal_test + anomaly_test,
    }


def convert_to_dataframe_format(data: List[Dict]):
    """데이터를 DataFrame 형식으로 변환"""
    if not check_pandas():
        raise ImportError("pandas가 필요합니다. CSV 형식을 생성하려면 pandas를 설치하세요.")
    
    import pandas as pd
    
    rows = []
    
    for sequence in data:
        patient_id = sequence.get("patient_id", "unknown")
        label = sequence.get("label", "unknown")
        locations = sequence.get("locations", [])
        
        for loc in locations:
            row = {
                "patient_id": patient_id,
                "label": label,
                "latitude": loc.get("latitude"),
                "longitude": loc.get("longitude"),
                "timestamp": loc.get("timestamp"),
                "accuracy": loc.get("accuracy"),
                "speed": loc.get("speed"),
                "heading": loc.get("heading"),
                "batteryLevel": loc.get("batteryLevel"),
            }
            rows.append(row)
    
    return pd.DataFrame(rows)


def save_processed_data(
    split_data: Dict[str, List[Dict]],
    output_dir: Path,
    format: str = "json"
):
    """전처리된 데이터 저장"""
    output_dir.mkdir(parents=True, exist_ok=True)
    
    for split_name, data in split_data.items():
        if format == "json":
            # JSON 형식으로 저장
            output_file = output_dir / f"{split_name}.json"
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            print(f"[완료] {split_name} 데이터 저장: {output_file} ({len(data)}개 시퀀스)")
        
        elif format == "csv":
            # CSV 형식으로 저장
            if not check_pandas():
                print(f"[경고] pandas가 없어 CSV 형식을 생성할 수 없습니다. JSON 형식만 저장합니다.")
                output_file = output_dir / f"{split_name}.json"
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                print(f"[완료] {split_name} 데이터 저장: {output_file} ({len(data)}개 시퀀스)")
            else:
                df = convert_to_dataframe_format(data)
                output_file = output_dir / f"{split_name}.csv"
                df.to_csv(output_file, index=False, encoding='utf-8-sig')
                print(f"[완료] {split_name} 데이터 저장: {output_file} ({len(df)}개 행)")
        
        elif format == "both":
            # JSON과 CSV 모두 저장
            # JSON
            output_file_json = output_dir / f"{split_name}.json"
            with open(output_file_json, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            # CSV (pandas가 있는 경우만)
            if check_pandas():
                df = convert_to_dataframe_format(data)
                output_file_csv = output_dir / f"{split_name}.csv"
                df.to_csv(output_file_csv, index=False, encoding='utf-8-sig')
                print(f"[완료] {split_name} 데이터 저장:")
                print(f"   - JSON: {output_file_json} ({len(data)}개 시퀀스)")
                print(f"   - CSV: {output_file_csv} ({len(df)}개 행)")
            else:
                print(f"[완료] {split_name} 데이터 저장:")
                print(f"   - JSON: {output_file_json} ({len(data)}개 시퀀스)")
                print(f"   - CSV: pandas가 없어 생성하지 않음")


def main():
    parser = argparse.ArgumentParser(
        description="학습 데이터 전처리 스크립트"
    )
    parser.add_argument(
        "--input",
        type=str,
        required=True,
        help="입력 데이터 디렉토리 (JSON 파일들이 있는 디렉토리)"
    )
    parser.add_argument(
        "--output",
        type=str,
        required=True,
        help="출력 디렉토리"
    )
    parser.add_argument(
        "--train-split",
        type=float,
        default=0.8,
        help="훈련 데이터 비율 (기본값: 0.8)"
    )
    parser.add_argument(
        "--val-split",
        type=float,
        default=0.1,
        help="검증 데이터 비율 (기본값: 0.1)"
    )
    parser.add_argument(
        "--test-split",
        type=float,
        default=0.1,
        help="테스트 데이터 비율 (기본값: 0.1)"
    )
    parser.add_argument(
        "--format",
        type=str,
        choices=["json", "csv", "both"],
        default="both",
        help="출력 형식 (json, csv, both)"
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="랜덤 시드 (기본값: 42)"
    )
    
    args = parser.parse_args()
    
    # 랜덤 시드 설정
    random.seed(args.seed)
    
    # 비율 검증
    total_split = args.train_split + args.val_split + args.test_split
    if abs(total_split - 1.0) > 0.01:
        print(f"[경고] 분할 비율의 합이 1.0이 아닙니다 ({total_split}). 정규화합니다.")
        args.train_split /= total_split
        args.val_split /= total_split
        args.test_split /= total_split
    
    # 입력 디렉토리 확인
    input_dir = Path(args.input)
    if not input_dir.exists():
        print(f"[오류] 입력 디렉토리가 존재하지 않습니다: {input_dir}")
        return
    
    # 데이터 로드
    print(f"[로딩] 데이터 로딩 중: {input_dir}")
    data = load_training_data(input_dir)
    
    if len(data) == 0:
        print("[오류] 데이터를 찾을 수 없습니다.")
        return
    
    # 데이터 분할
    print(f"\n[분할] 데이터 분할 중...")
    split_data_result = split_data(
        data,
        train_split=args.train_split,
        val_split=args.val_split,
        test_split=args.test_split
    )
    
    # 데이터 저장
    print(f"\n[저장] 데이터 저장 중...")
    output_dir = Path(args.output)
    save_processed_data(split_data_result, output_dir, format=args.format)
    
    print(f"\n[완료] 전처리 완료!")
    print(f"[출력] 디렉토리: {output_dir.absolute()}")


if __name__ == "__main__":
    main()
