import React from 'react';
import { render } from '@testing-library/react-native';
import PWAConfigForm from '@/components/pwa-builder/core/organisms/PWAConfigForm';

const updateField = jest.fn();

jest.mock('@/hooks/pwa-builder', () => ({
  usePWABuilder: () => ({
    config: {
      name: '',
      shortName: '',
      description: '',
      themeColor: '#ffffff',
      backgroundColor: '#ffffff',
      icon: '',
      screenshot: '',
    },
    updateField,
  }),
}));

const handlers: Record<string, any> = {};

jest.mock('@/components/pwa-builder/core/molecules', () => ({
  TextInput: ({ label, onChangeText }: any) => {
    handlers[label] = onChangeText;
    return null;
  },
  ColorPicker: ({ label, onChange }: any) => {
    handlers[label] = onChange;
    return null;
  },
  ImagePicker: ({ label, onChange }: any) => {
    handlers[label] = onChange;
    return null;
  },
}));

describe('PWAConfigForm', () => {
  it('calls updateField on changes', () => {
    render(<PWAConfigForm />);
    handlers['App Name']('My App');
    handlers['Theme Color']('#000');
    handlers['App Icon']('icon.png');

    expect(updateField).toHaveBeenCalledWith('name', 'My App');
    expect(updateField).toHaveBeenCalledWith('themeColor', '#000');
    expect(updateField).toHaveBeenCalledWith('icon', 'icon.png');
  });
});

export default function PWAConfigFormTest() {
  return null;
}
