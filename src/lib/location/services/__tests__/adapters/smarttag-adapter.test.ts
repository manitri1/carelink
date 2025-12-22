import { SmartTagAdapter } from '../../adapters/smarttag-adapter';
import type { LocationData } from '../../../types';

describe('SmartTagAdapter', () => {
  let adapter: SmartTagAdapter;

  beforeEach(() => {
    adapter = new SmartTagAdapter();
  });

  describe('getServiceName', () => {
    it('should return "smarttag"', () => {
      expect(adapter.getServiceName()).toBe('smarttag');
    });
  });

  describe('parseLocationData', () => {
    it('should parse SmartTagData format with location object', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          altitude: 50,
          accuracy: 10,
          timestamp: '2025-01-15T10:30:00Z',
          speed: 5,
          heading: 90,
        },
        batteryLevel: 85,
      };

      const result = adapter.parseLocationData(rawData);

      expect(result.latitude).toBe(37.5665);
      expect(result.longitude).toBe(126.9780);
      expect(result.altitude).toBe(50);
      expect(result.accuracy).toBe(10);
      expect(result.speed).toBe(5);
      expect(result.heading).toBe(90);
      expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should parse direct location data format', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        latitude: 37.5665,
        longitude: 126.9780,
        accuracy: 10,
        timestamp: '2025-01-15T10:30:00Z',
      };

      const result = adapter.parseLocationData(rawData);

      expect(result.latitude).toBe(37.5665);
      expect(result.longitude).toBe(126.9780);
      expect(result.accuracy).toBe(10);
    });

    it('should throw error for invalid data format', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        // missing location data
      };

      expect(() => adapter.parseLocationData(rawData)).toThrow();
    });
  });

  describe('extractDeviceId', () => {
    it('should extract deviceId', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        location: { latitude: 37.5665, longitude: 126.9780 },
      };

      expect(adapter.extractDeviceId(rawData)).toBe('TEST-DEVICE-001');
    });

    it('should extract device_id (snake_case)', () => {
      const rawData = {
        device_id: 'TEST-DEVICE-001',
        location: { latitude: 37.5665, longitude: 126.9780 },
      };

      expect(adapter.extractDeviceId(rawData)).toBe('TEST-DEVICE-001');
    });

    it('should throw error when deviceId is missing', () => {
      const rawData = {
        location: { latitude: 37.5665, longitude: 126.9780 },
      };

      expect(() => adapter.extractDeviceId(rawData)).toThrow();
    });
  });

  describe('extractBatteryLevel', () => {
    it('should extract batteryLevel', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        batteryLevel: 85,
      };

      expect(adapter.extractBatteryLevel(rawData)).toBe(85);
    });

    it('should extract battery_level (snake_case)', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
        battery_level: 75,
      };

      expect(adapter.extractBatteryLevel(rawData)).toBe(75);
    });

    it('should return undefined when battery level is missing', () => {
      const rawData = {
        deviceId: 'TEST-DEVICE-001',
      };

      expect(adapter.extractBatteryLevel(rawData)).toBeUndefined();
    });
  });

  describe('validateLocationData', () => {
    it('should validate correct location data', () => {
      const location: LocationData = {
        latitude: 37.5665,
        longitude: 126.9780,
        timestamp: new Date(),
        accuracy: 10,
        speed: 5,
        heading: 90,
      };

      expect(adapter.validateLocationData(location)).toBe(true);
    });

    it('should reject invalid latitude', () => {
      const location: LocationData = {
        latitude: 100, // invalid
        longitude: 126.9780,
        timestamp: new Date(),
      };

      expect(adapter.validateLocationData(location)).toBe(false);
    });

    it('should reject invalid longitude', () => {
      const location: LocationData = {
        latitude: 37.5665,
        longitude: 200, // invalid
        timestamp: new Date(),
      };

      expect(adapter.validateLocationData(location)).toBe(false);
    });

    it('should reject invalid timestamp', () => {
      const location: LocationData = {
        latitude: 37.5665,
        longitude: 126.9780,
        timestamp: new Date('invalid'), // invalid
      };

      expect(adapter.validateLocationData(location)).toBe(false);
    });
  });
});

