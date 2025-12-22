import { NextRequest, NextResponse } from 'next/server';
import {
  createPatient,
  findPatientsByUserId,
} from '@/lib/location/db';
import { verifyAccessToken } from '@/lib/auth/jwt';
import type { Patient } from '@/lib/location/types';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = await verifyAccessToken(token);
      console.log('[Patients API] 토큰 검증 성공:', payload.userId);
    } catch (error) {
      console.error('[Patients API] 토큰 검증 실패:', error);
      return NextResponse.json(
        { error: '인증 토큰이 유효하지 않습니다.' },
        { status: 401 }
      );
    }

    console.log('[Patients API] 환자 목록 조회 시도:', payload.userId);
    const patients = await findPatientsByUserId(payload.userId);
    console.log('[Patients API] 환자 목록 조회 성공:', patients.length, '명');

    return NextResponse.json({ patients }, { status: 200 });
  } catch (error) {
    console.error('[Patients API] Get patients error:', error);
    console.error('[Patients API] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get patients',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = await verifyAccessToken(token);
      console.log('[Patients API] 토큰 검증 성공:', payload.userId);
    } catch (error) {
      console.error('[Patients API] 토큰 검증 실패:', error);
      return NextResponse.json(
        { error: '인증 토큰이 유효하지 않습니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const patientData: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'> = {
      userId: payload.userId,
      name: body.name,
      age: body.age,
      gender: body.gender,
      diagnosis: body.diagnosis,
      emergencyContact: body.emergencyContact,
      emergencyPhone: body.emergencyPhone,
    };

    if (!patientData.name) {
      return NextResponse.json(
        { error: '환자 이름은 필수입니다.' },
        { status: 400 }
      );
    }

    const patient = await createPatient(patientData);

    return NextResponse.json({ patient }, { status: 201 });
  } catch (error) {
    console.error('[Patients API] Create patient error:', error);
    console.error('[Patients API] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to create patient',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

