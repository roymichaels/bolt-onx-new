import React from 'react';
import { ViewStyle } from 'react-native';
import { Video as LucideIcon } from 'lucide-react-native';
import { COLORS } from '@/utils/constants';

interface IconProps {
  icon: LucideIcon;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export default function Icon({
  icon: IconComponent,
  size = 24,
  color = COLORS.neutral[600],
  style,
}: IconProps) {
  return <IconComponent size={size} color={color} style={style} />;
}