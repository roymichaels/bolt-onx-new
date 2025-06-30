import { EventEmitter } from 'events';

interface RoomEvent {
  id: string;
  type: string;
  content: any;
  sender: string;
  timestamp: number;
}

const rooms: Record<string, RoomEvent[]> = {};
let lastClient: any = null;

export function createClient(options: any) {
  const emitter = new EventEmitter();
  const client: any = {
    userId: options.userId || '',
    accessToken: options.accessToken || '',
    on: emitter.on.bind(emitter),
    removeListener: emitter.removeListener.bind(emitter),
    startClient: jest.fn(),
    login: jest.fn(async (_type: string, creds: any) => {
      client.userId = creds.user;
      client.accessToken = `tok_${creds.password}`;
      return { user_id: creds.user, access_token: client.accessToken };
    }),
    register: jest.fn(async (username: string, password: string) => {
      client.userId = username;
      client.accessToken = `tok_${password}`;
      return { user_id: username, access_token: client.accessToken };
    }),
    logout: jest.fn(async () => {}),
    joinRoom: jest.fn(async (roomId: string) => {
      rooms[roomId] = rooms[roomId] || [];
    }),
    getRoom: jest.fn((roomId: string) => (rooms[roomId] ? { roomId } : null)),
    sendEvent: jest.fn(async (roomId: string, type: string, content: any) => {
      rooms[roomId] = rooms[roomId] || [];
      const ev: RoomEvent = {
        id: `ev${rooms[roomId].length + 1}`,
        type,
        content,
        sender: client.userId,
        timestamp: Date.now(),
      };
      rooms[roomId].push(ev);
      emitter.emit(
        'Room.timeline',
        {
          getType: () => type,
          getContent: () => content,
          getId: () => ev.id,
          getSender: () => ev.sender,
          getTs: () => ev.timestamp,
        },
        { roomId },
      );
    }),
  };
  lastClient = client;
  return client;
}

export function __getLastClient() {
  return lastClient;
}

export function __resetMatrix() {
  lastClient = null;
  Object.keys(rooms).forEach((r) => delete rooms[r]);
}

export type MatrixClient = any;
export type MatrixEvent = any;
export type LoginRequest = any;
export type LoginResponse = any;
export type RegisterResponse = any;
