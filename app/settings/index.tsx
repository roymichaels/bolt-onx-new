import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import { themeService, ThemeName } from '@/services/theme/ThemeService';
import { stickerService } from '@/services/stickers/StickerService';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';

export default function SettingsScreen() {
  const [theme, setTheme] = useState<ThemeName>('light');
  const [packs, setPacks] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    themeService.init().then(() => setTheme(themeService.getThemeName()));
    stickerService.getPacks().then((p) =>
      setPacks(p.map(({ id, name }) => ({ id, name })))
    );
  }, []);

  const changeTheme = (name: ThemeName) => {
    themeService.setTheme(name);
    setTheme(name);
  };

  const removePack = async (id: string) => {
    await stickerService.removePack(id);
    setPacks((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader title="Settings" />
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Theme</Text>
        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => changeTheme('light')}
            style={[styles.option, theme === 'light' && styles.activeOption]}
          >
            <Text style={styles.optionText}>Light</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => changeTheme('dark')}
            style={[styles.option, theme === 'dark' && styles.activeOption]}
          >
            <Text style={styles.optionText}>Dark</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sticker Packs</Text>
        <FlatList
          data={packs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.packRow}>
              <Text style={styles.packName}>{item.name}</Text>
              <TouchableOpacity onPress={() => removePack(item.id)}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[50] },
  section: { padding: SPACING.md },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    marginBottom: SPACING.sm,
    color: COLORS.neutral[600],
    fontFamily: 'Inter-Medium',
  },
  row: { flexDirection: 'row' },
  option: {
    marginRight: SPACING.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: 4,
  },
  activeOption: { backgroundColor: COLORS.primary[500] },
  optionText: { color: COLORS.neutral[900] },
  packRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  packName: { color: COLORS.neutral[800], fontSize: FONT_SIZES.md },
  removeText: { color: COLORS.error },
});
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[50] },
  section: { padding: SPACING.md },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    marginBottom: SPACING.sm,
    color: COLORS.neutral[600],
    fontFamily: 'Inter-Medium',
  },
  row: { flexDirection: 'row' },
  option: {
    marginRight: SPACING.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: 4,
  },
  activeOption: { backgroundColor: COLORS.primary[500] },
  optionText: { color: COLORS.neutral[900] },
  packRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  packName: { color: COLORS.neutral[800], fontSize: FONT_SIZES.md },
  removeText: { color: COLORS.error },
});
