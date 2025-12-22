import { NextRequest, NextResponse } from 'next/server';
import {
  findPatientById,
  updatePatient,
  deletePatient,
} from '@/lib/location/db';
import { verifyAccessToken } from '@/lib/auth/jwt';
import type { Patient } from '@/lib/location/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const { patientId } = await params;
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    const patient = await findPatientById(patientId);

    if (!patient) {
      return NextResponse.json(
        { error: '환자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 권한 확인: 자신의 환자만 조회 가능
    if (patient.userId !== payload.userId) {
      return NextResponse.json(
        { error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ patient }, { status: 200 });
  } catch (error) {
    console.error('Get patient error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get patient',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const { patientId } = await params;
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    const existingPatient = await findPatientById(patientId);
    if (!existingPatient) {
      return NextResponse.json(
        { error: '환자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 권한 확인
    if (existingPatient.userId !== payload.userId) {
      return NextResponse.json(
        { error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const updateData: Partial<Omit<Patient, 'id' | 'userId' | 'createdAt'>> = {
      name: body.name,
      age: body.age,
      gender: body.gender,
      diagnosis: body.diagnosis,
      emergencyContact: body.emergencyContact,
      emergencyPhone: body.emergencyPhone,
    };

    const patient = await updatePatient(patientId, updateData);

    if (!patient) {
      return NextResponse.json(
        { error: '환자 정보 수정에 실패했습니다.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ patient }, { status: 200 });
  } catch (error) {
    console.error('Update patient error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to update patient',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const { patientId } = await params;
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    const existingPatient = await findPatientById(patientId);
    if (!existingPatient) {
      return NextResponse.json(
        { error: '환자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 권한 확인
    if (existingPatient.userId !== payload.userId) {
      return NextResponse.json(
        { error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    const deleted = await deletePatient(patientId);

    if (!deleted) {
      return NextResponse.json(
        { error: '환자 삭제에 실패했습니다.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Delete patient error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to delete patient',
      },
      { status: 500 }
    );
  }
}

