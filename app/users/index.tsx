import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import UserManagement from '@/components/organisms/Dashboard/UserManagement';

export default function AllUsersScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <GlobalHeader title="All Users" showSearch={false} />
      <UserManagement onRefresh={() => {}} filterByRole />
    </SafeAreaView>
  );
}
