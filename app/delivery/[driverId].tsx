import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { DeliveryService } from '@/services/delivery/DeliveryService';
import { LocationCoordinates } from '@/types/delivery';

let MapView: any = View;
let Marker: any = () => null;

if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
}

export default function TrackDriverScreen() {
  const { driverId } = useLocalSearchParams<{ driverId: string }>();
  const [location, setLocation] = useState<LocationCoordinates>({
    latitude: 37.78825,
    longitude: -122.4324,
  });

  useEffect(() => {
    if (!driverId) return;
    const unsubscribe = DeliveryService.subscribeToDriverLocation(
      driverId,
      (loc) => {
        setLocation(loc);
      }
    );
    return () => {
      unsubscribe && unsubscribe();
    };
  }, [driverId]);

  if (Platform.OS === 'web') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Map view is not supported on web.</Text>
      </View>
    );
  }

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
