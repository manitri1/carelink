import { TraccarAdapter } from '../../adapters/traccar-adapter';
import type { LocationData } from '../../../types';

describe('TraccarAdapter', () => {
  let adapter: TraccarAdapter;

  beforeEach(() => {
    adapter = new TraccarAdapter();
  });

  describe('getServiceName', () => {
    it('should return "traccar"', () => {
      expect(adapter.getServiceName()).toBe('traccar');
    });
  });

  describe('parseLocationData', () => {
    it('should parse Traccar position data', () => {
      const rawData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
        altitude: 50,
        accuracy: 10,
        fixTime: '2025-01-15T10:30:00Z',
        speed: 5,
        course: 90,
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

    it('should parse Unix timestamp', () => {
      const rawData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
        fixTime: 1705312200000, // Unix timestamp in milliseconds
      };

      const result = adapter.parseLocationData(rawData);

      expect(result.timestamp).toBeInstanceOf(Date);
      expect(result.timestamp.getTime()).toBe(1705312200000);
    });

    it('should throw error for missing latitude or longitude', () => {
      const rawData = {
        deviceId: '12345',
        // missing latitude and longitude
      };

      expect(() => adapter.parseLocationData(rawData)).toThrow();
    });
  });

  describe('extractDeviceId', () => {
    it('should extract deviceId', () => {
      const rawData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(adapter.extractDeviceId(rawData)).toBe('12345');
    });

    it('should extract device.id', () => {
      const rawData = {
        device: { id: '12345' },
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(adapter.extractDeviceId(rawData)).toBe('12345');
    });

    it('should extract device_id', () => {
      const rawData = {
        device_id: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(adapter.extractDeviceId(rawData)).toBe('12345');
    });

    it('should throw error when deviceId is missing', () => {
      const rawData = {
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(() => adapter.extractDeviceId(rawData)).toThrow();
    });
  });

  describe('extractBatteryLevel', () => {
    it('should extract batteryLevel', () => {
      const rawData = {
        deviceId: '12345',
        batteryLevel: 85,
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(adapter.extractBatteryLevel(rawData)).toBe(85);
    });

    it('should extract battery', () => {
      const rawData = {
        deviceId: '12345',
        battery: 75,
        latitude: 37.5665,
        longitude: 126.9780,
      };

      expect(adapter.extractBatteryLevel(rawData)).toBe(75);
    });

    it('should return undefined when battery level is missing', () => {
      const rawData = {
        deviceId: '12345',
        latitude: 37.5665,
        longitude: 126.9780,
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
  });
});

