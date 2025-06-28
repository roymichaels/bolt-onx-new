import { generateId } from '@/utils/helpers';
import { loggingService } from '@/services/logging';

export interface DatabaseUser {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  location?: string;
  interests?: string[];
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DatabaseMessage {
  id: string;
  text: string;
  sender: string;
  senderName: string;
  timestamp: number;
  chatId: string;
  type: 'text' | 'image' | 'file' | 'voice' | 'video' | 'location' | 'contact';
  location?: import('../../types/delivery').LocationCoordinates;
  contact?: import('../../types/message').ContactCard;
  selfDestructAt?: number;
  isDelivered?: boolean;
  isRead?: boolean;
  isEdited?: boolean;
  editedAt?: string | null;
  pinned?: boolean;
  starred?: boolean;
}

export interface DatabaseRole {
  role: string;
  status: 'active' | 'suspended' | 'banned';
  grantedAt: string;
  grantedBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

class DatabaseService {
  // User operations
  async createUser(userData: Partial<DatabaseUser>): Promise<DatabaseUser> {
    const { password, ...rest } = userData;
    const user: DatabaseUser = {
      id: generateId(),
      username: userData.username!,
      fullName: userData.fullName!,
      avatar: userData.avatar,
      bio: userData.bio,
      location: userData.location,
      interests: userData.interests || [],
      isOnline: true,
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      ...rest,
    };

    return user;
  }

  async getUser(username: string): Promise<DatabaseUser | null> {
    return new Promise<DatabaseUser | null>((resolve) => {
        .get('onx_users')
        .get(username)
        .once((userData) => {
          resolve(userData || null);
        });
    });
  }

  async sanitizeLegacyPassword(username: string): Promise<void> {
    return new Promise((resolve) => {
        .get('onx_users')
        .get(username)
        .once((userData) => {
          if (userData && userData.password) {
            loggingService.info(
              'DatabaseService: Removed legacy password for',
              username
            );
          }
          resolve();
        });
    });
  }

  async updateUser(
    username: string,
    updates: Partial<DatabaseUser>
  ): Promise<void> {
    const { password, ...rest } = updates;
    const updatedData = {
      ...rest,
      updatedAt: new Date().toISOString(),
    };

  }

  async getAllUsers(): Promise<DatabaseUser[]> {
    return new Promise((resolve) => {
      const users: DatabaseUser[] = [];

        .get('onx_users')
        .map()
        .once((userData, username) => {
          if (userData && userData.username) {
            users.push(userData);
          }
        });

      // Give some time for all users to load
      setTimeout(() => resolve(users), 1000);
    });
  }

  // Message operations
  async sendMessage(
    messageData: Partial<DatabaseMessage>
  ): Promise<DatabaseMessage> {
    const message: DatabaseMessage = {
      id: generateId(),
      text: messageData.text!,
      sender: messageData.sender!,
      senderName: messageData.senderName!,
      timestamp: Date.now(),
      chatId: messageData.chatId!,
      type: messageData.type || 'text',
      isDelivered: true,
      isRead: false,
      isEdited: false,
      editedAt: null,
      ...messageData,
    };

    return message;
  }

  async updateMessage(
    chatId: string,
    messageId: string,
    updates: Partial<DatabaseMessage>
  ): Promise<void> {
    const updatedData = {
      ...updates,
      isEdited: true,
      editedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as Partial<DatabaseMessage>;
  }

  async deleteMessage(chatId: string, messageId: string): Promise<void> {
  }

  async getChatMessages(chatId: string): Promise<DatabaseMessage[]> {
    return new Promise((resolve) => {
      const messages: DatabaseMessage[] = [];

        .get('onx_chats')
        .get(chatId)
        .map()
        .once((messageData, messageId) => {
          if (
            messageData &&
            messageData.text &&
            (!messageData.selfDestructAt ||
              messageData.selfDestructAt > Date.now())
          ) {
            messages.push({ ...messageData, id: messageId });
          }
        });

      setTimeout(() => {
        resolve(messages.sort((a, b) => a.timestamp - b.timestamp));
      }, 500);
    });
  }

  // Role operations
  async setUserRole(username: string, roleData: DatabaseRole): Promise<void> {
  }

  async getUserRole(username: string): Promise<DatabaseRole | null> {
    return new Promise((resolve) => {
        .get('onx_admin_roles')
        .get(username)
        .once((roleData) => {
          resolve(roleData || null);
        });
    });
  }

  // Real-time listeners
  onUserUpdate(
    username: string,
    callback: (user: DatabaseUser | null) => void
  ): () => void {
    return () => listener.off();
  }

  onChatMessages(
    chatId: string,
    callback: (message: DatabaseMessage) => void
  ): () => void {
      .get('onx_chats')
      .get(chatId)
      .map()
      .on((messageData, messageId) => {
        if (
          messageData &&
          messageData.text &&
          (!messageData.selfDestructAt ||
            messageData.selfDestructAt > Date.now())
        ) {
          callback({ ...messageData, id: messageId });
        }
      });
    return () => listener.off();
  }

  onAllUsers(
    callback: (user: DatabaseUser, username: string) => void
  ): () => void {
    return () => listener.off();
  }

  // Utility methods
  getChatId(user1: string, user2: string): string {
    return [user1, user2].sort().join('_');
  }

  async updateUserPresence(username: string, isOnline: boolean): Promise<void> {
      .get('onx_users')
      .get(username)
      .get('lastSeen')
      .put(new Date().toISOString());
  }
}

export const databaseService = new DatabaseService();
