# Smart Tag 2 외부 참고 자료

이 문서는 Smart Tag 2 관련 외부 공식 문서 및 참고 자료를 정리합니다.

## 공식 문서

### 1. Samsung SmartThings Developer Portal

**URL:** https://developer.smartthings.com/

**주요 내용:**
- SmartThings API 전체 문서
- OAuth 2.0 인증 가이드
- 디바이스 관리 API
- 웹훅 설정 가이드
- Schema App 등록 가이드

**관련 섹션:**
- **API Reference**: https://developer.smartthings.com/docs/api/public
- **Webhooks**: https://developer.smartthings.com/docs/api/public/webhooks
- **Devices**: https://developer.smartthings.com/docs/api/public/devices

### 2. SmartThings Find API

**참고 문서:**
- SmartThings Find API는 공식적으로 공개된 API가 아닐 수 있음
- 대부분의 위치 추적은 SmartThings 앱을 통해 이루어짐
- 웹훅을 통한 위치 데이터 수신이 주요 방법

### 3. SmartThings Schema Apps

**URL:** https://developer.smartthings.com/docs/smartapps/overview

**주요 내용:**
- Schema App 생성 및 등록
- 웹훅 이벤트 수신
- 디바이스 이벤트 처리

## 제품 정보

### 1. Samsung 공식 제품 페이지

**URL:** https://www.samsung.com/sec/mobile-accessories/galaxy-smart-tag-2/

**주요 내용:**
- 제품 사양
- 주요 기능 소개
- 구매 정보

### 2. Samsung 뉴스룸

**URL:** https://news.samsung.com/kr/

**주요 내용:**
- Smart Tag 2 출시 보도자료
- 기능 소개
- 사용 사례

## 커뮤니티 및 사용자 자료

### 1. Samsung Members 커뮤니티

**URL:** https://r1.community.samsung.com/t5/smartthings/

**주요 내용:**
- 사용자 후기 및 팁
- 문제 해결 방법
- 활용 사례

### 2. 사용자 매뉴얼

**URL:** https://www.samsung.com/sec/support/model/ET-LT520B/

**주요 내용:**
- 제품 사용 방법
- 설정 가이드
- 문제 해결

## 기술 사양

### Smart Tag 2 주요 사양

- **위치 추적 기술**: GPS, BLE (Bluetooth Low Energy), UWB (Ultra-Wideband)
- **배터리**: CR2032 (일반 모드 최대 500일, 절전 모드 최대 700일)
- **방수/방진**: IP67 등급
- **연결**: Bluetooth 5.3
- **NFC**: 분실 모드 지원
- **크기**: 40.4 x 40.4 x 9.7mm
- **무게**: 18g

## API 통합 방법

### 1. OAuth 2.0 인증

SmartThings API를 사용하려면 OAuth 2.0 인증이 필요합니다.

**필요한 정보:**
- Client ID
- Client Secret
- Redirect URI
- Access Token
- Refresh Token

**참고 문서:**
- OAuth 2.0 가이드: https://developer.smartthings.com/docs/api/public/oauth

### 2. 웹훅 설정

위치 데이터를 실시간으로 수신하려면 웹훅을 설정해야 합니다.

**필요한 정보:**
- 웹훅 URL (예: `https://your-domain.com/api/webhooks/smartthings`)
- 이벤트 타입 (예: `location`, `device`)

**참고 문서:**
- 웹훅 가이드: https://developer.smartthings.com/docs/api/public/webhooks

### 3. 위치 데이터 형식

SmartThings 웹훅에서 수신하는 위치 데이터 형식은 다양할 수 있습니다:

**가능한 형식:**
1. `{ latitude: 37.5665, longitude: 126.978 }`
2. `{ lat: 37.5665, lng: 126.978 }`
3. `{ coordinates: [126.978, 37.5665] }` (GeoJSON)

**주의사항:**
- GeoJSON 형식은 `[longitude, latitude]` 순서입니다
- 위도/경도 순서를 확인해야 합니다

## 개발 가이드

### 1. SmartThings 앱 개발

**참고 문서:**
- SmartThings 앱 개발 가이드: https://developer.smartthings.com/docs/smartapps/overview
- Groovy 기반 SmartApp 개발 (레거시)
- Schema App 개발 (최신)

### 2. API 클라이언트 라이브러리

**공식 라이브러리:**
- JavaScript/TypeScript: `@smartthings/core-sdk`
- Python: `smartthings-python-sdk` (비공식)

**참고:**
- 공식 SDK는 제한적으로 제공될 수 있음
- REST API 직접 호출이 더 일반적

## 문제 해결

### 1. 위치 데이터 수신 문제

**확인 사항:**
- 웹훅 URL이 올바른지 확인
- 웹훅이 활성화되어 있는지 확인
- OAuth 토큰이 유효한지 확인
- SmartThings 앱에서 위치 공유가 활성화되어 있는지 확인

### 2. API 인증 문제

**확인 사항:**
- Client ID와 Secret이 올바른지 확인
- Redirect URI가 등록된 것과 일치하는지 확인
- Access Token이 만료되지 않았는지 확인
- Refresh Token을 사용하여 토큰 갱신

### 3. 위치 정확도 문제

**참고:**
- GPS 정확도는 환경에 따라 달라질 수 있음
- 실외 환경에서 더 정확함
- 건물 내부에서는 정확도가 떨어질 수 있음
- 자세한 내용은 [location-accuracy.md](./location-accuracy.md) 참조

## 관련 프로젝트 문서

### CareLink 프로젝트 내 문서

- [SmartThings 연동 가이드](../setup/SMARTTHINGS_INTEGRATION_GUIDE.md)
- [기기 등록 가이드](../setup/ss_smarttag.md)
- [테스트 계획](./test-plan.md)
- [위치 정확도 문제 분석](./location-accuracy.md)
- [시뮬레이션 데이터 관리](./simulation-data.md)
- [위치 감지 및 필터링](./location-detection.md)

## 유용한 링크

### 공식 문서
- SmartThings Developer Portal: https://developer.smartthings.com/
- SmartThings API Reference: https://developer.smartthings.com/docs/api/public
- SmartThings Community: https://community.smartthings.com/

### 제품 정보
- Samsung Smart Tag 2 제품 페이지: https://www.samsung.com/sec/mobile-accessories/galaxy-smart-tag-2/
- Samsung 뉴스룸: https://news.samsung.com/kr/

### 커뮤니티
- Samsung Members: https://r1.community.samsung.com/t5/smartthings/
- Reddit r/SmartThings: https://www.reddit.com/r/SmartThings/

## 참고 사항

1. **API 제한사항**
   - SmartThings API는 사용량 제한이 있을 수 있음
   - Rate limiting 정책 확인 필요

2. **데이터 형식 변경**
   - SmartThings API는 버전 업데이트 시 데이터 형식이 변경될 수 있음
   - 웹훅 로그를 통해 실제 데이터 형식 확인 권장

3. **보안**
   - OAuth 토큰은 안전하게 보관해야 함
   - 웹훅 URL은 HTTPS를 사용해야 함
   - 환경 변수에 민감한 정보 저장

4. **테스트**
   - 개발 환경에서 충분히 테스트 후 프로덕션 배포
   - 웹훅 테스트 도구 사용 권장

---

**문서 생성일:** 2025년 11월  
**최종 업데이트:** 2025년 11월  
**작성자:** CareLink 개발팀

