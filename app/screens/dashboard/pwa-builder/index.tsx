import React from 'react';
import { SafeAreaView, ScrollView } from 'react-native';
import { PWAConfigForm } from './_components/organisms';

export function PWABuilderScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <PWAConfigForm />
      </ScrollView>
    </SafeAreaView>
  );
}

export default PWABuilderScreen;
