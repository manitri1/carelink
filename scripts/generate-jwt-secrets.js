const crypto = require('crypto');

console.log('🔐 JWT 시크릿 키 생성\n');
console.log('다음 키를 .env.local 파일에 복사하세요:\n');
console.log('JWT_SECRET=' + crypto.randomBytes(64).toString('hex'));
console.log('JWT_REFRESH_SECRET=' + crypto.randomBytes(64).toString('hex'));
console.log('\n✅ 키 생성 완료!');

