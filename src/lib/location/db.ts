// 환경 변수에 따라 Supabase 또는 인메모리 DB 사용
const USE_SUPABASE = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL && 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

let dbModule: any;

if (USE_SUPABASE) {
  dbModule = require('./db-supabase');
} else {
  dbModule = require('./db-memory');
}

export const {
  createPatient,
  findPatientById,
  findPatientsByUserId,
  updatePatient,
  deletePatient,
  createDevice,
  findDeviceById,
  findDeviceByDeviceId,
  findDevicesByPatientId,
  findDevicesByUserId,
  findDevicesByLocationServiceProvider,
  deleteDevice,
  updateDevice,
  saveLocationData,
  findLocationLogsByPatientId,
  findLatestLocationByPatientId,
  findLocationLogsByDateRange,
} = dbModule;
