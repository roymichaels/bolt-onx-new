import { generateId } from '@/utils/helpers';
import { eventEmitter } from '@/utils';
import {
  DriverInfo,
  DeliveryAssignment,
  LocationCoordinates,
} from '@/types/delivery';

export class DeliveryService {
  private static locations: Record<string, LocationCoordinates> = {};
  static async registerDriver(userId: string, vehicleType: string): Promise<DriverInfo> {
    const driver: DriverInfo = {
      id: userId,
      userId,
      vehicleType,
      isAvailable: true,
      createdAt: new Date().toISOString(),
    };
    return driver;
  }

  static async updateDriverLocation(driverId: string, location: LocationCoordinates) {
    this.locations[driverId] = { ...location };
    eventEmitter.emit('driver_location_changed', { driverId, location });
  }

  static async assignOrderToDriver(orderId: string, driverId: string): Promise<DeliveryAssignment> {
    const assignment: DeliveryAssignment = {
      orderId,
      driverId,
      assignedAt: new Date().toISOString(),
    };
    return assignment;
  }

  static subscribeToDriverLocation(
    driverId: string,
    callback: (location: LocationCoordinates) => void,
  ) {
    const handler = (data: { driverId: string; location: LocationCoordinates }) => {
      if (data.driverId === driverId) {
        callback(data.location);
      }
    };
    const off = eventEmitter.on('driver_location_changed', handler);
    return off;
  }
}
