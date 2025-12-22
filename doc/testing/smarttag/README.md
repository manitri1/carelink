# Smart Tag 테스트 문서

이 디렉토리에는 Smart Tag 2 관련 테스트 및 문제 해결 문서가 포함되어 있습니다.

## 📋 문서 구조

```
testing/smarttag/
├── README.md (이 파일)
├── test-plan.md                    # 테스트 계획 및 시나리오
├── test-plan-slides.md             # 테스트 계획 슬라이드
├── location-accuracy.md            # 위치 정확도 문제 분석 및 해결
├── simulation-data.md              # 시뮬레이션 데이터 관리
├── simulation-data-problems.md     # 시뮬레이션 데이터 문제점 정리
├── location-detection.md           # 고정 위치 감지 및 필터링
└── external-resources.md           # 외부 참고 자료 (공식 문서, API 문서 등)
```

## 📚 문서 설명

### 테스트 계획
- **test-plan.md**: Smart Tag 2 위치 정보 수집 테스트 계획, 시나리오, 절차, 검증 방법
- **test-plan-slides.md**: 테스트 계획 프레젠테이션 슬라이드

### 위치 정확도
- **location-accuracy.md**: GPS 정확도 문제 원인 분석 및 해결 방법
  - GPS 정확도 문제
  - 좌표계 변환 오류
  - 위치 데이터 정규화 문제
  - 데이터 수집 간격 문제
  - 위치 필터링 및 스무딩

### 시뮬레이션 데이터
- **simulation-data.md**: 시뮬레이션 데이터 관리 및 필터링
  - 시뮬레이션 vs 실제 데이터 구분
  - 시뮬레이션 데이터 삭제 방법
  - 최신 위치 조회 시 시뮬레이션 데이터 제외
  - 데이터 정리 후 다음 단계
- **simulation-data-problems.md**: 시뮬레이션 데이터 문제점 정리
  - 최신 위치 조회 오류
  - 지도 표시 오류
  - AI 서비스 분석 오류
  - Geo-fencing 서비스 오류
  - 통계 및 리포트 부정확성
  - 데이터 일관성 문제

### 위치 감지
- **location-detection.md**: 고정 위치 감지 및 경로 필터링
  - 고정 위치 감지 알고리즘
  - 실제 이동 경로 필터링
  - GPS 오차 제거
  - 고정 위치 중심 좌표 계산

### 외부 참고 자료
- **external-resources.md**: Smart Tag 2 관련 외부 공식 문서 및 참고 자료
  - SmartThings Developer Portal
  - API 문서 및 가이드
  - 제품 정보 및 사양
  - 커뮤니티 및 사용자 자료

## 🚀 빠른 시작

### 테스트 실행
1. [테스트 계획](./test-plan.md) 문서 확인
2. 테스트 환경 준비
3. 테스트 스크립트 실행
4. 결과 검증

### 문제 해결
1. 위치 정확도 문제 → [location-accuracy.md](./location-accuracy.md)
2. 시뮬레이션 데이터 문제 → [simulation-data.md](./simulation-data.md)
3. 고정 위치 감지 문제 → [location-detection.md](./location-detection.md)

## 📝 관련 파일

- 테스트 스크립트: `carelink/scripts/test_smarttag2_location.py`
- 위치 필터링: `carelink/src/lib/location/filtering.ts`
- 위치 검증: `carelink/src/lib/location/validation.ts`
- 웹훅 처리: `carelink/src/app/api/webhooks/smartthings/route.ts`

## 🔗 관련 문서

### 프로젝트 내 문서
- [SmartThings 연동 가이드](../setup/SMARTTHINGS_INTEGRATION_GUIDE.md)
- [기기 등록 가이드](../setup/ss_smarttag.md)

### 외부 참고 자료
- [외부 참고 자료](./external-resources.md) - SmartThings 공식 문서, API 문서, 커뮤니티 등

