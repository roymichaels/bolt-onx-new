import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import BusinessManagement from '@/components/organisms/Dashboard/BusinessManagement';

export default function AllBusinessesScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <GlobalHeader title="All Businesses" showSearch={false} />
      <BusinessManagement onRefresh={() => {}} />
    </SafeAreaView>
  );
}
