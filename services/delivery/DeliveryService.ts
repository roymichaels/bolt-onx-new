import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { eventEmitter } from '@/utils';
import {
  DriverInfo,
  DeliveryAssignment,
  LocationCoordinates,
} from '@/types/delivery';

export class DeliveryService {
  static async registerDriver(userId: string, vehicleType: string): Promise<DriverInfo> {
    const driver: DriverInfo = {
      id: userId,
      userId,
      vehicleType,
      isAvailable: true,
      createdAt: new Date().toISOString(),
    };
    await gun.get('onx_drivers').get(userId).put(driver);
    return driver;
  }

  static async updateDriverLocation(driverId: string, location: LocationCoordinates) {
    gun
      .get('onx_driver_locations')
      .get(driverId)
      .put({ ...location, updatedAt: new Date().toISOString() });
    eventEmitter.emit('driver_location_changed', { driverId, location });
  }

  static async assignOrderToDriver(orderId: string, driverId: string): Promise<DeliveryAssignment> {
    const assignment: DeliveryAssignment = {
      orderId,
      driverId,
      assignedAt: new Date().toISOString(),
    };
    await gun.get('onx_delivery_assignments').get(orderId).put(assignment);
    return assignment;
  }

  static subscribeToDriverLocation(
    driverId: string,
    callback: (location: LocationCoordinates) => void,
  ) {
    const ref = gun.get('onx_driver_locations').get(driverId);
    const listener = ref.on((data: any) => {
      if (data && data.latitude && data.longitude) {
        callback({ latitude: data.latitude, longitude: data.longitude });
      }
    });
    return () => listener.off();
  }
}
