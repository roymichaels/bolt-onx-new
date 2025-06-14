import { gun } from '../gun';
import { generateId } from '@/utils/helpers';
import { seaService } from '../sea';
import { axeService } from '../axe';

export interface Message {
  id: string;
  text: string;
  sender: string;
  senderName: string;
  timestamp: number;
  chatId: string;
  type: 'text' | 'image' | 'file' | 'system';
  isDelivered?: boolean;
  isRead?: boolean;
  isEncrypted: boolean;
}

export class MessagesService {
  // Send a message with end-to-end encryption
  static async sendMessage(messageData: Partial<Message>): Promise<Message> {
    try {
      console.log('MessagesService: Sending message to chat:', messageData.chatId);
      
      const messageId = generateId();
      const timestamp = Date.now();
      
      // Get recipient's username from chatId
      const chatUsers = messageData.chatId!.split('_');
      const recipientUsername = chatUsers.find(user => user !== messageData.sender);
      
      if (!recipientUsername) {
        throw new Error('Invalid chat ID');
      }
      
      // Get recipient's public key
      const recipientPublicKey = await seaService.getPublicKey(recipientUsername);
      
      let encryptedText = messageData.text;
      let isEncrypted = false;
      
      // Encrypt the message if we have the recipient's public key
      if (recipientPublicKey && messageData.text) {
        try {
          // Try SEA first
          const encrypted = await seaService.encryptData(messageData.text, recipientPublicKey);
          
          // If SEA fails, try Axe
          if (!encrypted) {
            console.log('MessagesService: SEA encryption failed, trying Axe');
            const axeEncrypted = await axeService.encryptForRecipient(messageData.text, recipientPublicKey);
            
            if (axeEncrypted) {
              encryptedText = axeEncrypted;
              isEncrypted = true;
            }
          } else {
            encryptedText = encrypted;
            isEncrypted = true;
          }
        } catch (encryptError) {
          console.error('MessagesService: Error encrypting message:', encryptError);
          // Fall back to unencrypted message
        }
      }
      
      // Create the message object
      const message: Message = {
        id: messageId,
        text: encryptedText!,
        sender: messageData.sender!,
        senderName: messageData.senderName!,
        timestamp,
        chatId: messageData.chatId!,
        type: messageData.type || 'text',
        isDelivered: true,
        isRead: false,
        isEncrypted,
      };
      
      // Store the message
      gun.get('onx_chats').get(message.chatId).get(messageId).put(message);
      
      // Update chat metadata
      this.updateChatMetadata(message.chatId, {
        lastMessage: {
          text: messageData.text!,
          sender: message.sender,
          timestamp: message.timestamp,
          isEncrypted,
        },
        updatedAt: new Date(timestamp).toISOString(),
      });
      
      console.log('MessagesService: Message sent successfully');
      return message;
    } catch (error) {
      console.error('MessagesService: Error sending message:', error);
      throw error;
    }
  }

  // Get messages for a chat with decryption
  static async getMessages(chatId: string, currentUsername: string): Promise<Message[]> {
    return new Promise((resolve) => {
      console.log('MessagesService: Getting messages for chat:', chatId);
      
      const messages: Message[] = [];
      
      gun.get('onx_chats').get(chatId).map().once(async (messageData, messageId) => {
        if (messageData && messageData.text) {
          // Determine if we need to decrypt this message
          let decryptedText = messageData.text;
          
          if (messageData.isEncrypted) {
            // If we're the recipient, decrypt the message
            if (messageData.sender !== currentUsername) {
              try {
                // Get sender's public key
                const senderPublicKey = await seaService.getPublicKey(messageData.sender);
                
                if (senderPublicKey) {
                  // Try SEA first
                  const decrypted = await seaService.decryptData(messageData.text, senderPublicKey);
                  
                  // If SEA fails, try Axe
                  if (!decrypted) {
                    console.log('MessagesService: SEA decryption failed, trying Axe');
                    const axeDecrypted = await axeService.decryptFromSender(messageData.text, senderPublicKey);
                    
                    if (axeDecrypted) {
                      decryptedText = axeDecrypted;
                    }
                  } else {
                    decryptedText = decrypted;
                  }
                }
              } catch (decryptError) {
                console.error('MessagesService: Error decrypting message:', decryptError);
                // Keep the encrypted text if decryption fails
              }
            }
          }
          
          messages.push({
            ...messageData,
            id: messageId,
            text: decryptedText,
          });
        }
      });

      // Give some time for Gun.js to fetch all messages
      setTimeout(() => {
        console.log('MessagesService: Returning', messages.length, 'messages');
        resolve(messages.sort((a, b) => a.timestamp - b.timestamp));
      }, 500);
    });
  }

  // Mark a message as read
  static async markAsRead(chatId: string, messageId: string): Promise<void> {
    gun.get('onx_chats').get(chatId).get(messageId).get('isRead').put(true);
  }

  // Mark all messages in a chat as read
  static async markAllAsRead(chatId: string, currentUsername: string): Promise<void> {
    gun.get('onx_chats').get(chatId).map().once((messageData, messageId) => {
      if (messageData && messageData.sender !== currentUsername && !messageData.isRead) {
        gun.get('onx_chats').get(chatId).get(messageId).get('isRead').put(true);
      }
    });
  }

  // Update chat metadata
  static async updateChatMetadata(chatId: string, metadata: any): Promise<void> {
    gun.get('onx_chat_metadata').get(chatId).put({
      ...metadata,
      chatId,
    });
  }

  // Get chat metadata
  static async getChatMetadata(chatId: string): Promise<any> {
    return new Promise((resolve) => {
      gun.get('onx_chat_metadata').get(chatId).once((metadata) => {
        resolve(metadata || { chatId });
      });
    });
  }

  // Create a group chat
  static async createGroupChat(name: string, members: string[], createdBy: string): Promise<string> {
    const groupId = `group_${generateId()}`;
    
    const groupData = {
      id: groupId,
      name,
      members,
      createdBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    gun.get('onx_group_chats').get(groupId).put(groupData);
    
    // Send system message
    const systemMessage = {
      id: generateId(),
      text: `Group "${name}" created by ${createdBy}`,
      sender: 'system',
      senderName: 'System',
      timestamp: Date.now(),
      chatId: groupId,
      type: 'system',
      isDelivered: true,
      isRead: false,
      isEncrypted: false,
    };
    
    gun.get('onx_chats').get(groupId).get(systemMessage.id).put(systemMessage);
    
    return groupId;
  }

  // Add member to group chat
  static async addGroupMember(groupId: string, username: string, addedBy: string): Promise<void> {
    gun.get('onx_group_chats').get(groupId).once((groupData) => {
      if (groupData && groupData.members) {
        const members = [...groupData.members, username];
        gun.get('onx_group_chats').get(groupId).get('members').put(members);
        
        // Send system message
        const systemMessage = {
          id: generateId(),
          text: `${username} added by ${addedBy}`,
          sender: 'system',
          senderName: 'System',
          timestamp: Date.now(),
          chatId: groupId,
          type: 'system',
          isDelivered: true,
          isRead: false,
          isEncrypted: false,
        };
        
        gun.get('onx_chats').get(groupId).get(systemMessage.id).put(systemMessage);
      }
    });
  }

  // Remove member from group chat
  static async removeGroupMember(groupId: string, username: string, removedBy: string): Promise<void> {
    gun.get('onx_group_chats').get(groupId).once((groupData) => {
      if (groupData && groupData.members) {
        const members = groupData.members.filter((member: string) => member !== username);
        gun.get('onx_group_chats').get(groupId).get('members').put(members);
        
        // Send system message
        const systemMessage = {
          id: generateId(),
          text: `${username} removed by ${removedBy}`,
          sender: 'system',
          senderName: 'System',
          timestamp: Date.now(),
          chatId: groupId,
          type: 'system',
          isDelivered: true,
          isRead: false,
          isEncrypted: false,
        };
        
        gun.get('onx_chats').get(groupId).get(systemMessage.id).put(systemMessage);
      }
    });
  }

  // Get chat ID for two users
  static getChatId(user1: string, user2: string): string {
    return [user1, user2].sort().join('_');
  }

  // Subscribe to messages in a chat
  static onChatMessages(chatId: string, currentUsername: string, callback: (message: Message) => void): () => void {
    console.log('MessagesService: Setting up real-time listener for chat:', chatId);
    
    const listener = gun.get('onx_chats').get(chatId).map().on(async (messageData, messageId) => {
      if (messageData && messageData.text) {
        // Determine if we need to decrypt this message
        let decryptedText = messageData.text;
        
        if (messageData.isEncrypted) {
          // If we're the recipient, decrypt the message
          if (messageData.sender !== currentUsername) {
            try {
              // Get sender's public key
              const senderPublicKey = await seaService.getPublicKey(messageData.sender);
              
              if (senderPublicKey) {
                // Try SEA first
                const decrypted = await seaService.decryptData(messageData.text, senderPublicKey);
                
                // If SEA fails, try Axe
                if (!decrypted) {
                  console.log('MessagesService: SEA decryption failed, trying Axe');
                  const axeDecrypted = await axeService.decryptFromSender(messageData.text, senderPublicKey);
                  
                  if (axeDecrypted) {
                    decryptedText = axeDecrypted;
                  }
                } else {
                  decryptedText = decrypted;
                }
              }
            } catch (decryptError) {
              console.error('MessagesService: Error decrypting message:', decryptError);
              // Keep the encrypted text if decryption fails
            }
          }
        }
        
        callback({
          ...messageData,
          id: messageId,
          text: decryptedText,
        });
      }
    });
    
    return () => {
      console.log('MessagesService: Removing real-time listener for chat:', chatId);
      listener.off();
    };
  }
}