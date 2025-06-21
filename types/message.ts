export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: 'text' | 'image' | 'voice' | 'video' | 'file' | 'location' | 'contact';
  timestamp: string;
  /** Indicates if the message content was edited */
  isEdited?: boolean;
  /** ISO timestamp of last edit */
  editedAt?: string | null;
  isRead: boolean;
  isDelivered: boolean;
  /** Optional display name for sender */
  senderName?: string;
  /** Epoch millis after which the message should disappear */
  selfDestructAt?: number;
  chatId?: string;
  replyTo?: string;
  pinned?: boolean;
  starred?: boolean;
  /** Map of emoji to array of usernames who reacted */
  reactions?: Record<string, string[]>;
  /** Identifier linking all messages in the same thread */
  threadId?: string;
  /** Indicates the message was forwarded */
  isForwarded?: boolean;
  /** Original sender when forwarded */
  forwardedFrom?: string;
}

export interface ContactCard {
  name: string;
  phone: string;
  email?: string;
}

export interface Chat {
  id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
  isGroup?: boolean;
  groupName?: string;
  groupAvatar?: string;
}

export interface ChatParticipant {
  userId: string;
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen: string;
}
