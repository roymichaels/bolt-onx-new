import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Plus } from 'lucide-react-native';
import ChatWidget from './ChatWidget';
import { BusinessService } from '@/services/business/BusinessService';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, BORDER_RADIUS, SHADOWS, SPACING } from '@/utils/constants';

interface CreateProductWidgetProps {
  businessId: string;
  ownerId: string;
  bottomOffset?: number;
  onCreatePress: () => void;
}

export default function CreateProductWidget({
  businessId,
  ownerId,
  bottomOffset = 0,
  onCreatePress,
}: CreateProductWidgetProps) {
  const { currentUser } = useGlobalState();
  const [chatReps, setChatReps] = useState<string[]>([]);

  useEffect(() => {
    BusinessService.getChatRepresentatives(businessId).then((reps) =>
      setChatReps(reps),
    );
  }, [businessId]);

  const isOwner = currentUser?.username === ownerId;
  const isVendor = chatReps.includes(currentUser?.username || '');
  const canCreate = isOwner || isVendor;

  if (canCreate) {
    return (
      <TouchableOpacity
        style={[styles.fab, { bottom: SPACING.xl + bottomOffset }]}
        onPress={onCreatePress}
        activeOpacity={0.7}
      >
        <Plus size={24} color={COLORS.primary[500]} />
      </TouchableOpacity>
    );
  }

  return (
    <ChatWidget
      businessId={businessId}
      ownerId={ownerId}
      bottomOffset={bottomOffset}
      onCreatePress={onCreatePress}
    />
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    ...SHADOWS.md,
  },
});
