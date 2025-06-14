import { Tabs } from 'expo-router';
import { Chrome as Home, Search, MessageCircle, Shield, Building } from 'lucide-react-native';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS } from '@/utils/constants';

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

  return (
    <View style={styles.container}>
      {Platform.OS === 'web' && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContainer}
        >
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: COLORS.primary[500],
              tabBarInactiveTintColor: COLORS.neutral[400],
              tabBarStyle: {
                backgroundColor: COLORS.white,
                borderTopWidth: 1,
                borderTopColor: COLORS.neutral[200],
                paddingTop: 8,
                paddingBottom: 8,
                height: 60,
              },
              tabBarLabelStyle: {
                fontSize: 12,
                fontFamily: 'Inter-Medium',
                fontWeight: '500',
              },
            }}>
            <Tabs.Screen
              name="index"
              options={{
                title: 'Home',
                tabBarIcon: ({ size, color }) => (
                  <Home size={size} color={color} />
                ),
              }}
            />
            <Tabs.Screen
              name="discovery"
              options={{
                title: 'Discover',
                tabBarIcon: ({ size, color }) => (
                  <Search size={size} color={color} />
                ),
              }}
            />
            <Tabs.Screen
              name="messages"
              options={{
                title: 'Messages',
                tabBarIcon: ({ size, color }) => (
                  <View style={styles.messageIconContainer}>
                    <MessageCircle size={size} color={color} />
                    <TabBarBadge count={totalUnreadCount} />
                  </View>
                ),
              }}
            />
            <Tabs.Screen
              name="businesses"
              options={{
                title: 'Businesses',
                tabBarIcon: ({ size, color }) => (
                  <Building size={size} color={color} />
                ),
              }}
            />
            <Tabs.Screen
              name="profile"
              options={{
                title: 'Profile',
                tabBarIcon: ({ size, color }) => (
                  <View style={styles.profileIconContainer}>
                    <View style={[styles.profileDot, { backgroundColor: color }]} />
                  </View>
                ),
              }}
            />
          </Tabs>
        </ScrollView>
      )}
      
      {Platform.OS !== 'web' && (
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: COLORS.primary[500],
            tabBarInactiveTintColor: COLORS.neutral[400],
            tabBarStyle: {
              backgroundColor: COLORS.white,
              borderTopWidth: 1,
              borderTopColor: COLORS.neutral[200],
              paddingTop: 8,
              paddingBottom: 8,
              height: 60,
            },
            tabBarLabelStyle: {
              fontSize: 12,
              fontFamily: 'Inter-Medium',
              fontWeight: '500',
            },
          }}>
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarIcon: ({ size, color }) => (
                <Home size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="discovery"
            options={{
              title: 'Discover',
              tabBarIcon: ({ size, color }) => (
                <Search size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="messages"
            options={{
              title: 'Messages',
              tabBarIcon: ({ size, color }) => (
                <View style={styles.messageIconContainer}>
                  <MessageCircle size={size} color={color} />
                  <TabBarBadge count={totalUnreadCount} />
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="businesses"
            options={{
              title: 'Businesses',
              tabBarIcon: ({ size, color }) => (
                <Building size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ size, color }) => (
                <View style={styles.profileIconContainer}>
                  <View style={[styles.profileDot, { backgroundColor: color }]} />
                </View>
              ),
            }}
          />
        </Tabs>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  messageIconContainer: {
    position: 'relative',
  },
  profileIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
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