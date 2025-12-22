/**
 * SmartThings 기기 동기화 서비스
 * 등록된 기기 목록을 조회하고 위치 데이터를 폴링하여 저장
 */

import { getDevices, getDeviceLocation } from './api';
import { findDevicesByUserId } from '@/lib/location/db';
import { saveLocationData } from '@/lib/location/db';
import type { SmartTagData } from '@/lib/location/types';
import type { SmartThingsDeviceStatus } from './types';

/**
 * 사용자의 등록된 기기와 SmartThings 기기를 동기화
 */
export async function syncDevices(userId: string): Promise<void> {
  try {
    console.log(`[SmartThings Sync] Starting device sync for user ${userId}`);
    
    // 1. SmartThings에서 기기 목록 조회
    const smartThingsDevices = await getDevices(userId);
    console.log(`[SmartThings Sync] Found ${smartThingsDevices.length} devices in SmartThings`);
    
    // 2. 데이터베이스에서 등록된 기기 조회
    const registeredDevices = await findDevicesByUserId(userId);
    console.log(`[SmartThings Sync] Found ${registeredDevices.length} registered devices`);
    
    // 3. 등록된 기기 중 SmartThings 기기와 매칭되는 것만 위치 데이터 조회
    const deviceMap = new Map(
      smartThingsDevices.map(device => [device.deviceId, device])
    );
    
    const matchingDevices = registeredDevices.filter(device => 
      deviceMap.has(device.deviceId)
    );
    
    console.log(`[SmartThings Sync] Found ${matchingDevices.length} matching devices`);
    
    // 4. 각 기기의 위치 데이터 조회 및 저장
    for (const device of matchingDevices) {
      try {
        const status = await getDeviceLocation(userId, device.deviceId);
        
        if (!status || !status.location) {
          console.warn(
            `[SmartThings Sync] No location data for device ${device.deviceId}`
          );
          continue;
        }
        
        // 위치 데이터를 SmartTagData 형식으로 변환
        const smartTagData: SmartTagData = {
          deviceId: device.deviceId,
          location: {
            latitude: status.location.latitude,
            longitude: status.location.longitude,
            altitude: status.location.altitude,
            accuracy: status.location.accuracy,
            timestamp: status.location.timestamp,
          },
          batteryLevel: status.batteryLevel || device.batteryLevel,
          signalStrength: status.signalStrength,
        };
        
        // 위치 데이터 저장
        await saveLocationData(smartTagData);
        
        console.log(
          `[SmartThings Sync] Saved location for device ${device.deviceId}: ` +
          `${status.location.latitude}, ${status.location.longitude}`
        );
      } catch (error) {
        console.error(
          `[SmartThings Sync] Error syncing device ${device.deviceId}:`,
          error
        );
        // 개별 기기 오류는 전체 동기화를 중단하지 않음
      }
    }
    
    console.log(`[SmartThings Sync] Device sync completed for user ${userId}`);
  } catch (error) {
    console.error(`[SmartThings Sync] Sync failed for user ${userId}:`, error);
    throw error;
  }
}

/**
 * 특정 기기의 위치 데이터만 동기화
 */
export async function syncDeviceLocation(
  userId: string,
  deviceId: string
): Promise<void> {
  try {
    const status = await getDeviceLocation(userId, deviceId);
    
    if (!status || !status.location) {
      console.warn(
        `[SmartThings Sync] No location data for device ${deviceId}`
      );
      return;
    }
    
    // 기기 정보 조회
    const devices = await findDevicesByUserId(userId);
    const device = devices.find(d => d.deviceId === deviceId);
    
    if (!device) {
      console.warn(
        `[SmartThings Sync] Device ${deviceId} not found in database`
      );
      return;
    }
    
    // 위치 데이터 저장
    const smartTagData: SmartTagData = {
      deviceId,
      location: {
        latitude: status.location.latitude,
        longitude: status.location.longitude,
        altitude: status.location.altitude,
        accuracy: status.location.accuracy,
        timestamp: status.location.timestamp,
      },
      batteryLevel: status.batteryLevel || device.batteryLevel,
      signalStrength: status.signalStrength,
    };
    
    await saveLocationData(smartTagData);
    
    console.log(
      `[SmartThings Sync] Saved location for device ${deviceId}: ` +
      `${status.location.latitude}, ${status.location.longitude}`
    );
  } catch (error) {
    console.error(
      `[SmartThings Sync] Error syncing device location ${deviceId}:`,
      error
    );
    throw error;
  }
}

