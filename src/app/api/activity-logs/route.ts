import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { z } from 'zod';
import type { ActivityLog, CreateActivityLogRequest } from '@/lib/activity/types';

const createActivityLogSchema = z.object({
  patientId: z.string().uuid(),
  userId: z.string().uuid(),
  activityType: z.enum(['walking', 'resting', 'eating', 'medication', 'bathroom', 'other']),
  description: z.string().optional(),
  location: z
    .object({
      latitude: z.number(),
      longitude: z.number(),
    })
    .optional(),
  duration: z.number().min(0).max(1440).optional(),
  timestamp: z.string().datetime().optional(),
  mood: z.enum(['happy', 'calm', 'agitated', 'sad', 'neutral']).optional(),
  notes: z.string().max(500).optional(),
});

/**
 * GET /api/activity-logs - 활동 로그 목록 조회
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const searchParams = request.nextUrl.searchParams;
    const patientId = searchParams.get('patientId');
    const limit = parseInt(searchParams.get('limit') || '100', 10);

    if (!patientId) {
      return NextResponse.json(
        { error: 'patientId is required' },
        { status: 400 }
      );
    }

    let query = supabase
      .from('activity_logs')
      .select('*')
      .eq('patient_id', patientId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    const { data, error } = await query;

    if (error) {
      console.error('[Activity Logs API] Error fetching logs:', error);
      return NextResponse.json(
        { error: 'Failed to fetch activity logs' },
        { status: 500 }
      );
    }

    const logs: ActivityLog[] = (data || []).map((row: any) => ({
      id: row.id,
      patientId: row.patient_id,
      userId: row.user_id,
      activityType: row.activity_type,
      description: row.description,
      location: row.location
        ? {
            latitude: row.location.latitude,
            longitude: row.location.longitude,
          }
        : undefined,
      duration: row.duration,
      timestamp: new Date(row.timestamp),
      mood: row.mood,
      notes: row.notes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));

    return NextResponse.json({ logs });
  } catch (error) {
    console.error('[Activity Logs API] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/activity-logs - 활동 로그 생성
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const body = await request.json();
    const validated = createActivityLogSchema.parse(body);

    const insertData = {
      patient_id: validated.patientId,
      user_id: validated.userId,
      activity_type: validated.activityType,
      description: validated.description || null,
      location: validated.location
        ? {
            latitude: validated.location.latitude,
            longitude: validated.location.longitude,
          }
        : null,
      duration: validated.duration || null,
      timestamp: validated.timestamp
        ? new Date(validated.timestamp).toISOString()
        : new Date().toISOString(),
      mood: validated.mood || null,
      notes: validated.notes || null,
    };

    const { data, error } = await supabase
      .from('activity_logs')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('[Activity Logs API] Error creating log:', error);
      return NextResponse.json(
        { error: 'Failed to create activity log' },
        { status: 500 }
      );
    }

    const log: ActivityLog = {
      id: data.id,
      patientId: data.patient_id,
      userId: data.user_id,
      activityType: data.activity_type,
      description: data.description,
      location: data.location
        ? {
            latitude: data.location.latitude,
            longitude: data.location.longitude,
          }
        : undefined,
      duration: data.duration,
      timestamp: new Date(data.timestamp),
      mood: data.mood,
      notes: data.notes,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };

    return NextResponse.json({ log });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('[Activity Logs API] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

