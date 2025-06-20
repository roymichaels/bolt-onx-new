export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: 'text' | 'image' | 'voice' | 'file' | 'location' | 'contact';
  timestamp: string;
  isRead: boolean;
  isDelivered: boolean;
  chatId?: string;
  replyTo?: string;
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