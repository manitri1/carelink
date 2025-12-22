import { POST } from '../route';
import { NextRequest } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

const locationDataInside = JSON.parse(
  readFileSync(join(__dirname, '../../../../../../tests/data/location_data_inside.json'), 'utf-8')
);
const locationDataOutside = JSON.parse(
  readFileSync(join(__dirname, '../../../../../../tests/data/location_data_outside.json'), 'utf-8')
);

// Mock geofencing engine
jest.mock('@/lib/geofencing/engine', () => ({
  findExitedGeofences: jest.fn(),
}));

// Mock database
jest.mock('@/lib/geofencing/db', () => ({
  findActiveGeofencesByPatientId: jest.fn(),
}));

describe('Check API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return exited: false for inside location', async () => {
    const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');
    const { findExitedGeofences } = require('@/lib/geofencing/engine');

    // Mock: 활성 Geo-fence 반환
    findActiveGeofencesByPatientId.mockResolvedValue([
      {
        id: '1',
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        type: 'circle',
        geometry: { type: 'Point', coordinates: [126.978, 37.5665] },
        radius: 100,
        bufferDistance: 10,
        isActive: true,
      },
    ]);

    // Mock: 이탈하지 않음
    findExitedGeofences.mockResolvedValue([]);

    const location = locationDataInside[0];
    const request = new NextRequest('http://localhost:3001/api/v1/check', {
      method: 'POST',
      body: JSON.stringify({
        patientId: location.patientId,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.exited).toBe(false);
    expect(data.exitedGeofences).toEqual([]);
  });

  it('should return exited: true for outside location', async () => {
    const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');
    const { findExitedGeofences } = require('@/lib/geofencing/engine');

    // Mock: 활성 Geo-fence 반환
    findActiveGeofencesByPatientId.mockResolvedValue([
      {
        id: '1',
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        type: 'circle',
        geometry: { type: 'Point', coordinates: [126.978, 37.5665] },
        radius: 100,
        bufferDistance: 10,
        isActive: true,
      },
    ]);

    // Mock: 이탈 감지
    findExitedGeofences.mockResolvedValue([
      {
        geoFence: {
          id: '1',
          name: '집 (Circle)',
        },
        distance: 115.5,
      },
    ]);

    const location = locationDataOutside[0];
    const request = new NextRequest('http://localhost:3001/api/v1/check', {
      method: 'POST',
      body: JSON.stringify({
        patientId: location.patientId,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.exited).toBe(true);
    expect(data.exitedGeofences.length).toBeGreaterThan(0);
  });

  it('should return error for invalid request data', async () => {
    const request = new NextRequest('http://localhost:3001/api/v1/check', {
      method: 'POST',
      body: JSON.stringify({
        patientId: 'invalid-uuid',
        latitude: 37.5665,
        longitude: 126.9780,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBeDefined();
  });

  it('should return message when no active geofences found', async () => {
    const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');

    // Mock: 활성 Geo-fence 없음
    findActiveGeofencesByPatientId.mockResolvedValue([]);

    const request = new NextRequest('http://localhost:3001/api/v1/check', {
      method: 'POST',
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        latitude: 37.5665,
        longitude: 126.9780,
        accuracy: 10.0,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.exited).toBe(false);
    expect(data.message).toBe('No active geofences found');
  });
});

