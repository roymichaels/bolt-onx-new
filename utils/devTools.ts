// Development Tools - Debug utilities for development

import React from 'react';
import { orbitdbService } from '@/services/orbitdb';
import { globalState } from '@/services/globalState';
import { AuthService } from '@/services/auth';
import { StorageService } from '@/services/storage';

// Enable debug mode in development
export const enableDebugMode = () => {
  if (!__DEV__) return;

  // Attach services to window for debugging
  (window as any).orbitdbService = orbitdbService;
  (window as any).globalState = globalState;
  (window as any).AuthService = AuthService;
  (window as any).StorageService = StorageService;

  // Add debug utilities
  (window as any).debugUtils = {
    // Gun.js utilities
    listAllUsers: async () => {
      const db = await orbitdbService.openDoc('users');
      db.all().forEach((doc: any) => {
        console.log('User:', doc._id, doc);
      });
    },

    listAllMessages: async () => {
      const db = await orbitdbService.openFeed('messages_global');
      const entries = db.iterator({ limit: -1 }).collect();
      entries.forEach((e: any) => {
        console.log('Message:', e.hash, e.payload.value);
      });
    },

    clearAllData: async () => {
      if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        const users = await orbitdbService.openDoc('users');
        const chats = await orbitdbService.openFeed('messages_global');
        await users.drop();
        await chats.drop();
        StorageService.clear();
        console.log('All data cleared');
      }
    },

    // Auth utilities
    getCurrentAuth: async () => {
      const user = await AuthService.getCurrentUser();
      const isAuth = await AuthService.isAuthenticated();
      console.log('Auth state:', { user, isAuth });
    },

    // Storage utilities
    listStorage: async () => {
      const keys = await StorageService.getAllKeys();
      for (const key of keys) {
        const value = await StorageService.get(key);
        console.log('Storage:', key, value);
      }
    },

    // Global state utilities
    getGlobalState: () => {
      console.log('Global state:', {
        currentUser: globalState.getCurrentUser(),
        onlineUsers: globalState.getOnlineUsers(),
        allUsers: globalState.getAllUsers(),
        chats: globalState.getAllChats(),
      });
    },

    // Test data generators
    createTestUser: async (username: string) => {
      const db = await orbitdbService.openDoc('users');
      await db.put({
        _id: username,
        fullName: `Test ${username}`,
        createdAt: new Date().toISOString(),
        isOnline: Math.random() > 0.5,
        lastSeen: new Date().toISOString(),
        bio: `I'm a test user named ${username}`,
        interests: ['Testing', 'Development'],
      });
      console.log(`Created test user: ${username}`);
    },

    createTestMessage: async (fromUser: string, toUser: string, text: string) => {
      const chatId = [fromUser, toUser].sort().join('_');
      const feed = await orbitdbService.openFeed(`messages_${chatId}`);
      await feed.add({
        id: `msg_${Date.now()}`,
        content: text,
        senderId: fromUser,
        senderName: `Test ${fromUser}`,
        receiverId: toUser,
        timestamp: new Date().toISOString(),
        chatId,
        type: 'text',
      });
      console.log(`Created test message from ${fromUser} to ${toUser}: ${text}`);
    },

    // Performance monitoring
    monitorPerformance: () => {
      let renderCount = 0;
      const originalRender = React.createElement;
      
      React.createElement = (...args) => {
        renderCount++;
        if (renderCount % 100 === 0) {
          console.log(`React renders: ${renderCount}`);
        }
        return originalRender(...args);
      };
    },

    // Network monitoring
    monitorNetwork: () => {
      console.log('Network monitoring not supported in mock');
    },
  };

  console.log('🛠️ Debug mode enabled! Available commands:');
  console.log('- debugUtils.listAllUsers()');
  console.log('- debugUtils.listAllMessages()');
  console.log('- debugUtils.getCurrentAuth()');
  console.log('- debugUtils.listStorage()');
  console.log('- debugUtils.getGlobalState()');
  console.log('- debugUtils.createTestUser("username")');
  console.log('- debugUtils.createTestMessage("from", "to", "message")');
  console.log('- debugUtils.monitorPerformance()');
  console.log('- debugUtils.monitorNetwork()');
  console.log('- debugUtils.clearAllData() ⚠️');
};

// Performance monitoring utilities
export const measurePerformance = (name: string, fn: () => any) => {
  if (!__DEV__) return fn();

  const start = performance.now();
  const result = fn();
  const end = performance.now();
  
  console.log(`⏱️ ${name} took ${(end - start).toFixed(2)}ms`);
  return result;
};

export const measureAsyncPerformance = async (name: string, fn: () => Promise<any>) => {
  if (!__DEV__) return fn();

  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  
  console.log(`⏱️ ${name} took ${(end - start).toFixed(2)}ms`);
  return result;
};

// Component debug wrapper
export const withDebug = (Component: React.ComponentType<any>, name: string) => {
  if (!__DEV__) return Component;

  return (props: any) => {
    const renderCount = React.useRef(0);
    renderCount.current++;

    React.useEffect(() => {
      console.log(`🔄 ${name} mounted (render #${renderCount.current})`);
      return () => {
        console.log(`🗑️ ${name} unmounted`);
      };
    }, []);

    React.useEffect(() => {
      if (renderCount.current > 1) {
        console.log(`🔄 ${name} re-rendered (render #${renderCount.current})`, props);
      }
    });

    return React.createElement(Component, props);
  };
};

// Hook debug wrapper
export const useDebugValue = (value: any, label: string) => {
  if (!__DEV__) return value;

  React.useEffect(() => {
    console.log(`🎣 ${label}:`, value);
  }, [value, label]);

  return value;
};

// Initialize debug mode
if (__DEV__) {
  enableDebugMode();
}