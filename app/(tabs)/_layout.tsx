import { Tabs } from 'expo-router';
import {
  Home,
  Search,
  MessageCircle,
  LayoutDashboard,
  Bell,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useNotifications } from '@/hooks/useNotifications';
import { COLORS, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';

function TabBarBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>
        {count > 99 ? '99+' : count.toString()}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const { totalUnreadCount, currentUser } = useGlobalState();
  const { unreadCount } = useNotifications();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <Tabs
        sceneContainerStyle={{ paddingBottom: 60 }}
        screenOptions={{
          sceneStyle: { paddingBottom: 60 },
          headerShown: false,
          tabBarActiveTintColor: COLORS.neutral[500],
          tabBarInactiveTintColor: COLORS.neutral[400],
          tabBarLabelStyle: {
            fontSize: 12,
            fontFamily: 'Inter-Medium',
            fontWeight: '500',
          },
          tabBarStyle: {
            position: 'absolute',

            borderTopWidth: 0,
            height: 60,
            backgroundColor: 'white',
            elevation: 0,
          },
          tabBarBackground: () => (
            <BlurView
              intensity={50}
              tint="dark"
              style={StyleSheet.absoluteFill}
            >
              <LinearGradient
                colors={[COLORS.neutral[300], COLORS.neutral[100]]}
                style={StyleSheet.absoluteFill}
              />
            </BlurView>
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: i18n.t('tabs.home'),
            tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="discovery"
          options={{
            title: i18n.t('tabs.discover'),
            tabBarIcon: ({ size, color }) => (
              <Search size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: i18n.t('tabs.messages'),
            tabBarIcon: ({ size, color }) => (
              <View style={styles.messageIconContainer}>
                <MessageCircle size={size} color={color} />
                <TabBarBadge count={totalUnreadCount} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            title: i18n.t('tabs.alerts'),
            tabBarIcon: ({ size, color }) => (
              <View style={styles.messageIconContainer}>
                <Bell size={size} color={color} />
                <TabBarBadge count={unreadCount} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="dashboard"
          options={{
            title: i18n.t('tabs.dashboard'),
            tabBarIcon: ({ size, color }) => (
              <LayoutDashboard size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: i18n.t('tabs.settings'),
            tabBarIcon: ({ size, color }) => (
              <SettingsIcon size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  messageIconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
});
