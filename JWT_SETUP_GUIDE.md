# JWT 시크릿 키 설정 가이드

## 🔐 JWT 시크릿 키란?

JWT (JSON Web Token) 시크릿 키는 토큰을 서명하고 검증하는 데 사용되는 비밀 문자열입니다. 이 키를 통해 토큰의 무결성을 보장합니다.

## 📋 필요한 JWT 키

프로젝트에서는 두 가지 JWT 시크릿 키가 필요합니다:

1. **JWT_SECRET**: Access Token 서명용 (10분 만료)
2. **JWT_REFRESH_SECRET**: Refresh Token 서명용 (7일 만료)

## 🛠️ JWT 시크릿 키 생성 방법

### 방법 1: Node.js로 생성 (권장)

터미널에서 다음 명령어를 실행하세요:

```bash
# Access Token용 시크릿 키 생성
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Refresh Token용 시크릿 키 생성
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

각 명령어를 실행하면 128자 길이의 랜덤 문자열이 생성됩니다.

### 방법 2: 온라인 도구 사용

1. [RandomKeygen](https://randomkeygen.com/) 접속
2. "CodeIgniter Encryption Keys" 섹션에서 키 선택
3. 또는 "Fort Knox Password" 섹션에서 긴 문자열 선택

### 방법 3: OpenSSL 사용 (Mac/Linux)

```bash
# Access Token용
openssl rand -hex 64

# Refresh Token용
openssl rand -hex 64
```

### 방법 4: PowerShell 사용 (Windows)

```powershell
# Access Token용
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 128 | ForEach-Object {[char]$_})

# 또는 더 안전한 방법
[Convert]::ToBase64String((1..96 | ForEach-Object {Get-Random -Maximum 256}))
```

## 📝 .env.local 파일 설정

프로젝트 루트에 `.env.local` 파일을 생성하고 다음 형식으로 추가하세요:

```env
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# JWT 설정
JWT_SECRET=여기에_생성한_Access_Token_시크릿_키_붙여넣기
JWT_REFRESH_SECRET=여기에_생성한_Refresh_Token_시크릿_키_붙여넣기
```

### 예시

```env
# JWT 설정
JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2
JWT_REFRESH_SECRET=z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6b5a4z3y2x1w0v9u8t7s6r5q4p3o2n1m0l9k8j7i6h5g4f3e2d1c0
```

## ⚠️ 보안 주의사항

### 1. 키 길이
- **최소 32자 이상** 권장
- **64자 이상** 권장 (더 안전)
- **128자** 이상 권장 (프로덕션 환경)

### 2. 키 복잡도
- 영문 대소문자, 숫자, 특수문자 조합
- 예측 가능한 패턴 피하기
- 개인 정보 포함하지 않기

### 3. 키 관리
- ✅ `.env.local` 파일에 저장 (로컬 개발)
- ✅ 환경 변수로 설정 (프로덕션)
- ✅ `.gitignore`에 포함 (Git에 커밋 금지)
- ❌ 코드에 하드코딩 금지
- ❌ 공개 저장소에 업로드 금지
- ❌ 다른 프로젝트와 공유 금지

### 4. 프로덕션 환경
- 각 환경(개발/스테이징/프로덕션)마다 **다른 키 사용**
- 정기적으로 키 로테이션 고려
- 키 유출 시 즉시 교체

## 🔄 키 생성 스크립트

프로젝트에 `scripts/generate-jwt-secrets.js` 파일을 생성하여 쉽게 키를 생성할 수 있습니다:

```javascript
const crypto = require('crypto');

console.log('🔐 JWT 시크릿 키 생성\n');
console.log('JWT_SECRET=' + crypto.randomBytes(64).toString('hex'));
console.log('JWT_REFRESH_SECRET=' + crypto.randomBytes(64).toString('hex'));
console.log('\n✅ 위의 키를 .env.local 파일에 복사하세요!');
```

실행 방법:
```bash
node scripts/generate-jwt-secrets.js
```

## ✅ 설정 확인

환경 변수를 설정한 후:

1. **개발 서버 재시작**:
   ```bash
   npm run dev
   ```

2. **로그인 테스트**:
   - 로그인 API 호출
   - 토큰이 정상적으로 발급되는지 확인

3. **에러 확인**:
   - 콘솔에 JWT 관련 에러가 없는지 확인
   - "Invalid or expired token" 에러가 발생하면 키가 올바른지 확인

## 🐛 문제 해결

### 문제: "Invalid or expired token" 에러

**원인**: JWT 시크릿 키가 일치하지 않음

**해결**:
1. `.env.local` 파일의 키 확인
2. 서버 재시작
3. 브라우저 쿠키/로컬스토리지 초기화

### 문제: 환경 변수가 읽히지 않음

**원인**: Next.js는 서버 시작 시 환경 변수를 읽음

**해결**:
1. `.env.local` 파일이 프로젝트 루트에 있는지 확인
2. 개발 서버 완전히 종료 후 재시작
3. 파일 이름이 정확한지 확인 (`.env.local`)

## 📚 참고 자료

- [JWT.io](https://jwt.io/) - JWT 디버거 및 정보
- [Next.js Environment Variables](https://nextjs.org/docs/basic-features/environment-variables)
- [OWASP JWT Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html)

