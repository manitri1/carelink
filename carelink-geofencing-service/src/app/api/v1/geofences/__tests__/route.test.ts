import { GET, POST } from '../route';
import { NextRequest } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

const circleGeofences = JSON.parse(
  readFileSync(join(__dirname, '../../../../../../tests/data/circle_geofences.json'), 'utf-8')
);
const polygonGeofences = JSON.parse(
  readFileSync(join(__dirname, '../../../../../../tests/data/polygon_geofences.json'), 'utf-8')
);

// Mock database
jest.mock('@/lib/geofencing/db', () => ({
  findActiveGeofencesByPatientId: jest.fn(),
  createGeofence: jest.fn(),
  findGeofenceById: jest.fn(),
  updateGeofence: jest.fn(),
  deleteGeofence: jest.fn(),
}));

describe('Geo-fence API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/geofences', () => {
    it('should return geofences for patient', async () => {
      const { findActiveGeofencesByPatientId } = require('@/lib/geofencing/db');

      // Mock: Geo-fence 목록 반환
      findActiveGeofencesByPatientId.mockResolvedValue([
        circleGeofences[0],
        polygonGeofences[0],
      ]);

      const request = new NextRequest(
        'http://localhost:3001/api/v1/geofences?patientId=550e8400-e29b-41d4-a716-446655440000'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.geoFences)).toBe(true);
      expect(data.geoFences.length).toBe(2);
    });

    it('should return error when patientId is missing', async () => {
      const request = new NextRequest(
        'http://localhost:3001/api/v1/geofences'
      );

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('patientId is required');
    });
  });

  describe('POST /api/v1/geofences', () => {
    it('should create circle geofence', async () => {
      const { createGeofence } = require('@/lib/geofencing/db');

      const newGeofence = {
        ...circleGeofences[0],
        id: 'new-id',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      createGeofence.mockResolvedValue(newGeofence);

      const request = new NextRequest('http://localhost:3001/api/v1/geofences', {
        method: 'POST',
        body: JSON.stringify({
          patientId: circleGeofences[0].patientId,
          userId: circleGeofences[0].userId,
          name: circleGeofences[0].name,
          type: circleGeofences[0].type,
          geometry: circleGeofences[0].geometry,
          isActive: circleGeofences[0].isActive,
          bufferDistance: circleGeofences[0].bufferDistance,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.geoFence).toBeDefined();
      expect(data.geoFence.type).toBe('circle');
    });

    it('should create polygon geofence', async () => {
      const { createGeofence } = require('@/lib/geofencing/db');

      const newGeofence = {
        ...polygonGeofences[0],
        id: 'new-id',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      createGeofence.mockResolvedValue(newGeofence);

      const request = new NextRequest('http://localhost:3001/api/v1/geofences', {
        method: 'POST',
        body: JSON.stringify({
          patientId: polygonGeofences[0].patientId,
          userId: polygonGeofences[0].userId,
          name: polygonGeofences[0].name,
          type: polygonGeofences[0].type,
          geometry: polygonGeofences[0].geometry,
          isActive: polygonGeofences[0].isActive,
          bufferDistance: polygonGeofences[0].bufferDistance,
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.geoFence).toBeDefined();
      expect(data.geoFence.type).toBe('polygon');
    });

    it('should return error for invalid request data', async () => {
      const request = new NextRequest('http://localhost:3001/api/v1/geofences', {
        method: 'POST',
        body: JSON.stringify({
          patientId: 'invalid-uuid',
          name: 'Test',
          type: 'circle',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid request data');
    });
  });
});

