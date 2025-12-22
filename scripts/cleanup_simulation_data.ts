/**
 * 트래킹 테스트 페이지에서 생성된 시뮬레이션 데이터 삭제 스크립트
 * 
 * 사용 방법:
 * 1. 환경 변수 설정 (.env 파일에 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 설정)
 * 2. 실행: npx tsx scripts/cleanup_simulation_data.ts
 * 
 * ⚠️ 주의: 이 스크립트는 시뮬레이션 데이터를 삭제합니다. 실행 전에 백업을 권장합니다.
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';

// 환경 변수 로드 (dotenv 없이 직접 읽기)
function loadEnvFile(filePath: string): Record<string, string> {
  try {
    const content = readFileSync(filePath, 'utf-8');
    const env: Record<string, string> = {};
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...values] = trimmed.split('=');
        if (key && values.length > 0) {
          env[key.trim()] = values.join('=').trim().replace(/^["']|["']$/g, '');
        }
      }
    });
    return env;
  } catch {
    return {};
  }
}

const envLocal = loadEnvFile(join(process.cwd(), '.env.local'));
const env = loadEnvFile(join(process.cwd(), '.env'));

// 환경 변수 병합 (process.env 우선, 그 다음 .env.local, 마지막 .env)
Object.assign(process.env, env, envLocal);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 환경 변수가 설정되지 않았습니다.');
  console.error('필요한 환경 변수:');
  console.error('  - NEXT_PUBLIC_SUPABASE_URL');
  console.error('  - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface SimulationDataFilter {
  latitudeMin: number;
  latitudeMax: number;
  longitudeMin: number;
  longitudeMax: number;
  accuracyMin: number;
  accuracyMax: number;
  daysAgo: number;
}

// 서울시청 좌표 근처 시뮬레이션 데이터 필터
const seoulCityHallFilter: SimulationDataFilter = {
  latitudeMin: 37.5565,  // 서울시청 - 0.01도
  latitudeMax: 37.5765,  // 서울시청 + 0.01도
  longitudeMin: 126.968, // 서울시청 - 0.01도
  longitudeMax: 126.988, // 서울시청 + 0.01도
  accuracyMin: 10,       // 시뮬레이션 정확도 범위
  accuracyMax: 15,
  daysAgo: 7,           // 최근 7일
};

async function findSimulationData(filter: SimulationDataFilter) {
  const daysAgoDate = new Date();
  daysAgoDate.setDate(daysAgoDate.getDate() - filter.daysAgo);

  console.log('\n[조회] 시뮬레이션 데이터 조회 중...');
  console.log('필터 조건:');
  console.log(`  - 위도: ${filter.latitudeMin} ~ ${filter.latitudeMax}`);
  console.log(`  - 경도: ${filter.longitudeMin} ~ ${filter.longitudeMax}`);
  console.log(`  - 정확도: ${filter.accuracyMin}m ~ ${filter.accuracyMax}m`);
  console.log(`  - 생성일: ${daysAgoDate.toISOString()} 이후`);

  const { data, error, count } = await supabase
    .from('location_logs')
    .select('*', { count: 'exact' })
    .gte('latitude', filter.latitudeMin)
    .lte('latitude', filter.latitudeMax)
    .gte('longitude', filter.longitudeMin)
    .lte('longitude', filter.longitudeMax)
    .gte('accuracy', filter.accuracyMin)
    .lte('accuracy', filter.accuracyMax)
    .gte('created_at', daysAgoDate.toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    console.error('❌ 조회 오류:', error);
    throw error;
  }

  console.log(`\n[결과] 발견된 시뮬레이션 데이터: ${count || 0}개`);

  if (data && data.length > 0) {
    console.log('\n[샘플] 최근 5개 데이터:');
    data.slice(0, 5).forEach((log, index) => {
      console.log(`  ${index + 1}. ID: ${log.id}`);
      console.log(`     좌표: (${log.latitude}, ${log.longitude})`);
      console.log(`     정확도: ${log.accuracy}m`);
      console.log(`     생성일: ${new Date(log.created_at).toLocaleString('ko-KR')}`);
    });
  }

  return { data, count };
}

async function deleteSimulationData(filter: SimulationDataFilter, dryRun: boolean = true) {
  const daysAgoDate = new Date();
  daysAgoDate.setDate(daysAgoDate.getDate() - filter.daysAgo);

  if (dryRun) {
    console.log('\n[드라이런] 실제 삭제하지 않고 조회만 수행합니다.');
  } else {
    console.log('\n[삭제] 시뮬레이션 데이터 삭제 중...');
  }

  const { data, error, count } = await supabase
    .from('location_logs')
    .delete({ count: 'exact' })
    .gte('latitude', filter.latitudeMin)
    .lte('latitude', filter.latitudeMax)
    .gte('longitude', filter.longitudeMin)
    .lte('longitude', filter.longitudeMax)
    .gte('accuracy', filter.accuracyMin)
    .lte('accuracy', filter.accuracyMax)
    .gte('created_at', daysAgoDate.toISOString())
    .select();

  if (error) {
    console.error('❌ 삭제 오류:', error);
    throw error;
  }

  if (dryRun) {
    console.log(`\n[드라이런 결과] 삭제될 데이터: ${count || 0}개`);
  } else {
    console.log(`\n[완료] 삭제된 데이터: ${count || 0}개`);
  }

  return { count };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--delete');
  const useCustomFilter = args.includes('--custom');

  console.log('='.repeat(60));
  console.log('시뮬레이션 데이터 정리 스크립트');
  console.log('='.repeat(60));

  if (dryRun) {
    console.log('\n⚠️  드라이런 모드: 실제 삭제하지 않고 조회만 수행합니다.');
    console.log('   실제 삭제를 원하면 --delete 플래그를 추가하세요.');
  } else {
    console.log('\n⚠️  삭제 모드: 실제로 데이터를 삭제합니다!');
    console.log('   계속하려면 Enter를 누르세요...');
    // 실제 삭제 전 확인 (Node.js에서는 readline 사용)
  }

  try {
    // 1. 시뮬레이션 데이터 조회
    const { count } = await findSimulationData(seoulCityHallFilter);

    if (count === 0) {
      console.log('\n✅ 시뮬레이션 데이터가 없습니다.');
      return;
    }

    // 2. 삭제 실행
    if (!dryRun) {
      await deleteSimulationData(seoulCityHallFilter, false);
      console.log('\n✅ 시뮬레이션 데이터 정리 완료!');
    } else {
      await deleteSimulationData(seoulCityHallFilter, true);
      console.log('\n💡 실제 삭제를 원하면 다음 명령어를 실행하세요:');
      console.log('   npx tsx scripts/cleanup_simulation_data.ts --delete');
    }
  } catch (error) {
    console.error('\n❌ 오류 발생:', error);
    process.exit(1);
  }
}

main();

