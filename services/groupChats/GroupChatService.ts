import { gun } from '@/services/gun';
import { generateId, isAdminOrAbove } from '@/utils/helpers';
import { loggingService } from '@/services/logging';
import { UserRole } from '@/types';
import { MatrixMessageService } from '../messages/MatrixMessageService';

export interface GroupChat {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: string[];
  admins: string[];
  createdBy: string;
  createdAt: string;
  secret?: string;
  isPrivate: boolean;
  isBroadcast?: boolean;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
}

export interface GroupInvite {
  groupId: string;
  username: string;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'declined';
  invitedAt: string;
}

export class GroupChatService {
  static async createGroupChat(data: {
    name: string;
    description?: string;
    members: string[];
    createdBy: string;
    isPrivate?: boolean;
    isBroadcast?: boolean;
  }): Promise<GroupChat> {
    const id = generateId();
    const group: GroupChat = {
      id,
      name: data.name,
      description: data.description,
      members: [data.createdBy],
      admins: [data.createdBy],
      createdBy: data.createdBy,
      createdAt: new Date().toISOString(),
      secret: generateId(),
      isPrivate: data.isPrivate ?? false,
      isBroadcast: data.isBroadcast ?? false,
      unreadCount: 0,
    };
    gun.get('onx_group_chats').get(id).put(group);

    // invite other members
    for (const m of data.members) {
      if (m !== data.createdBy) {
        await this.inviteMember(id, data.createdBy, m);
      }
    }

    loggingService.info('GroupChatService: created group', id);
    return group;
  }

  static async inviteMember(groupId: string, inviter: string, username: string) {
    return new Promise<void>((resolve, reject) => {
      gun.get('onx_group_invites').get(groupId).get(username).put(
        {
          groupId,
          username,
          invitedBy: inviter,
          status: 'pending',
          invitedAt: new Date().toISOString(),
        },
        (ack) => {
          ack.err ? reject(new Error(ack.err)) : resolve();
        },
      );
    });
  }

  static async acceptInvite(groupId: string, username: string): Promise<void> {
    return new Promise((resolve, reject) => {
      gun.get('onx_group_invites').get(groupId).get(username).once((invite) => {
        if (!invite || invite.status !== 'pending') {
          return reject(new Error('Invite not found'));
        }
        gun.get('onx_group_chats').get(groupId).once((group) => {
          if (!group) return reject(new Error('Group not found'));
          const members = Array.isArray(group.members)
            ? Array.from(new Set([...group.members, username]))
            : [username];
          gun
            .get('onx_group_chats')
            .get(groupId)
            .get('members')
            .put(members, (ack) => {
              if (ack.err) return reject(new Error(ack.err));
              gun
                .get('onx_group_invites')
                .get(groupId)
                .get(username)
                .get('status')
                .put('accepted');
              resolve();
            });
        });
      });
    });
  }

  static async removeMember(
    groupId: string,
    member: string,
    actor: { username: string; role?: UserRole },
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      gun.get('onx_group_chats').get(groupId).once((group) => {
        if (!group) return reject(new Error('Group not found'));
        const isAdmin =
          group.admins?.includes(actor.username) ||
          isAdminOrAbove(actor.role as UserRole);
        if (!isAdmin) return reject(new Error('Unauthorized'));
        const members = (group.members || []).filter((m: string) => m !== member);
        gun
          .get('onx_group_chats')
          .get(groupId)
          .get('members')
          .put(members, (ack) => {
            ack.err ? reject(new Error(ack.err)) : resolve();
          });
      });
    });
  }

  static listenForUserGroups(username: string, cb: (group: GroupChat, id: string) => void) {
    return gun.get('onx_group_chats').map().on((data: any, id: string) => {
      if (data && data.members && data.members.includes(username)) {
        cb({ ...data, id }, id);
      }
    });
  }

  static listenForMessages(groupId: string, cb: (msg: any, id: string) => void) {
    MatrixMessageService.joinRoom(groupId);
    return MatrixMessageService.listenForMessages(groupId, msg => {
      gun
        .get('onx_group_messages')
        .get(groupId)
        .get(msg.id)
        .put({
          text: msg.text,
          sender: msg.sender,
          timestamp: msg.timestamp,
          groupId,
          type: 'text',
        });
      cb({
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
        groupId,
        type: 'text',
      }, msg.id);
    });
  }

  static sendMessage(groupId: string, messageId: string, message: any) {
    gun
      .get('onx_group_messages')
      .get(groupId)
      .get(messageId)
      .put(message);
    gun
      .get('onx_group_chats')
      .get(groupId)
      .get('lastMessage')
      .put({ text: message.text, sender: message.sender, timestamp: message.timestamp });
    MatrixMessageService.sendMessage(groupId, message.text);
  }
}
