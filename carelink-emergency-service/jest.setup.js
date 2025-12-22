require('@testing-library/jest-dom')

// Node.js 환경에서 fetch 사용 가능하도록
if (typeof globalThis.fetch === 'undefined') {
  const fetch = require('node-fetch');
  globalThis.fetch = fetch;
  globalThis.Request = fetch.Request;
  globalThis.Response = fetch.Response;
}

