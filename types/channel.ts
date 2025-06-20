export interface Channel {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: string[];
  admins: string[];
  createdBy: string;
  createdAt: string;
  isBroadcast: boolean;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
}

export interface ChannelPost {
  id: string;
  channelId: string;
  text: string;
  sender: string;
  senderName: string;
  timestamp: number;
}
