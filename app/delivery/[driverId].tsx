import React, { useEffect, useState } from 'react';
import MapView, { Marker } from 'react-native-maps';
import { useLocalSearchParams } from 'expo-router';
import { DeliveryService } from '@/services/delivery/DeliveryService';
import { LocationCoordinates } from '@/types/delivery';

export default function TrackDriverScreen() {
  const { driverId } = useLocalSearchParams<{ driverId: string }>();
  const [location, setLocation] = useState<LocationCoordinates>({
    latitude: 37.78825,
    longitude: -122.4324,
  });

  useEffect(() => {
    if (!driverId) return;
    const unsubscribe = DeliveryService.subscribeToDriverLocation(driverId, loc => {
      setLocation(loc);
    });
    return () => {
      unsubscribe && unsubscribe();
    };
  }, [driverId]);

  return (
    <MapView
      style={{ flex: 1 }}
      initialRegion={{
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
    >
      <Marker coordinate={location} title="Driver" />
    </MapView>
  );
}
