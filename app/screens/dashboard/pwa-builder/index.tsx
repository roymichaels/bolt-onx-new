import React from 'react';
import { SafeAreaView, ScrollView } from 'react-native';
import { PWAConfigForm } from './components/organisms';

export default function PWABuilderScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <PWAConfigForm />
      </ScrollView>
    </SafeAreaView>
  );
}
