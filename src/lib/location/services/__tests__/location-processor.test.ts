import { LocationProcessor } from '../../location-processor';
import type { LocationServiceProvider } from '../../location-service.interface';

// Mock the database module
jest.mock('../../../db', () => ({
  saveLocationData: jest.fn(),
  findDeviceByDeviceId: jest.fn(),
}));

import { saveLocationData, findDeviceByDeviceId } from '../../../db';
import type { Device, LocationLog } from '../../../types';

describe('LocationProcessor', () => {
  let processor: LocationProcessor;
  const mockDevice: Device = {
    id: 'device-1',
    patientId: 'patient-1',
    deviceId: 'TEST-DEVICE-001',
    deviceType: 'GPS',
    batteryLevel: 85,
    lastSeen: new Date(),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockLocationLog: LocationLog = {
    id: 'log-1',
    patientId: 'patient-1',
    deviceId: 'device-1',
    latitude: 37.5665,
    longitude: 126.9780,
    accuracy: 10,
    batteryLevel: 85,
    timestamp: new Date(),
    createdAt: new Date(),
  };

  beforeEach(() => {
    processor = new LocationProcessor();
    jest.clearAllMocks();

    (findDeviceByDeviceId as jest.Mock).mockResolvedValue(mockDevice);
    (saveLocationData as jest.Mock).mockResolvedValue(mockLocationLog);
  });

  describe('processLocationData', () => {
    it('should process Smart Tag data successfully', async () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          accuracy: 10,
          timestamp: new Date().toISOString(),
        },
        batteryLevel: 85,
      };

      const result = await processor.processLocationData(rawData, 'smarttag');

      expect(result.success).toBe(true);
      expect(result.serviceName).toBe('smarttag');
      expect(result.locationLogId).toBe('log-1');
      expect(saveLocationData).toHaveBeenCalled();
    });

    it('should process Traccar data successfully', async () => {
      const rawData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
        fixTime: new Date().toISOString(),
        speed: 5,
        course: 90,
      };

      const result = await processor.processLocationData(rawData, 'traccar');

      expect(result.success).toBe(true);
      expect(result.serviceName).toBe('traccar');
      expect(result.locationLogId).toBe('log-1');
      expect(saveLocationData).toHaveBeenCalled();
    });

    it('should auto-detect service provider', async () => {
      // Traccar 형식 데이터
      const traccarData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
        fixTime: new Date().toISOString(),
      };

      const result = await processor.processLocationData(traccarData);

      expect(result.success).toBe(true);
      expect(result.serviceName).toBe('traccar');
    });

    it('should handle missing deviceId', async () => {
      const rawData = {
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
        },
      };

      const result = await processor.processLocationData(rawData, 'smarttag');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Device ID');
    });

    it('should handle invalid location data', async () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        location: {
          latitude: 200, // invalid
          longitude: 126.9780,
        },
      };

      const result = await processor.processLocationData(rawData, 'smarttag');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid');
    });

    it('should handle device not found', async () => {
      (findDeviceByDeviceId as jest.Mock).mockResolvedValue(null);

      const rawData = {
        deviceId: 'NON-EXISTENT',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
        },
      };

      const result = await processor.processLocationData(rawData, 'smarttag');

      expect(result.success).toBe(false);
    });
  });

  describe('detectServiceProvider', () => {
    it('should detect Traccar format', async () => {
      const traccarData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
        fixTime: new Date().toISOString(),
      };

      const result = await processor.processLocationData(traccarData);

      expect(result.serviceName).toBe('traccar');
    });

    it('should detect Smart Tag format', async () => {
      const smartTagData = {
        deviceId: 'TEST-DEVICE-001',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
        },
      };

      const result = await processor.processLocationData(smartTagData);

      expect(result.serviceName).toBe('smarttag');
    });
  });

  describe('getAdapter', () => {
    it('should return SmartTagAdapter for smarttag', () => {
      const adapter = processor.getAdapter('smarttag');
      expect(adapter).toBeDefined();
      expect(adapter?.getServiceName()).toBe('smarttag');
    });

    it('should return TraccarAdapter for traccar', () => {
      const adapter = processor.getAdapter('traccar');
      expect(adapter).toBeDefined();
      expect(adapter?.getServiceName()).toBe('traccar');
    });

    it('should return undefined for unsupported provider', () => {
      const adapter = processor.getAdapter('unknown' as LocationServiceProvider);
      expect(adapter).toBeUndefined();
    });
  });

  describe('getSupportedProviders', () => {
    it('should return list of supported providers', () => {
      const providers = processor.getSupportedProviders();
      expect(providers).toContain('smarttag');
      expect(providers).toContain('traccar');
    });
  });
});

