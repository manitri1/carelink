import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { findPatientById, updatePatient } from '@/lib/location/db';

/**
 * GET: 환자의 위치 저장 모드 조회
 * GET /api/patients/[patientId]/location-mode
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const { patientId } = await params;
    const patient = await findPatientById(patientId);

    if (!patient) {
      return NextResponse.json(
        { error: '환자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      patientId,
      locationSaveMode: patient.locationSaveMode || 'save',
    });
  } catch (error) {
    console.error('[Location Mode API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '위치 저장 모드를 조회할 수 없습니다.',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH: 환자의 위치 저장 모드 설정
 * PATCH /api/patients/[patientId]/location-mode
 * Body: { locationSaveMode: 'save' | 'realtime' }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const { patientId } = await params;
    const body = await request.json();
    const { locationSaveMode } = body;

    if (!locationSaveMode || !['save', 'realtime'].includes(locationSaveMode)) {
      return NextResponse.json(
        { error: '유효하지 않은 locationSaveMode입니다. "save" 또는 "realtime"만 허용됩니다.' },
        { status: 400 }
      );
    }

    const patient = await updatePatient(patientId, {
      locationSaveMode,
    });

    if (!patient) {
      return NextResponse.json(
        { error: '환자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    console.log(`[Location Mode API] 위치 저장 모드 변경: patientId=${patientId}, mode=${locationSaveMode}`);

    return NextResponse.json({
      patientId,
      locationSaveMode: patient.locationSaveMode,
    });
  } catch (error) {
    console.error('[Location Mode API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '위치 저장 모드를 설정할 수 없습니다.',
      },
      { status: 500 }
    );
  }
}

