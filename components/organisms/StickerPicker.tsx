import React, { useEffect, useState } from 'react';
import { FlatList, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { stickerService } from '@/services/stickers/StickerService';
import { SPACING } from '@/utils/constants';

interface Props {
  onSelect: (uri: string) => void;
}

export default function StickerPicker({ onSelect }: Props) {
  const [stickers, setStickers] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const packs = await stickerService.getPacks();
      const items = packs.flatMap((p) => p.stickers.map((s) => s.uri));
      setStickers(items);
    })();
  }, []);

  return (
    <FlatList
      horizontal
      data={stickers}
      keyExtractor={(item) => item}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <TouchableOpacity onPress={() => onSelect(item)} style={styles.item}>
          <Image source={{ uri: item }} style={styles.image} />
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingVertical: SPACING.xs },
  item: { marginHorizontal: SPACING.xs },
  image: { width: 48, height: 48 },
});
