import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, ViewStyle } from 'react-native';

interface TouchableProps extends TouchableOpacityProps {
  children: React.ReactNode;
  style?: ViewStyle;
  activeOpacity?: number;
  disabled?: boolean;
}

export default function Touchable({
  children,
  style,
  activeOpacity = 0.7,
  disabled = false,
  ...props
}: TouchableProps) {
  return (
    <TouchableOpacity
      style={[style, disabled && { opacity: 0.5 }]}
      activeOpacity={activeOpacity}
      disabled={disabled}
      {...props}
    >
      {children}
    </TouchableOpacity>
  );
}