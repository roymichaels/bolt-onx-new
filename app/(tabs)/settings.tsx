import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useGlobalState } from '@/hooks/useGlobalState';
import { FeedbackService } from '@/services/FeedbackService';

export default function SettingsScreen() {
  const { currentUser } = useGlobalState();
  const [feedback, setFeedback] = useState('');

  const submit = async () => {
    if (!currentUser || !feedback.trim()) return;
    await FeedbackService.submitFeedback(currentUser.username, feedback.trim());
    setFeedback('');
    Alert.alert('Thank you', 'Feedback submitted');
  };

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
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
    </SafeAreaView>
  );
}
