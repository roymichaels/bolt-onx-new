import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Home,
  Search,
  MessageCircle,
  Bell,
  LayoutDashboard,
  Plus,
} from 'lucide-react-native';
import { COLORS, BORDER_RADIUS, SPACING, SHADOWS } from '@/utils/constants';

interface BusinessBottomTabsProps {
  showCreate?: boolean;
  onCreate?: (type: string) => void;
}

export default function BusinessBottomTabs({
  showCreate = false,
  onCreate,
}: BusinessBottomTabsProps) {
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  const navigate = (path: string) => {
    setShowMenu(false);
    router.push(path as any);
  };

  const handleCreateSelect = (type: string) => {
    setShowMenu(false);
    onCreate && onCreate(type);
  };

  return (
    <View style={styles.wrapper}>
      <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill}>
        <LinearGradient
          colors={[COLORS.neutral[300], COLORS.neutral[100]] as const}
          style={StyleSheet.absoluteFill}
        />
      </BlurView>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => navigate('/(tabs)')}
        >
          <Home size={20} color={COLORS.neutral[500]} />
          <Text style={styles.label}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => navigate('/(tabs)/discovery')}
        >
          <Search size={20} color={COLORS.neutral[500]} />
          <Text style={styles.label}>Discover</Text>
        </TouchableOpacity>
        {showCreate && (
          <View style={styles.createWrapper}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowMenu((p) => !p)}
            >
              <Plus size={24} color={COLORS.white} />
            </TouchableOpacity>
            {showMenu && (
              <View style={styles.menu}>
                {['Category', 'Product', 'Post', 'Banner', 'Order'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={styles.menuItem}
                    onPress={() => handleCreateSelect(t.toLowerCase())}
                  >
                    <Text style={styles.menuItemText}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
        <TouchableOpacity
          style={styles.tab}
          onPress={() => navigate('/(tabs)/messages?filter=business')}
        >
          <MessageCircle size={20} color={COLORS.neutral[500]} />
          <Text style={styles.label}>Messages</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => navigate('/(tabs)/notifications')}
        >
          <Bell size={20} color={COLORS.neutral[500]} />
          <Text style={styles.label}>Alerts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.tab}
          onPress={() => navigate('/(tabs)/dashboard')}
        >
          <LayoutDashboard size={20} color={COLORS.neutral[500]} />
          <Text style={styles.label}>Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 60,
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: '100%',
    paddingHorizontal: SPACING.md,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 10,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    marginTop: 2,
  },
  createWrapper: {
    position: 'relative',
  },
  createButton: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: SPACING.sm,
  },
  menu: {
    position: 'absolute',
    bottom: 60,
    left: -20,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.xs,
    ...Platform.select({
      web: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      default: SHADOWS.sm,
    }),
  },
  menuItem: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  menuItemText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
  },
});
