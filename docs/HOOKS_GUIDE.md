# Generic App Hooks Guide

## Custom Hooks Architecture

Generic App uses custom hooks to encapsulate business logic and provide clean, reusable APIs for components.

## 🎣 Hook Categories

### 1. Data Hooks
- `useAuth` - Authentication state and actions
- `useUsers` - User data management
- `useMessages` - Chat functionality
- `useNotifications` - Notification system

### 2. Utility Hooks
- `useRealtime` - Real-time subscriptions
- `useGlobalState` - Global state management
- `useDebounce` - Debounced values
- `useLocalStorage` - Local storage operations

### 3. UI Hooks
- `useModal` - Modal state management
- `useForm` - Form state and validation
- `useInfiniteScroll` - Infinite scrolling
- `useKeyboard` - Keyboard state

## 🔧 Core Hooks

### useAuth Hook
```typescript
// hooks/useAuth.ts
import { useState, useEffect } from 'react';
import { AuthService } from '@/services/auth/AuthService';
import { AuthUser, ApiResponse } from '@/types';

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);
      await AuthService.initialize();
      
      const user = await AuthService.getCurrentUser();
      const authenticated = await AuthService.isAuthenticated();
      
      setCurrentUser(user);
      setIsAuthenticated(authenticated);
    } catch (error) {
      console.error('useAuth: Error initializing auth:', error);
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<ApiResponse<AuthUser>> => {
    setIsLoading(true);
    try {
      const result = await AuthService.login(username, password);
      
      if (result.success && result.data) {
        setCurrentUser(result.data);
        setIsAuthenticated(true);
      }
      
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await AuthService.logout();
      setCurrentUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    currentUser,
    isLoading,
    isAuthenticated,
    login,
    logout,
    refresh: initializeAuth,
  };
}

// Usage in component
function LoginScreen() {
  const { login, isLoading, currentUser } = useAuth();
  
  const handleLogin = async () => {
    const result = await login(username, password);
    if (result.success) {
      // Handle success
    }
  };
  
  return (
    <Button 
      title="Login" 
      onPress={handleLogin} 
      loading={isLoading} 
    />
  );
}
```

### useUsers Hook
```typescript
// hooks/useUsers.ts
import { useState, useEffect } from 'react';
import { databaseService, DatabaseUser } from '@/services/database/DatabaseService';
import { useAuth } from './useAuth';

export function useUsers() {
  const { currentUser } = useAuth();
  const [allUsers, setAllUsers] = useState<DatabaseUser[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<DatabaseUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadUsers();
      setupRealtimeListeners();
    }
  }, [currentUser]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const users = await databaseService.getAllUsers();
      const filteredUsers = users.filter(user => user.username !== currentUser?.username);
      
      setAllUsers(filteredUsers);
      setOnlineUsers(filteredUsers.filter(user => user.isOnline));
    } catch (error) {
      console.error('useUsers: Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeListeners = () => {
    if (!currentUser) return;

    const unsubscribe = databaseService.onAllUsers((userData, username) => {
      if (userData && username !== currentUser.username) {
        const userInfo = { ...userData, username };

        setAllUsers(prev => {
          const filtered = prev.filter(u => u.username !== username);
          return [...filtered, userInfo];
        });

        if (userData.isOnline) {
          setOnlineUsers(prev => {
            const filtered = prev.filter(u => u.username !== username);
            return [...filtered, userInfo];
          });
        } else {
          setOnlineUsers(prev => prev.filter(u => u.username !== username));
        }
      }
    });

    return unsubscribe;
  };

  const searchUsers = (query: string): DatabaseUser[] => {
    if (!query.trim()) return onlineUsers;

    const lowercaseQuery = query.toLowerCase();
    return allUsers.filter(user =>
      user.fullName.toLowerCase().includes(lowercaseQuery) ||
      user.username.toLowerCase().includes(lowercaseQuery) ||
      (user.bio && user.bio.toLowerCase().includes(lowercaseQuery))
    );
  };

  return {
    allUsers,
    onlineUsers,
    loading,
    searchUsers,
    refresh: loadUsers,
  };
}

// Usage in component
function UsersList() {
  const { allUsers, onlineUsers, loading, searchUsers } = useUsers();
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredUsers = searchQuery ? searchUsers(searchQuery) : onlineUsers;
  
  if (loading) return <LoadingSpinner />;
  
  return (
    <FlatList
      data={filteredUsers}
      renderItem={({ item }) => <UserCard user={item} />}
    />
  );
}
```

### useMessages Hook
```typescript
// hooks/useMessages.ts
import { useState, useEffect, useCallback } from 'react';
import { databaseService, DatabaseMessage } from '@/services/database/DatabaseService';
import { useAuth } from './useAuth';

export function useMessages(chatUsername?: string) {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<DatabaseMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser && chatUsername) {
      const newChatId = databaseService.getChatId(currentUser.username, chatUsername);
      setChatId(newChatId);
      loadMessages(newChatId);
    }
  }, [currentUser, chatUsername]);

  const loadMessages = async (chatId: string) => {
    setLoading(true);
    try {
      const chatMessages = await databaseService.getChatMessages(chatId);
      setMessages(chatMessages);
      
      // Set up real-time listener
      const unsubscribe = databaseService.onChatMessages(chatId, (message) => {
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== message.id);
          return [...filtered, message].sort((a, b) => a.timestamp - b.timestamp);
        });
      });

      return unsubscribe;
    } catch (error) {
      console.error('useMessages: Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = useCallback(async (text: string): Promise<boolean> => {
    if (!currentUser || !chatId || !text.trim()) return false;

    try {
      await databaseService.sendMessage({
        text: text.trim(),
        sender: currentUser.username,
        senderName: currentUser.fullName,
        chatId,
        type: 'text',
      });
      
      return true;
    } catch (error) {
      console.error('useMessages: Error sending message:', error);
      return false;
    }
  }, [currentUser, chatId]);

  return {
    messages,
    loading,
    sendMessage,
    chatId,
  };
}

// Usage in component
function ChatScreen({ chatUsername }: { chatUsername: string }) {
  const { messages, sendMessage, loading } = useMessages(chatUsername);
  const [messageText, setMessageText] = useState('');
  
  const handleSend = async () => {
    const success = await sendMessage(messageText);
    if (success) {
      setMessageText('');
    }
  };
  
  return (
    <View>
      <FlatList
        data={messages}
        renderItem={({ item }) => <MessageBubble message={item} />}
      />
      <TextInput
        value={messageText}
        onChangeText={setMessageText}
        onSubmitEditing={handleSend}
      />
    </View>
  );
}
```

## 🛠️ Utility Hooks

### useDebounce Hook
```typescript
// hooks/useDebounce.ts
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Usage
function SearchComponent() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  useEffect(() => {
    if (debouncedSearchTerm) {
      // Perform search
      performSearch(debouncedSearchTerm);
    }
  }, [debouncedSearchTerm]);
  
  return (
    <TextInput
      value={searchTerm}
      onChangeText={setSearchTerm}
      placeholder="Search..."
    />
  );
}
```

### useLocalStorage Hook
```typescript
// hooks/useLocalStorage.ts
import { useState, useEffect } from 'react';
import { StorageService } from '@/services/storage';

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T) => void, () => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  useEffect(() => {
    loadStoredValue();
  }, [key]);

  const loadStoredValue = async () => {
    try {
      const item = await StorageService.get<T>(key);
      if (item !== null) {
        setStoredValue(item);
      }
    } catch (error) {
      console.error('useLocalStorage: Error loading value:', error);
    }
  };

  const setValue = async (value: T) => {
    try {
      setStoredValue(value);
      await StorageService.set(key, value);
    } catch (error) {
      console.error('useLocalStorage: Error setting value:', error);
    }
  };

  const removeValue = async () => {
    try {
      setStoredValue(initialValue);
      await StorageService.remove(key);
    } catch (error) {
      console.error('useLocalStorage: Error removing value:', error);
    }
  };

  return [storedValue, setValue, removeValue];
}

// Usage
function SettingsScreen() {
  const [theme, setTheme, removeTheme] = useLocalStorage('theme', 'light');
  
  return (
    <Button
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      onPress={() => setTheme(theme === 'light' ? 'dark' : 'light')}
    />
  );
}
```

### useModal Hook
```typescript
// hooks/useModal.ts
import { useState, useCallback } from 'react';

export function useModal(initialState = false) {
  const [isOpen, setIsOpen] = useState(initialState);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen(prev => !prev), []);

  return {
    isOpen,
    open,
    close,
    toggle,
  };
}

// Usage
function ProfileScreen() {
  const editModal = useModal();
  const deleteModal = useModal();
  
  return (
    <View>
      <Button title="Edit Profile" onPress={editModal.open} />
      <Button title="Delete Account" onPress={deleteModal.open} />
      
      <Modal visible={editModal.isOpen} onClose={editModal.close}>
        <EditProfileForm />
      </Modal>
      
      <Modal visible={deleteModal.isOpen} onClose={deleteModal.close}>
        <DeleteAccountConfirmation />
      </Modal>
    </View>
  );
}
```

## 🎨 UI Hooks

### useForm Hook
```typescript
// hooks/useForm.ts
import { useState, useCallback } from 'react';

interface FormConfig<T> {
  initialValues: T;
  validate?: (values: T) => Partial<Record<keyof T, string>>;
  onSubmit: (values: T) => Promise<void> | void;
}

export function useForm<T extends Record<string, any>>({
  initialValues,
  validate,
  onSubmit,
}: FormConfig<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setValue = useCallback((field: keyof T, value: any) => {
    setValues(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  }, [errors]);

  const setFieldError = useCallback((field: keyof T, error: string) => {
    setErrors(prev => ({ ...prev, [field]: error }));
  }, []);

  const validateForm = useCallback(() => {
    if (!validate) return true;
    
    const validationErrors = validate(values);
    setErrors(validationErrors);
    
    return Object.keys(validationErrors).length === 0;
  }, [values, validate]);

  const handleSubmit = useCallback(async () => {
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [values, validateForm, onSubmit]);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values,
    errors,
    isSubmitting,
    setValue,
    setFieldError,
    handleSubmit,
    reset,
  };
}

// Usage
function LoginForm() {
  const form = useForm({
    initialValues: { username: '', password: '' },
    validate: (values) => {
      const errors: any = {};
      if (!values.username) errors.username = 'Username is required';
      if (!values.password) errors.password = 'Password is required';
      return errors;
    },
    onSubmit: async (values) => {
      await AuthService.login(values.username, values.password);
    },
  });

  return (
    <View>
      <Input
        label="Username"
        value={form.values.username}
        onChangeText={(value) => form.setValue('username', value)}
        error={form.errors.username}
      />
      <Input
        label="Password"
        value={form.values.password}
        onChangeText={(value) => form.setValue('password', value)}
        error={form.errors.password}
        secureTextEntry
      />
      <Button
        title="Login"
        onPress={form.handleSubmit}
        loading={form.isSubmitting}
      />
    </View>
  );
}
```

### useInfiniteScroll Hook
```typescript
// hooks/useInfiniteScroll.ts
import { useState, useCallback } from 'react';

interface InfiniteScrollConfig<T> {
  fetchData: (page: number) => Promise<T[]>;
  pageSize?: number;
}

export function useInfiniteScroll<T>({
  fetchData,
  pageSize = 20,
}: InfiniteScrollConfig<T>) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      const newData = await fetchData(page);
      
      if (newData.length < pageSize) {
        setHasMore(false);
      }
      
      setData(prev => [...prev, ...newData]);
      setPage(prev => prev + 1);
    } catch (error) {
      console.error('useInfiniteScroll: Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchData, page, loading, hasMore, pageSize]);

  const refresh = useCallback(async () => {
    setData([]);
    setPage(1);
    setHasMore(true);
    setLoading(false);
    await loadMore();
  }, [loadMore]);

  return {
    data,
    loading,
    hasMore,
    loadMore,
    refresh,
  };
}

// Usage
function PostsList() {
  const {
    data: posts,
    loading,
    hasMore,
    loadMore,
    refresh,
  } = useInfiniteScroll({
    fetchData: (page) => PostService.getPosts(page),
    pageSize: 10,
  });

  return (
    <FlatList
      data={posts}
      renderItem={({ item }) => <PostCard post={item} />}
      onEndReached={loadMore}
      onEndReachedThreshold={0.1}
      refreshing={loading}
      onRefresh={refresh}
      ListFooterComponent={
        hasMore ? <LoadingSpinner /> : <Text>No more posts</Text>
      }
    />
  );
}
```

## 🧪 Testing Hooks

### Hook Testing Setup
```typescript
// hooks/__tests__/useAuth.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAuth } from '../useAuth';
import { AuthService } from '@/services/auth/AuthService';

// Mock the AuthService
jest.mock('@/services/auth/AuthService');

describe('useAuth Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with no user', () => {
    const { result } = renderHook(() => useAuth());
    
    expect(result.current.currentUser).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(true);
  });

  it('should login successfully', async () => {
    const mockUser = { id: '1', username: 'test', fullName: 'Test User' };
    (AuthService.login as jest.Mock).mockResolvedValue({
      success: true,
      data: mockUser,
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const response = await result.current.login('test', 'password');
      expect(response.success).toBe(true);
    });

    expect(result.current.currentUser).toEqual(mockUser);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should handle login failure', async () => {
    (AuthService.login as jest.Mock).mockResolvedValue({
      success: false,
      error: 'Invalid credentials',
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const response = await result.current.login('test', 'wrong');
      expect(response.success).toBe(false);
    });

    expect(result.current.currentUser).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
});
```

### Custom Hook Testing Utilities
```typescript
// utils/test-utils.ts
import { renderHook } from '@testing-library/react-hooks';
import { ReactNode } from 'react';

// Wrapper for hooks that need providers
export function renderHookWithProviders<T>(
  hook: () => T,
  providers?: ReactNode
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <>{providers}{children}</>
  );
  
  return renderHook(hook, { wrapper });
}

// Mock hook for testing
export function createMockHook<T>(returnValue: T) {
  return jest.fn(() => returnValue);
}
```

## 📚 Hook Best Practices

### 1. Single Responsibility
Each hook should have one clear purpose:
```typescript
// ✅ Good - focused on authentication
function useAuth() { /* ... */ }

// ❌ Bad - doing too many things
function useAuthAndUsersAndMessages() { /* ... */ }
```

### 2. Consistent Return Values
Use consistent patterns for return values:
```typescript
// ✅ Good - consistent object return
function useData() {
  return {
    data,
    loading,
    error,
    refresh,
  };
}

// ❌ Bad - inconsistent return
function useData() {
  return [data, loading, refresh, error]; // Order matters, hard to remember
}
```

### 3. Error Handling
Always handle errors gracefully:
```typescript
function useApiCall() {
  const [error, setError] = useState<string | null>(null);
  
  const callApi = async () => {
    try {
      setError(null);
      // API call
    } catch (err: any) {
      setError(err.message);
      console.error('API call failed:', err);
    }
  };
  
  return { error, callApi };
}
```

### 4. Cleanup
Always cleanup subscriptions and timers:
```typescript
function useRealTimeData() {
  useEffect(() => {
    const subscription = subscribeToData(callback);
    
    return () => {
      subscription.unsubscribe();
    };
  }, []);
}
```

### 5. Dependencies
Be explicit about dependencies:
```typescript
// ✅ Good - all dependencies listed
useEffect(() => {
  fetchData(userId, filter);
}, [userId, filter]);

// ❌ Bad - missing dependencies
useEffect(() => {
  fetchData(userId, filter);
}, [userId]); // Missing 'filter'
```

This hook system ensures Generic App has clean, reusable business logic that's easy to test and maintain! 🎣
