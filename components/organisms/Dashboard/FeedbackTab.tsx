import React, { useState, useEffect } from 'react';
import { View, Alert, FlatList, Text } from 'react-native';
import i18n from '@/i18n';
import { SafeAreaView } from 'react-native-safe-area-context';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useGlobalState } from '@/hooks/useGlobalState';
import { FeedbackService, type Feedback } from '@/services/FeedbackService';
import { isAdminOrAbove, formatTimeAgo } from '@/utils/helpers';
import { UserRole } from '@/types';
import { COLORS } from '@/utils/constants';

export default function FeedbackTab() {
  const { currentUser } = useGlobalState();
  const [feedback, setFeedback] = useState('');
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);

  useEffect(() => {
    if (!currentUser) return;
    const role = (currentUser.role || UserRole.Client) as UserRole;
    if (isAdminOrAbove(role)) {
      FeedbackService.listFeedback().then(setFeedbackList);
    }
  }, [currentUser]);

  const submit = async () => {
    if (!currentUser || !feedback.trim()) return;
    await FeedbackService.submitFeedback(currentUser.username, feedback.trim());
    setFeedback('');
    Alert.alert(
      i18n.t('general.thankYou'),
      i18n.t('feedbackTab.submitted')
    );
  };

  const role = (currentUser?.role || UserRole.Client) as UserRole;
  const isAdmin = isAdminOrAbove(role);

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      {isAdmin ? (
        <FlatList
          data={feedbackList}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={{
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderColor: COLORS.neutral[200],
              }}
            >
              <Text style={{ fontWeight: '600', color: COLORS.neutral[600] }}>
                {item.username}
              </Text>
              <Text style={{ marginTop: 4, color: COLORS.neutral[600] }}>
                {item.message}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: COLORS.neutral[400],
                  marginTop: 2,
                }}
              >
                {formatTimeAgo(item.createdAt)}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={{ color: COLORS.neutral[400] }}>No feedback yet</Text>
          }
        />
      ) : (
        <View style={{ flex: 1 }}>
          <Input
            label="Feedback"
            placeholder="Let us know your thoughts"
            multiline
            numberOfLines={4}
            value={feedback}
            onChangeText={setFeedback}
            style={{ minHeight: 120 }}
          />
          <Button title="Submit" onPress={submit} />
        </View>
      )}
    </SafeAreaView>
  );
}
