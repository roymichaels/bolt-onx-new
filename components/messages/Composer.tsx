import React from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import { Paperclip, Mic, Send } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import AttachmentPreview from './AttachmentPreview';

export interface AttachmentData {
  uri: string;
  name: string;
}

interface ComposerProps {
  text: string;
  onChangeText: (t: string) => void;
  onSend: () => void;
  onToggleRecord: () => void;
  isRecording: boolean;
  attachment?: AttachmentData | null;
  onPickDocument: () => void;
  onShareLocation: () => void;
  onShareContact: () => void;
  onRemoveAttachment: () => void;
  showAttachmentMenu: boolean;
  toggleAttachmentMenu: () => void;
}

export default function Composer({
  text,
  onChangeText,
  onSend,
  onToggleRecord,
  isRecording,
  attachment,
  onPickDocument,
  onShareLocation,
  onShareContact,
  onRemoveAttachment,
  showAttachmentMenu,
  toggleAttachmentMenu,
}: ComposerProps) {
  return (
    <View style={styles.container}>
      {isRecording && (
        <View style={styles.recordingOverlay}>
          <Text style={styles.recordingText}>Recording...</Text>
          <TouchableOpacity onPress={onToggleRecord} style={styles.stopButton}>
            <Text style={styles.stopButtonText}>Stop</Text>
          </TouchableOpacity>
        </View>
      )}
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={onChangeText}
        placeholder="Type a message"
        placeholderTextColor={COLORS.neutral[400]}
        multiline
        maxLength={500}
      />
      {attachment && (
        <AttachmentPreview file={attachment} onRemove={onRemoveAttachment} />
      )}
      <View style={styles.attachWrapper}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={toggleAttachmentMenu}
          activeOpacity={0.7}
        >
          <Paperclip size={20} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        {showAttachmentMenu && (
          <View style={styles.attachMenu}>
            <TouchableOpacity
              style={styles.attachMenuItem}
              onPress={onPickDocument}
            >
              <Text style={styles.attachMenuItemText}>Pick Document</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.attachMenuItem}
              onPress={onShareLocation}
            >
              <Text style={styles.attachMenuItemText}>Share Location</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.attachMenuItem}
              onPress={onShareContact}
            >
              <Text style={styles.attachMenuItemText}>Share Contact</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      <TouchableOpacity
        style={[styles.recordButton, isRecording && styles.recordButtonActive]}
        onPress={onToggleRecord}
        activeOpacity={0.7}
      >
        <Mic size={20} color={COLORS.white} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.sendButton, !text.trim() && styles.sendButtonDisabled]}
        onPress={onSend}
        disabled={!text.trim() && !attachment}
        activeOpacity={0.7}
      >
        <Send
          size={20}
          color={text.trim() || attachment ? COLORS.white : COLORS.neutral[400]}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    maxHeight: 100,
    marginRight: SPACING.sm,
  },
  sendButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
  },
  recordButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  recordButtonActive: {
    backgroundColor: COLORS.error,
  },
  attachWrapper: {
    position: 'relative',
    marginRight: SPACING.sm,
  },
  attachButton: {
    padding: SPACING.sm,
  },
  attachMenu: {
    position: 'absolute',
    bottom: 50,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    width: 160,
    ...SHADOWS.md,
  },
  attachMenuItem: {
    paddingVertical: SPACING.sm,
  },
  attachMenuItemText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  recordingOverlay: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    top: SPACING.md,
    bottom: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[900],
    opacity: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  recordingText: {
    color: COLORS.white,
    fontFamily: 'Inter-Regular',
  },
  stopButton: {
    padding: SPACING.sm,
    backgroundColor: COLORS.error,
    borderRadius: BORDER_RADIUS.md,
  },
  stopButtonText: {
    color: COLORS.white,
    fontFamily: 'Inter-Regular',
    fontSize: FONT_SIZES.sm,
  },
});

