import React, { useMemo } from 'react';
import { View, Image, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, BORDER_RADIUS, FONT_SIZES } from '@/utils/constants';
import { getInitials, getSessionAvatarColor } from '@/utils/helpers';


interface AvatarProps {
  source?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showOnlineStatus?: boolean;
  isOnline?: boolean;
  style?: any;
  onPress?: () => void;
}

export default function Avatar({
  source,
  name = '',
  size = 'md',
  showOnlineStatus = false,
  isOnline = false,
  style,
  onPress,
}: AvatarProps) {
  const persistentColor = useMemo(() => getSessionAvatarColor(name), [name]);
  const containerStyle = [
    styles.container,
    styles[size],
    !source && { backgroundColor: persistentColor },
    style,
  ];
  const initialsStyle = [styles.initials, styles[`${size}Text`]];
  
  const content = (
    <View style={containerStyle}>
      {source ? (
        <Image source={{ uri: source }} style={styles.image} />
      ) : (
        <Text style={initialsStyle}>{getInitials(name)}</Text>
      )}
      {showOnlineStatus && (
        <View style={[styles.onlineIndicator, isOnline ? styles.online : styles.offline]} />
      )}
    </View>
  );
  
  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }
  
  return content;
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  initials: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  // Sizes
  sm: {
    width: 32,
    height: 32,
  },
  md: {
    width: 40,
    height: 40,
  },
  lg: {
    width: 56,
    height: 56,
  },
  xl: {
    width: 80,
    height: 80,
  },
  // Text sizes
  smText: {
    fontSize: FONT_SIZES.xs,
  },
  mdText: {
    fontSize: FONT_SIZES.sm,
  },
  lgText: {
    fontSize: FONT_SIZES.md,
  },
  xlText: {
    fontSize: FONT_SIZES.lg,
  },
  // Online indicator
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  online: {
    backgroundColor: COLORS.success,
  },
  offline: {
    backgroundColor: COLORS.neutral[300],
  },
});