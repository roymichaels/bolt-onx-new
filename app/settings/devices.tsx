import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Alert } from 'react-native';
import i18n from '@/i18n';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthService } from '@/services/auth';
import { DeviceService, DeviceSession } from '@/services/DeviceService';
import Button from '@/components/ui/Button';

export default function DevicesScreen() {
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    const id = await DeviceService.getCurrentDeviceId();
    setCurrentId(id);
    const list = await DeviceService.listDevices(user.username);
    setSessions(list);
  };

  const remove = async (deviceId: string) => {
    const user = await AuthService.getCurrentUser();
    if (!user) return;
    Alert.alert(i18n.t('homeScreen.signOut'), i18n.t('devicesScreen.removeSession'), [
      { text: i18n.t('general.cancel'), style: 'cancel' },
      {
        text: i18n.t('homeScreen.signOut'),
        style: 'destructive',
        onPress: async () => {
          await DeviceService.removeDevice(user.username, deviceId);
          load();
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: DeviceSession }) => (
    <View style={styles.item}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{item.id === currentId ? 'This device' : item.id}</Text>
        <Text style={styles.sub}>{new Date(item.lastActive).toLocaleString()}</Text>
      </View>
      {item.id !== currentId && (
        <Button
          title={i18n.t('general.logout')}
          size="small"
          onPress={() => remove(item.id)}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={sessions}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        onRefresh={load}
        refreshing={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
  },
  title: { fontSize: 16, fontWeight: '600' },
  sub: { color: '#666', fontSize: 12 },
});
