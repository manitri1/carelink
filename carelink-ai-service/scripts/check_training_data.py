"""생성된 학습 데이터 확인 스크립트"""
import json
from pathlib import Path

data_dir = Path("data/train")

files = ["normal_data.json", "anomaly_data.json", "wandering_data.json"]
total_sequences = 0

print("=" * 60)
print("생성된 학습 데이터 확인")
print("=" * 60)

for filename in files:
    filepath = data_dir / filename
    if filepath.exists():
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
            count = len(data)
            total_sequences += count
            print(f"\n[{filename}]")
            print(f"  - 시퀀스 개수: {count}개")
            if count > 0:
                sample = data[0]
                print(f"  - 샘플 patient_id: {sample.get('patient_id', 'N/A')}")
                print(f"  - 샘플 label: {sample.get('label', 'N/A')}")
                print(f"  - 샘플 위치 포인트 수: {len(sample.get('locations', []))}개")
                if sample.get('locations'):
                    loc = sample['locations'][0]
                    print(f"  - 첫 번째 위치: lat={loc.get('latitude')}, lon={loc.get('longitude')}")
    else:
        print(f"\n[{filename}] 파일이 없습니다.")

print("\n" + "=" * 60)
print(f"총 시퀀스: {total_sequences}개")
print(f"총 위치 데이터: {total_sequences * 60} 포인트")
print("=" * 60)

