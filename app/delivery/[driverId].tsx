import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import i18n from '@/i18n';
import { useLocalSearchParams } from 'expo-router';
import { DeliveryService } from '@/services/delivery/DeliveryService';
import { LocationCoordinates } from '@/types/delivery';

type MapComponents = {
  MapView: React.ComponentType<any>;
  Marker: React.ComponentType<any>;
};

// The map library should only be loaded on native platforms. Using a dynamic
// import prevents metro from trying to bundle native-only modules when running
// the web build.
let fallbackComponents: MapComponents = {
  MapView: View,
  Marker: () => null,
};

// Dynamically import react-native-maps only on native platforms to avoid
// bundling native-only modules when building for the web.
if (Platform.OS !== 'web') {
  // This import is executed at runtime and only on native platforms.
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  import('react-native-maps').then((Maps) => {
    fallbackComponents = {
      MapView: Maps.default,
      Marker: Maps.Marker,
    };
  });
}

export default function TrackDriverScreen() {
  const { driverId } = useLocalSearchParams<{ driverId: string }>();
  const [location, setLocation] = useState<LocationCoordinates>({
    latitude: 37.78825,
    longitude: -122.4324,
  });

  const [components, setComponents] = useState<MapComponents>(fallbackComponents);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      import('react-native-maps').then((Maps) => {
        setComponents({ MapView: Maps.default, Marker: Maps.Marker });
      });
    }
  }, []);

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
        <Text>{i18n.t('deliveryScreen.mapUnsupported')}</Text>
      </View>
    );
  }

  const { MapView, Marker } = components;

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
