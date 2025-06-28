import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, ColorPicker, ImagePicker } from '../molecules';
import { usePWABuilder } from '@/hooks/pwa-builder';
import { SPACING } from '@/utils/constants';

export default function PWAConfigForm() {
  const { config, updateField } = usePWABuilder();

  return (
    <View style={styles.container}>
      <TextInput
        label="App Name"
        value={config.name}
        onChangeText={(text) => updateField('name', text)}
      />
      <TextInput
        label="Short Name"
        value={config.shortName}
        onChangeText={(text) => updateField('shortName', text)}
      />
      <TextInput
        label="Description"
        value={config.description}
        onChangeText={(text) => updateField('description', text)}
        multiline
      />
      <ColorPicker
        label="Theme Color"
        value={config.themeColor}
        onChange={(color) => updateField('themeColor', color)}
      />
      <ColorPicker
        label="Background Color"
        value={config.backgroundColor}
        onChange={(color) => updateField('backgroundColor', color)}
      />
      <ImagePicker
        label="App Icon"
        image={config.icon}
        onChange={(uri) => updateField('icon', uri)}
      />
      <ImagePicker
        label="Screenshot"
        image={config.screenshot}
        onChange={(uri) => updateField('screenshot', uri)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
  },
});
