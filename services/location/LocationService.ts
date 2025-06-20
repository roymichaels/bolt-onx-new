import * as Location from 'expo-location';
import { gun } from '@/services/gun';
import { LocationCoordinates } from '@/types/delivery';
import eventEmitter from '@/utils/eventEmitter';

export class LocationService {
  private static watcher: Location.LocationSubscription | null = null;

  static async startSharing(username: string): Promise<void> {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) {
      throw new Error('Location permission denied');
    }
    if (this.watcher) {
      this.watcher.remove();
      this.watcher = null;
    }
    this.watcher = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000,
        distanceInterval: 5,
      },
      (loc) => {
        const coords: LocationCoordinates = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        };
        gun
          .get('onx_user_locations')
          .get(username)
          .put({ ...coords, updatedAt: new Date().toISOString() });
        eventEmitter.emit('user_location_updated', { username, location: coords });
      },
    );
  }

  static stopSharing(): void {
    if (this.watcher) {
      this.watcher.remove();
      this.watcher = null;
    }
  }
}
