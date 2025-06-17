import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import AdminPanel from '@/components/organisms/Dashboard/AdminPanel';

export default function DashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <AdminPanel />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
