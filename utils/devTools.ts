// Development Tools - Debug utilities for development

import React from 'react';
import { gun } from '@/services/gun';
import { globalState } from '@/services/globalState';
import { AuthService } from '@/services/auth';
import { StorageService } from '@/services/storage';

// Enable debug mode in development
export const enableDebugMode = () => {
  if (!__DEV__) return;

  // Attach services to window for debugging
  (window as any).gun = gun;
  (window as any).globalState = globalState;
  (window as any).AuthService = AuthService;
  (window as any).StorageService = StorageService;

  // Add debug utilities
  (window as any).debugUtils = {
    // Gun.js utilities
    listAllUsers: () => {
      gun.get('onx_users').map().once((data, key) => {
        console.log('User:', key, data);
      });
    },

    listAllMessages: () => {
      gun.get('onx_chats').map().once((chatData, chatId) => {
        console.log('Chat:', chatId);
        gun.get('onx_chats').get(chatId).map().once((messageData, messageId) => {
          console.log('  Message:', messageId, messageData);
        });
      });
    },

    clearAllData: () => {
      if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        gun.get('onx_users').put(null);
        gun.get('onx_chats').put(null);
        gun.get('onx_posts').put(null);
        gun.get('onx_notifications').put(null);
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
    createTestUser: (username: string) => {
      gun.get('onx_users').get(username).put({
        id: `test_${username}`,
        username,
        fullName: `Test ${username}`,
        password: 'password123',
        createdAt: new Date().toISOString(),
        isOnline: Math.random() > 0.5,
        lastSeen: new Date().toISOString(),
        bio: `I'm a test user named ${username}`,
        interests: ['Testing', 'Development'],
      });
      console.log(`Created test user: ${username}`);
    },

    createTestMessage: (fromUser: string, toUser: string, text: string) => {
      const chatId = [fromUser, toUser].sort().join('_');
      const messageId = `msg_${Date.now()}`;
      
      gun.get('onx_chats').get(chatId).get(messageId).put({
        id: messageId,
        text,
        sender: fromUser,
        senderName: `Test ${fromUser}`,
        timestamp: Date.now(),
        chatId,
        type: 'text',
        isDelivered: true,
        isRead: false,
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
      gun.on('hi', (peer) => {
        console.log('🟢 Connected to peer:', peer);
      });

      gun.on('bye', (peer) => {
        console.log('🔴 Disconnected from peer:', peer);
      });

      console.log('Network monitoring enabled');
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