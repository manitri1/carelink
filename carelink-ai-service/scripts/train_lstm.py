"""
LSTM 모델 학습 스크립트
"""
import json
import argparse
import sys
import io
from pathlib import Path
from typing import List, Dict
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
from datetime import datetime
import structlog

# Windows에서 UTF-8 인코딩 설정
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.models.lstm_model import LocationPatternLSTM

logger = structlog.get_logger()


class LocationDataset(Dataset):
    """위치 데이터셋"""
    
    def __init__(self, sequences: List[Dict], sequence_length: int = 60):
        self.sequences = sequences
        self.sequence_length = sequence_length
        
    def __len__(self):
        return len(self.sequences)
    
    def __getitem__(self, idx):
        sequence = self.sequences[idx]
        locations = sequence.get("locations", [])
        
        # 특징 벡터 생성
        features = self._create_feature_vector(locations)
        
        # 라벨 생성 (normal=0, anomaly=1)
        label = 0 if sequence.get("label") == "normal" else 1
        
        # 다음 위치 (타겟)
        if len(locations) > 1:
            next_location = np.array([
                locations[-1]["latitude"] / 90.0,
                locations[-1]["longitude"] / 180.0,
            ])
        else:
            next_location = np.array([0.0, 0.0])
        
        return {
            "features": torch.FloatTensor(features),
            "label": torch.LongTensor([label]),
            "next_location": torch.FloatTensor(next_location),
        }
    
    def _create_feature_vector(self, locations: List[Dict]) -> np.ndarray:
        """특징 벡터 생성"""
        features = []
        
        for i, loc in enumerate(locations):
            # 위도, 경도 (정규화)
            lat = loc.get("latitude", 0) / 90.0
            lon = loc.get("longitude", 0) / 180.0
            
            # 속도 (m/s, 정규화)
            speed = loc.get("speed", 0) / 50.0
            speed = max(0, min(1, speed))
            
            # 방향 (도, 정규화)
            heading = loc.get("heading", 0) / 360.0
            heading = max(0, min(1, heading))
            
            # 이동 거리 계산
            if i > 0:
                prev_lat = locations[i-1].get("latitude", 0)
                prev_lon = locations[i-1].get("longitude", 0)
                distance = self._haversine_distance(
                    prev_lat, prev_lon,
                    loc.get("latitude", 0), loc.get("longitude", 0)
                )
            else:
                distance = 0.0
            distance = min(distance / 1000.0, 1.0)  # 최대 1km로 정규화
            
            # 시간 간격 (기본 5초)
            time_delta = 5.0 / 300.0  # 5초 / 300초
            
            # 배터리 레벨 (정규화)
            battery = loc.get("batteryLevel", 100) / 100.0
            battery = max(0, min(1, battery))
            
            # 위치 정확도 (정규화)
            accuracy = loc.get("accuracy", 500) / 1000.0
            accuracy = max(0, min(1, accuracy))
            
            features.append([lat, lon, speed, heading, distance, time_delta, battery, accuracy])
        
        # 시퀀스 길이 맞추기
        feature_array = np.array(features)
        if len(feature_array) < self.sequence_length:
            # 패딩 (마지막 값 반복)
            padding = np.tile(
                feature_array[-1:] if len(feature_array) > 0 else np.zeros((1, 8)),
                (self.sequence_length - len(feature_array), 1)
            )
            feature_array = np.vstack([feature_array, padding])
        elif len(feature_array) > self.sequence_length:
            # 자르기 (최근 N개만 사용)
            feature_array = feature_array[-self.sequence_length:]
        
        return feature_array
    
    def _haversine_distance(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Haversine 거리 계산 (미터)"""
        from math import radians, sin, cos, sqrt, atan2
        
        R = 6371000  # 지구 반지름 (미터)
        
        lat1, lon1 = radians(lat1), radians(lon1)
        lat2, lon2 = radians(lat2), radians(lon2)
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
        c = 2 * atan2(sqrt(a), sqrt(1 - a))
        
        return R * c


def load_data(data_dir: Path) -> Dict[str, List[Dict]]:
    """데이터 로드"""
    data = {}
    
    for split in ["train", "val", "test"]:
        json_file = data_dir / f"{split}.json"
        if json_file.exists():
            with open(json_file, 'r', encoding='utf-8') as f:
                data[split] = json.load(f)
            logger.info(f"Loaded {split} data", count=len(data[split]))
        else:
            logger.warning(f"{split} data file not found", path=str(json_file))
            data[split] = []
    
    return data


def train_epoch(model, dataloader, criterion, optimizer, device):
    """한 에폭 학습"""
    model.train()
    total_loss = 0.0
    correct = 0
    total = 0
    
    for batch in dataloader:
        features = batch["features"].to(device)
        labels = batch["label"].squeeze().to(device)
        next_locations = batch["next_location"].to(device)
        
        # Forward pass
        location_pred, pattern_prob = model(features)
        
        # 손실 계산
        # 패턴 분류 손실
        pattern_loss = criterion(pattern_prob, labels)
        
        # 위치 예측 손실
        location_loss = nn.MSELoss()(location_pred, next_locations)
        
        # 총 손실
        loss = pattern_loss + 0.5 * location_loss
        
        # Backward pass
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        
        total_loss += loss.item()
        
        # 정확도 계산
        pred_labels = pattern_prob.argmax(dim=1)
        correct += (pred_labels == labels).sum().item()
        total += labels.size(0)
    
    avg_loss = total_loss / len(dataloader)
    accuracy = correct / total if total > 0 else 0.0
    
    return avg_loss, accuracy


def validate(model, dataloader, criterion, device):
    """검증"""
    model.eval()
    total_loss = 0.0
    correct = 0
    total = 0
    
    with torch.no_grad():
        for batch in dataloader:
            features = batch["features"].to(device)
            labels = batch["label"].squeeze().to(device)
            next_locations = batch["next_location"].to(device)
            
            # Forward pass
            location_pred, pattern_prob = model(features)
            
            # 손실 계산
            pattern_loss = criterion(pattern_prob, labels)
            location_loss = nn.MSELoss()(location_pred, next_locations)
            loss = pattern_loss + 0.5 * location_loss
            
            total_loss += loss.item()
            
            # 정확도 계산
            pred_labels = pattern_prob.argmax(dim=1)
            correct += (pred_labels == labels).sum().item()
            total += labels.size(0)
    
    avg_loss = total_loss / len(dataloader) if len(dataloader) > 0 else 0.0
    accuracy = correct / total if total > 0 else 0.0
    
    return avg_loss, accuracy


def main():
    parser = argparse.ArgumentParser(description="LSTM 모델 학습 스크립트")
    parser.add_argument(
        "--data-dir",
        type=str,
        required=True,
        help="학습 데이터 디렉토리 (train.json, val.json, test.json 포함)"
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="models",
        help="모델 저장 디렉토리"
    )
    parser.add_argument(
        "--epochs",
        type=int,
        default=100,
        help="학습 에폭 수"
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=32,
        help="배치 크기"
    )
    parser.add_argument(
        "--learning-rate",
        type=float,
        default=0.001,
        help="학습률"
    )
    parser.add_argument(
        "--sequence-length",
        type=int,
        default=60,
        help="시퀀스 길이"
    )
    parser.add_argument(
        "--hidden-dim",
        type=int,
        default=128,
        help="LSTM hidden dimension"
    )
    parser.add_argument(
        "--num-layers",
        type=int,
        default=2,
        help="LSTM layer 수"
    )
    parser.add_argument(
        "--dropout",
        type=float,
        default=0.2,
        help="Dropout 비율"
    )
    parser.add_argument(
        "--device",
        type=str,
        default="auto",
        help="디바이스 (auto, cpu, cuda)"
    )
    parser.add_argument(
        "--early-stopping-patience",
        type=int,
        default=None,
        help="Early stopping patience (None이면 사용 안 함)"
    )
    parser.add_argument(
        "--save-best-only",
        action="store_true",
        help="최고 성능 모델만 저장"
    )
    parser.add_argument(
        "--use-gpu",
        action="store_true",
        help="GPU 사용 (--device cuda와 동일)"
    )
    
    args = parser.parse_args()
    
    # 디바이스 설정
    if args.use_gpu:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        if not torch.cuda.is_available():
            logger.warning("GPU를 요청했지만 사용할 수 없습니다. CPU를 사용합니다.")
    elif args.device == "auto":
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(args.device)
    
    logger.info("Training started", device=str(device), epochs=args.epochs)
    
    # 데이터 로드
    data_dir = Path(args.data_dir)
    data = load_data(data_dir)
    
    if len(data["train"]) == 0:
        logger.error("No training data found")
        return
    
    # 데이터셋 생성
    train_dataset = LocationDataset(data["train"], sequence_length=args.sequence_length)
    val_dataset = LocationDataset(data["val"], sequence_length=args.sequence_length) if len(data["val"]) > 0 else None
    
    train_loader = DataLoader(
        train_dataset,
        batch_size=args.batch_size,
        shuffle=True,
        num_workers=0  # Windows 호환성
    )
    
    val_loader = DataLoader(
        val_dataset,
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=0
    ) if val_dataset else None
    
    # 모델 생성
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=args.hidden_dim,
        num_layers=args.num_layers,
        dropout=args.dropout,
        output_dim=2,
    ).to(device)
    
    # 손실 함수 및 옵티마이저
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=args.learning_rate)
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode='min', factor=0.5, patience=5
    )
    
    # 학습 루프
    best_val_loss = float('inf')
    best_model_state = None
    best_epoch = 0
    patience_counter = 0
    
    print(f"\n[학습 시작]")
    print(f"  - 디바이스: {device}")
    print(f"  - 훈련 데이터: {len(train_dataset)}개")
    print(f"  - 검증 데이터: {len(val_dataset) if val_dataset else 0}개")
    print(f"  - 에폭: {args.epochs}")
    print(f"  - 배치 크기: {args.batch_size}")
    print(f"  - 학습률: {args.learning_rate}")
    if args.early_stopping_patience:
        print(f"  - Early stopping patience: {args.early_stopping_patience}")
    if args.save_best_only:
        print(f"  - 최고 모델만 저장: 활성화")
    print()
    
    for epoch in range(args.epochs):
        # 학습
        train_loss, train_acc = train_epoch(model, train_loader, criterion, optimizer, device)
        
        # 검증
        if val_loader:
            val_loss, val_acc = validate(model, val_loader, criterion, device)
        else:
            val_loss, val_acc = train_loss, train_acc
        
        # 학습률 조정
        scheduler.step(val_loss)
        
        # 최고 모델 저장
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            best_model_state = model.state_dict().copy()
            best_epoch = epoch + 1
            patience_counter = 0
        else:
            if args.early_stopping_patience:
                patience_counter += 1
        
        # 로그 출력
        if (epoch + 1) % 10 == 0 or epoch == 0:
            print(f"Epoch {epoch+1}/{args.epochs}")
            print(f"  Train Loss: {train_loss:.4f}, Train Acc: {train_acc:.4f}")
            print(f"  Val Loss: {val_loss:.4f}, Val Acc: {val_acc:.4f}")
            print(f"  LR: {optimizer.param_groups[0]['lr']:.6f}")
            if args.early_stopping_patience:
                print(f"  Patience: {patience_counter}/{args.early_stopping_patience}")
            print()
        
        # Early stopping
        if args.early_stopping_patience and patience_counter >= args.early_stopping_patience:
            print(f"\n[Early Stopping] {args.early_stopping_patience} 에폭 동안 개선이 없어 학습을 중단합니다.")
            print(f"  최고 성능: Epoch {best_epoch}, Val Loss: {best_val_loss:.4f}")
            break
    
    # 모델 저장
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    model_path = output_dir / "location_pattern_lstm.pth"
    
    if args.save_best_only:
        # 최고 모델만 저장
        if best_model_state:
            model.load_state_dict(best_model_state)
            torch.save(model.state_dict(), model_path)
            logger.info("Best model saved", path=str(model_path), epoch=best_epoch)
        else:
            # 최고 모델이 없으면 현재 모델 저장
            torch.save(model.state_dict(), model_path)
            logger.info("Model saved", path=str(model_path))
    else:
        # 항상 현재 모델 저장
        if best_model_state:
            model.load_state_dict(best_model_state)
        torch.save(model.state_dict(), model_path)
        logger.info("Model saved", path=str(model_path))
    
    print(f"\n[학습 완료]")
    print(f"  - 모델 저장 경로: {model_path}")
    print(f"  - 최고 검증 손실: {best_val_loss:.4f}")
    if args.save_best_only and best_epoch > 0:
        print(f"  - 최고 성능 에폭: {best_epoch}")
    print(f"  - 총 학습 에폭: {epoch + 1}")


if __name__ == "__main__":
    main()

