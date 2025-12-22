"""
LSTM 모델 단위 테스트
"""
import pytest
import torch
import numpy as np
import pandas as pd
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from app.models.lstm_model import LocationPatternLSTM


def test_lstm_forward():
    """LSTM 모델 forward pass 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=128,
        num_layers=2,
        dropout=0.2,
    )
    
    # 더미 입력 생성
    batch_size = 1
    sequence_length = 60
    input_dim = 8
    x = torch.randn(batch_size, sequence_length, input_dim)
    
    # Forward pass
    location_pred, pattern_prob = model(x)
    
    # 검증
    assert location_pred.shape == (batch_size, 2), f"Expected (1, 2), got {location_pred.shape}"  # [위도, 경도]
    assert pattern_prob.shape == (batch_size, 2), f"Expected (1, 2), got {pattern_prob.shape}"  # [정상, 비정상]
    assert torch.allclose(pattern_prob.sum(dim=1), torch.ones(batch_size), atol=1e-5), "확률 합이 1이 아님"
    
    # 값 범위 검증
    assert torch.all(location_pred >= -1) and torch.all(location_pred <= 1), "위치 예측 값이 범위를 벗어남"
    assert torch.all(pattern_prob >= 0) and torch.all(pattern_prob <= 1), "패턴 확률이 범위를 벗어남"


def test_lstm_different_batch_sizes():
    """다양한 배치 크기 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=64,
        num_layers=1,
    )
    
    for batch_size in [1, 4, 8, 16]:
        x = torch.randn(batch_size, 60, 8)
        location_pred, pattern_prob = model(x)
        
        assert location_pred.shape == (batch_size, 2)
        assert pattern_prob.shape == (batch_size, 2)


def test_lstm_different_sequence_lengths():
    """다양한 시퀀스 길이 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=64,
        num_layers=1,
    )
    
    for seq_len in [30, 60, 90, 120]:
        x = torch.randn(1, seq_len, 8)
        location_pred, pattern_prob = model(x)
        
        assert location_pred.shape == (1, 2)
        assert pattern_prob.shape == (1, 2)


def test_lstm_gradient_flow():
    """그래디언트 흐름 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=64,
        num_layers=1,
    )
    
    x = torch.randn(1, 60, 8, requires_grad=True)
    location_pred, pattern_prob = model(x)
    
    # 손실 계산 및 역전파
    loss = location_pred.sum() + pattern_prob.sum()
    loss.backward()
    
    # 그래디언트가 존재하는지 확인
    assert x.grad is not None, "입력에 대한 그래디언트가 없음"


def test_lstm_eval_mode():
    """평가 모드 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=64,
        num_layers=1,
    )
    
    model.eval()
    x = torch.randn(1, 60, 8)
    
    with torch.no_grad():
        location_pred, pattern_prob = model(x)
    
    assert location_pred.shape == (1, 2)
    assert pattern_prob.shape == (1, 2)

