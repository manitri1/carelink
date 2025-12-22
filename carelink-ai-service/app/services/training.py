"""
모델 학습 서비스
"""
import asyncio
import json
import os
import uuid
from typing import Dict, List, Optional, Tuple, TYPE_CHECKING

if TYPE_CHECKING:
    from app.storage import StorageService
from datetime import datetime
from pathlib import Path

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import numpy as np
import pandas as pd
import structlog

from app.config import settings
from app.models.lstm_model import LocationPatternLSTM
from app.services.preprocessing import PreprocessingService
from app.storage import StorageService

logger = structlog.get_logger()


class LocationDataset(Dataset):
    """위치 데이터셋"""
    
    def __init__(self, sequences: List[np.ndarray], labels: List[int]):
        self.sequences = sequences
        self.labels = labels
    
    def __len__(self):
        return len(self.sequences)
    
    def __getitem__(self, idx):
        sequence = torch.FloatTensor(self.sequences[idx])
        label = torch.LongTensor([self.labels[idx]])[0]
        return sequence, label


class TrainingService:
    """모델 학습 서비스"""
    
    def __init__(self, storage: Optional[StorageService] = None):
        """
        초기화
        
        Args:
            storage: 저장 서비스 (None이면 새로 생성)
        """
        self.preprocessing_service = PreprocessingService()
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.storage = storage or StorageService()
        
        # 메모리 내 작업 상태 (빠른 접근용)
        self.training_jobs: Dict[str, Dict] = {}
        
        logger.info(
            "TrainingService initialized",
            device=str(self.device),
            use_storage=storage is not None,
        )
    
    def _prepare_dataset(
        self,
        data: List[Dict],
        train_ratio: float = 0.7,
        val_ratio: float = 0.15,
        test_ratio: float = 0.15,
    ) -> Tuple[List[np.ndarray], List[int], List[np.ndarray], List[int], List[np.ndarray], List[int]]:
        """
        데이터셋 준비 및 분할
        
        Args:
            data: 위치 데이터 리스트
            train_ratio: 학습 데이터 비율
            val_ratio: 검증 데이터 비율
            test_ratio: 테스트 데이터 비율
        
        Returns:
            (train_sequences, train_labels, val_sequences, val_labels, test_sequences, test_labels)
        """
        sequences = []
        labels = []
        
        for item in data:
            locations = item.get("locations", [])
            label = item.get("label", "normal")
            
            if len(locations) < 2:
                continue
            
            # 위치 데이터를 DataFrame으로 변환
            df = pd.DataFrame(locations)
            
            # 타임스탬프 변환
            if "timestamp" in df.columns:
                df["timestamp"] = pd.to_datetime(df["timestamp"])
            
            # 필수 컬럼 확인
            if "latitude" not in df.columns or "longitude" not in df.columns:
                continue
            
            # 전처리 (preprocessing 서비스의 내부 메서드 활용)
            try:
                # 결측치 보정
                df = self.preprocessing_service._fill_missing_values(df)
                
                # 특징 추출
                df = self.preprocessing_service._extract_features(df)
                
                # 특징 벡터 생성
                features = self.preprocessing_service._create_feature_vector(df)
                
                sequences.append(features)
                
                # 레이블 매핑 (normal: 0, anomaly: 1, wandering: 2)
                label_map = {"normal": 0, "anomaly": 1, "wandering": 2}
                labels.append(label_map.get(label, 0))
                
            except Exception as e:
                logger.warning("Failed to preprocess location data", error=str(e))
                continue
        
        if len(sequences) == 0:
            raise ValueError("No valid sequences found in dataset")
        
        # 데이터 분할
        indices = np.arange(len(sequences))
        np.random.shuffle(indices)
        
        n_train = int(len(sequences) * train_ratio)
        n_val = int(len(sequences) * val_ratio)
        
        train_indices = indices[:n_train]
        val_indices = indices[n_train:n_train + n_val]
        test_indices = indices[n_train + n_val:]
        
        train_sequences = [sequences[i] for i in train_indices]
        train_labels = [labels[i] for i in train_indices]
        val_sequences = [sequences[i] for i in val_indices]
        val_labels = [labels[i] for i in val_indices]
        test_sequences = [sequences[i] for i in test_indices]
        test_labels = [labels[i] for i in test_indices]
        
        logger.info(
            "Dataset prepared",
            total=len(sequences),
            train=len(train_sequences),
            val=len(val_sequences),
            test=len(test_sequences),
        )
        
        return train_sequences, train_labels, val_sequences, val_labels, test_sequences, test_labels
    
    async def train_model(
        self,
        job_id: str,
        dataset: List[Dict],
        model_name: str,
        epochs: int = 100,
        batch_size: int = 32,
        learning_rate: float = 0.001,
        hidden_dim: int = 128,
        num_layers: int = 2,
        dropout: float = 0.2,
        train_ratio: float = 0.7,
        val_ratio: float = 0.15,
        test_ratio: float = 0.15,
    ) -> Dict:
        """
        LSTM 모델 학습
        
        Args:
            job_id: 작업 ID
            dataset: 학습 데이터셋
            model_name: 모델 이름
            epochs: 에폭 수
            batch_size: 배치 크기
            learning_rate: 학습률
            hidden_dim: LSTM 은닉층 크기
            num_layers: LSTM 레이어 수
            dropout: 드롭아웃 비율
            train_ratio: 학습 데이터 비율
            val_ratio: 검증 데이터 비율
            test_ratio: 테스트 데이터 비율
        
        Returns:
            학습 결과 딕셔너리
        """
        try:
            # 작업 상태 초기화
            job_status = {
                "status": "running",
                "progress": 0.0,
                "current_epoch": 0,
                "total_epochs": epochs,
                "metrics": {
                    "train_loss": [],
                    "val_loss": [],
                    "train_accuracy": [],
                    "val_accuracy": [],
                },
                "started_at": datetime.utcnow().isoformat(),
                "error": None,
            }
            
            # 메모리와 저장소에 모두 저장
            self.training_jobs[job_id] = job_status
            self.storage.save_training_job(job_id, job_status)
            
            # 데이터셋 준비
            logger.info("Preparing dataset", job_id=job_id)
            train_seq, train_lbl, val_seq, val_lbl, test_seq, test_lbl = self._prepare_dataset(
                dataset,
                train_ratio,
                val_ratio,
                test_ratio,
            )
            
            # 데이터셋 생성
            train_dataset = LocationDataset(train_seq, train_lbl)
            val_dataset = LocationDataset(val_seq, val_lbl)
            
            train_loader = DataLoader(
                train_dataset,
                batch_size=batch_size,
                shuffle=True,
            )
            val_loader = DataLoader(
                val_dataset,
                batch_size=batch_size,
                shuffle=False,
            )
            
            # 모델 초기화
            model = LocationPatternLSTM(
                input_dim=settings.feature_dim,
                hidden_dim=hidden_dim,
                num_layers=num_layers,
                dropout=dropout,
            ).to(self.device)
            
            # 손실 함수 및 옵티마이저
            criterion = nn.CrossEntropyLoss()
            optimizer = optim.Adam(model.parameters(), lr=learning_rate)
            scheduler = optim.lr_scheduler.ReduceLROnPlateau(
                optimizer,
                mode="min",
                factor=0.5,
                patience=5,
                verbose=True,
            )
            
            best_val_loss = float("inf")
            best_model_state = None
            patience_counter = 0
            early_stopping_patience = 15
            
            # 학습 루프
            logger.info("Starting training", job_id=job_id, epochs=epochs)
            
            for epoch in range(epochs):
                # 학습 모드
                model.train()
                train_loss = 0.0
                train_correct = 0
                train_total = 0
                
                for batch_seq, batch_lbl in train_loader:
                    batch_seq = batch_seq.to(self.device)
                    batch_lbl = batch_lbl.to(self.device)
                    
                    optimizer.zero_grad()
                    
                    # 순전파
                    _, pattern_prob = model(batch_seq)
                    loss = criterion(pattern_prob, batch_lbl)
                    
                    # 역전파
                    loss.backward()
                    optimizer.step()
                    
                    train_loss += loss.item()
                    _, predicted = torch.max(pattern_prob.data, 1)
                    train_total += batch_lbl.size(0)
                    train_correct += (predicted == batch_lbl).sum().item()
                
                # 검증
                model.eval()
                val_loss = 0.0
                val_correct = 0
                val_total = 0
                
                with torch.no_grad():
                    for batch_seq, batch_lbl in val_loader:
                        batch_seq = batch_seq.to(self.device)
                        batch_lbl = batch_lbl.to(self.device)
                        
                        _, pattern_prob = model(batch_seq)
                        loss = criterion(pattern_prob, batch_lbl)
                        
                        val_loss += loss.item()
                        _, predicted = torch.max(pattern_prob.data, 1)
                        val_total += batch_lbl.size(0)
                        val_correct += (predicted == batch_lbl).sum().item()
                
                # 평균 계산
                avg_train_loss = train_loss / len(train_loader)
                avg_val_loss = val_loss / len(val_loader)
                train_acc = train_correct / train_total if train_total > 0 else 0.0
                val_acc = val_correct / val_total if val_total > 0 else 0.0
                
                # 학습률 스케줄링
                scheduler.step(avg_val_loss)
                
                # 메트릭 저장
                self.training_jobs[job_id]["metrics"]["train_loss"].append(avg_train_loss)
                self.training_jobs[job_id]["metrics"]["val_loss"].append(avg_val_loss)
                self.training_jobs[job_id]["metrics"]["train_accuracy"].append(train_acc)
                self.training_jobs[job_id]["metrics"]["val_accuracy"].append(val_acc)
                
                # 진행률 업데이트
                progress = (epoch + 1) / epochs * 100
                self.training_jobs[job_id]["progress"] = progress
                self.training_jobs[job_id]["current_epoch"] = epoch + 1
                
                # 저장소에도 업데이트
                self.storage.save_training_job(job_id, self.training_jobs[job_id])
                
                logger.info(
                    "Training progress",
                    job_id=job_id,
                    epoch=epoch + 1,
                    train_loss=avg_train_loss,
                    val_loss=avg_val_loss,
                    train_acc=train_acc,
                    val_acc=val_acc,
                )
                
                # 최고 모델 저장
                if avg_val_loss < best_val_loss:
                    best_val_loss = avg_val_loss
                    best_model_state = model.state_dict().copy()
                    patience_counter = 0
                else:
                    patience_counter += 1
                
                # 조기 종료
                if patience_counter >= early_stopping_patience:
                    logger.info(
                        "Early stopping triggered",
                        job_id=job_id,
                        epoch=epoch + 1,
                        patience=early_stopping_patience,
                    )
                    break
                
                # 비동기 처리
                await asyncio.sleep(0)
            
            # 최고 모델 로드
            if best_model_state is not None:
                model.load_state_dict(best_model_state)
            
            # 모델 저장
            model_path = Path(settings.model_path) / f"{model_name}.pth"
            model_path.parent.mkdir(parents=True, exist_ok=True)
            torch.save(model.state_dict(), model_path)
            
            # 테스트 평가
            test_dataset = LocationDataset(test_seq, test_lbl)
            test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False)
            
            model.eval()
            test_correct = 0
            test_total = 0
            
            with torch.no_grad():
                for batch_seq, batch_lbl in test_loader:
                    batch_seq = batch_seq.to(self.device)
                    batch_lbl = batch_lbl.to(self.device)
                    
                    _, pattern_prob = model(batch_seq)
                    _, predicted = torch.max(pattern_prob.data, 1)
                    test_total += batch_lbl.size(0)
                    test_correct += (predicted == batch_lbl).sum().item()
            
            test_accuracy = test_correct / test_total if test_total > 0 else 0.0
            
            # 최종 메트릭
            final_metrics = {
                "train_loss": self.training_jobs[job_id]["metrics"]["train_loss"][-1],
                "val_loss": self.training_jobs[job_id]["metrics"]["val_loss"][-1],
                "train_accuracy": self.training_jobs[job_id]["metrics"]["train_accuracy"][-1],
                "val_accuracy": self.training_jobs[job_id]["metrics"]["val_accuracy"][-1],
                "test_accuracy": test_accuracy,
                "best_val_loss": best_val_loss,
            }
            
            # 작업 완료
            self.training_jobs[job_id].update({
                "status": "completed",
                "progress": 100.0,
                "completed_at": datetime.utcnow().isoformat(),
                "final_metrics": final_metrics,
                "model_path": str(model_path),
            })
            
            # 저장소에도 저장
            self.storage.save_training_job(job_id, self.training_jobs[job_id])
            
            logger.info(
                "Training completed",
                job_id=job_id,
                test_accuracy=test_accuracy,
                model_path=str(model_path),
            )
            
            return {
                "job_id": job_id,
                "status": "completed",
                "model_path": str(model_path),
                "metrics": final_metrics,
            }
            
        except Exception as e:
            logger.error(
                "Training failed",
                job_id=job_id,
                error=str(e),
                exc_info=True,
            )
            
            if job_id in self.training_jobs:
                self.training_jobs[job_id].update({
                    "status": "failed",
                    "error": str(e),
                    "completed_at": datetime.utcnow().isoformat(),
                })
                # 저장소에도 저장
                self.storage.save_training_job(job_id, self.training_jobs[job_id])
            
            raise
    
    def get_training_status(self, job_id: str) -> Optional[Dict]:
        """학습 작업 상태 조회"""
        # 메모리에서 먼저 확인
        if job_id in self.training_jobs:
            return self.training_jobs[job_id]
        
        # 저장소에서 로드
        job = self.storage.load_training_job(job_id)
        if job:
            self.training_jobs[job_id] = job
        return job
    
    def list_training_jobs(self) -> List[Dict]:
        """모든 학습 작업 목록 조회"""
        # 저장소에서 목록 가져오기
        jobs = self.storage.list_training_jobs()
        
        # 메모리 상태와 병합
        for job in jobs:
            job_id = job.get("job_id")
            if job_id and job_id in self.training_jobs:
                # 메모리 상태가 더 최신이면 사용
                memory_job = self.training_jobs[job_id]
                job.update({
                    "status": memory_job.get("status", job.get("status")),
                    "progress": memory_job.get("progress", job.get("progress", 0.0)),
                })
        
        return jobs

