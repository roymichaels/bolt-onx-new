# UNDERGROUND Architecture Deep Dive

## Table of Contents
1. [Overview](#overview)
2. [Component Architecture](#component-architecture)
3. [Service Layer](#service-layer)
4. [State Management](#state-management)
5. [Data Flow](#data-flow)
6. [Security Architecture](#security-architecture)
7. [Performance Strategy](#performance-strategy)
8. [Testing Strategy](#testing-strategy)

## Overview

UNDERGROUND follows a **modular, atomic design architecture** that prioritizes:
- **Composability**: Build complex features from simple, reusable parts
- **Maintainability**: Clear separation of concerns and dependencies
- **Scalability**: Architecture that grows with your product
- **Developer Experience**: Intuitive APIs and clear patterns

## Component Architecture

### Atomic Design Hierarchy

```
Atoms → Molecules → Organisms → Templates → Pages
```

#### Atoms (Basic Building Blocks)
```typescript
// components/atoms/Text/Text.tsx
interface TextProps {
  variant: 'h1' | 'h2' | 'body' | 'caption';
  weight: 'regular' | 'medium' | 'bold';
  color?: string;
  children: React.ReactNode;
}

export function Text({ variant, weight, color, children }: TextProps) {
  return (
    <RNText style={[styles[variant], styles[weight], { color }]}>
      {children}
    </RNText>
  );
}
```

#### Molecules (Simple Combinations)
```typescript
// components/molecules/UserInfo/UserInfo.tsx
interface UserInfoProps {
  username: string;
  fullName: string;
  avatar?: string;
  showOnlineStatus?: boolean;
}

export function UserInfo({ username, fullName, avatar, showOnlineStatus }: UserInfoProps) {
  return (
    <View style={styles.container}>
      <Avatar source={avatar} name={fullName} showOnlineStatus={showOnlineStatus} />
      <View style={styles.info}>
        <Text variant="body" weight="medium">{fullName}</Text>
        <Text variant="caption" color={COLORS.neutral[500]}>@{username}</Text>
      </View>
    </View>
  );
}
```

#### Organisms (Complex Components)
```typescript
// components/organisms/UserCard/UserCard.tsx
interface UserCardProps {
  user: User;
  onPress?: () => void;
  onAction?: (action: string) => void;
  showActions?: boolean;
}

export function UserCard({ user, onPress, onAction, showActions }: UserCardProps) {
  return (
    <Touchable onPress={onPress} style={styles.container}>
      <UserInfo {...user} showOnlineStatus />
      {user.bio && <Text variant="caption">{user.bio}</Text>}
      {showActions && (
        <View style={styles.actions}>
          <Button title="View Profile" onPress={() => onAction?.('view')} />
          <Button title="Message" onPress={() => onAction?.('message')} />
        </View>
      )}
    </Touchable>
  );
}
```

#### Templates (Page Layouts)
```typescript
// components/templates/MainTemplate/MainTemplate.tsx
interface MainTemplateProps {
  children: React.ReactNode;
  backgroundColor?: string;
}

export function MainTemplate({ children, backgroundColor }: MainTemplateProps) {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.content}>
        {children}
      </View>
    </SafeAreaView>
  );
}
```

### Component Guidelines

1. **Single Responsibility**: Each component has one clear purpose
2. **Props Interface**: Well-defined TypeScript interfaces
3. **Composition over Inheritance**: Build complex components by combining simpler ones
4. **Style Isolation**: Each component manages its own styles
5. **Platform Awareness**: Handle platform differences gracefully

## Service Layer

### Service Architecture Pattern

```typescript
// services/base/BaseService.ts
export abstract class BaseService {
  protected static handleError(error: any): ApiResponse<never> {
    console.error(`${this.name}: Error:`, error);
    return { success: false, error: error.message || 'An error occurred' };
  }
}

// services/auth/AuthService.ts
export class AuthService extends BaseService {
  private static currentUser: AuthUser | null = null;
  
  static async login(username: string, password: string): Promise<ApiResponse<AuthUser>> {
    try {
      // Implementation
      return { success: true, data: user };
    } catch (error) {
      return this.handleError(error);
    }
  }
}
```

### Service Contracts

Each service implements a clear interface:

```typescript
// services/database/DatabaseInterface.ts
export interface DatabaseInterface {
  // User operations
  createUser(userData: Partial<DatabaseUser>): Promise<DatabaseUser>;
  getUser(username: string): Promise<DatabaseUser | null>;
  updateUser(username: string, updates: Partial<DatabaseUser>): Promise<void>;
  
  // Message operations
  sendMessage(messageData: Partial<DatabaseMessage>): Promise<DatabaseMessage>;
  getChatMessages(chatId: string): Promise<DatabaseMessage[]>;
  
  // Real-time subscriptions
  onUserUpdate(username: string, callback: (user: DatabaseUser) => void): () => void;
  onChatMessages(chatId: string, callback: (message: DatabaseMessage) => void): () => void;
}
```

### Service Implementation

```typescript
// services/database/GunDatabaseService.ts
export class GunDatabaseService implements DatabaseInterface {
  async createUser(userData: Partial<DatabaseUser>): Promise<DatabaseUser> {
    const user: DatabaseUser = {
      id: generateId(),
      ...userData,
      createdAt: new Date().toISOString(),
    };
    
    gun.get('onx_users').get(user.username).put(user);
    return user;
  }
  
  onUserUpdate(username: string, callback: (user: DatabaseUser) => void): () => void {
    const listener = gun.get('onx_users').get(username).on(callback);
    return () => listener.off();
  }
}
```

## State Management

### Global State Architecture

```typescript
// services/globalState/GlobalStateManager.ts
class GlobalStateManager {
  private static instance: GlobalStateManager;
  private state: AppState = initialState;
  private listeners: Set<StateListener> = new Set();
  
  static getInstance(): GlobalStateManager {
    if (!GlobalStateManager.instance) {
      GlobalStateManager.instance = new GlobalStateManager();
    }
    return GlobalStateManager.instance;
  }
  
  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  setState(updates: Partial<AppState>): void {
    this.state = { ...this.state, ...updates };
    this.notifyListeners();
  }
  
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.state));
  }
}
```

### Hook-based State Access

```typescript
// hooks/useGlobalState.ts
export function useGlobalState() {
  const [state, setState] = useState(globalState.getState());
  
  useEffect(() => {
    const unsubscribe = globalState.subscribe(setState);
    return unsubscribe;
  }, []);
  
  return {
    ...state,
    updateUser: (user: AuthUser) => globalState.setCurrentUser(user),
    addUser: (user: OnlineUser) => globalState.addUser(user),
    // ... other actions
  };
}
```

## Data Flow

### Unidirectional Data Flow

```
User Action → Hook → Service → Database → Real-time Update → Global State → UI Update
```

### Example: Sending a Message

```typescript
// 1. User Action (UI Component)
const handleSendMessage = () => {
  sendMessage(messageText);
};

// 2. Hook (Business Logic)
const { sendMessage } = useMessages(chatUsername);

// 3. Service (Data Layer)
const sendMessage = async (text: string) => {
  const message = await databaseService.sendMessage({
    text,
    sender: currentUser.username,
    chatId: getChatId(currentUser.username, chatUsername)
  });
  return message;
};

// 4. Database (Gun.js)
gun.get('onx_chats').get(chatId).get(messageId).put(message);

// 5. Real-time Update (Matrix room)
MatrixMessageService.listenForMessages(chatId, (msg) => {
  // Optionally persist to Gun.js for offline cache
  gun.get('onx_chats').get(chatId).get(msg.id).put({
    text: msg.text,
    sender: msg.sender,
    timestamp: msg.timestamp,
    chatId,
  });
  // Update local state
});

// 6. UI Update (React re-render)
// Component automatically re-renders with new message
```

## Security Architecture

### SEA (Security, Encryption, Authorization)

```typescript
// services/security/SEAService.ts
export class SEAService {
  private userPair: any = null;
  
  async initializeUser(username: string, password: string): Promise<boolean> {
    try {
      const pair = await gun.SEA.pair();
      this.userPair = pair;
      
      const encryptedPair = await gun.SEA.encrypt(pair, password);
      gun.get('onx_user_keys').get(username).put(encryptedPair);
      
      return true;
    } catch (error) {
      console.error('SEA: Error initializing user:', error);
      return false;
    }
  }
  
  async encryptSensitiveData(data: any, username: string): Promise<string | null> {
    try {
      const systemSalt = 'onx_system_salt_2024';
      const combinedKey = username + systemSalt;
      return await gun.SEA.encrypt(data, combinedKey);
    } catch (error) {
      console.error('SEA: Error encrypting data:', error);
      return null;
    }
  }
}
```

### Data Validation

```typescript
// utils/validation/ValidationService.ts
export class ValidationService {
  static validateUser(userData: Partial<DatabaseUser>): ValidationResult {
    const errors: string[] = [];
    
    if (!userData.username || !validateUsername(userData.username)) {
      errors.push('Invalid username format');
    }
    
    if (!userData.fullName || userData.fullName.length < 2) {
      errors.push('Full name must be at least 2 characters');
    }
    
    return { isValid: errors.length === 0, errors };
  }
  
  static sanitizeInput(input: string): string {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .trim();
  }
}
```

## Performance Strategy

### Lazy Loading

```typescript
// components/organisms/LazyUserCard/LazyUserCard.tsx
import { lazy, Suspense } from 'react';

const UserCard = lazy(() => import('./UserCard'));

export function LazyUserCard(props: UserCardProps) {
  return (
    <Suspense fallback={<UserCardSkeleton />}>
      <UserCard {...props} />
    </Suspense>
  );
}
```

### Memoization

```typescript
// hooks/useUsers.ts
export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  
  const searchUsers = useMemo(() => 
    debounce((query: string) => {
      const filtered = users.filter(user => 
        user.fullName.toLowerCase().includes(query.toLowerCase())
      );
      return filtered;
    }, 300),
    [users]
  );
  
  return { users, searchUsers };
}
```

### Performance Monitoring

```typescript
// utils/performance/PerformanceMonitor.ts
export class PerformanceMonitor {
  static measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    
    return fn().finally(() => {
      const duration = performance.now() - start;
      console.log(`Performance: ${name} took ${duration}ms`);
    });
  }
}
```

## Testing Strategy

### Component Testing

```typescript
// components/atoms/Button/Button.test.tsx
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from './Button';

describe('Button Component', () => {
  it('renders correctly', () => {
    const { getByText } = render(
      <Button title="Test Button" onPress={() => {}} />
    );
    expect(getByText('Test Button')).toBeTruthy();
  });
  
  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button title="Test Button" onPress={onPress} />
    );
    
    fireEvent.press(getByText('Test Button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
```

### Service Testing

```typescript
// services/auth/AuthService.test.ts
import { AuthService } from './AuthService';

describe('AuthService', () => {
  beforeEach(() => {
    // Setup test environment
  });
  
  it('should login with valid credentials', async () => {
    const result = await AuthService.login('testuser', 'password123');
    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
  });
  
  it('should reject invalid credentials', async () => {
    const result = await AuthService.login('testuser', 'wrongpassword');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});
```

### Hook Testing

```typescript
// hooks/useAuth.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAuth } from './useAuth';

describe('useAuth Hook', () => {
  it('should initialize with no user', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.currentUser).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
  
  it('should login successfully', async () => {
    const { result } = renderHook(() => useAuth());
    
    await act(async () => {
      const response = await result.current.login('testuser', 'password123');
      expect(response.success).toBe(true);
    });
    
    expect(result.current.isAuthenticated).toBe(true);
  });
});
```

## Best Practices

### Code Organization
1. **Feature-based folders**: Group related files together
2. **Index files**: Clean imports with barrel exports
3. **Consistent naming**: Use clear, descriptive names
4. **Type definitions**: Co-locate types with their usage

### Error Handling
1. **Graceful degradation**: App continues to work even with errors
2. **User-friendly messages**: Clear error communication
3. **Error boundaries**: Catch and handle React errors
4. **Logging**: Comprehensive error tracking

### Performance
1. **Lazy loading**: Load components when needed
2. **Memoization**: Cache expensive calculations
3. **Debouncing**: Limit API calls and updates
4. **Virtualization**: Handle large lists efficiently

### Security
1. **Input validation**: Validate all user inputs
2. **Data encryption**: Encrypt sensitive data
3. **Access control**: Role-based permissions
4. **Secure storage**: Protect stored credentials

## Common Events

Generic App uses a lightweight `eventEmitter` (`utils/eventEmitter.ts`) for cross-service communication. Services emit events so other parts of the app can react without tight coupling. The supported event names and their payload types live in `utils/events.ts`, allowing TypeScript to catch mis-typed event names.

### Event List

- `postCreated` – fired by `PostsService.createPost` when a new post is saved.
- `userLoggedIn` – fired by `AuthService.login` after a session is initialized.
- `userLoggedOut` – fired by `AuthService.logout` after session data is cleared.
- `businessFollowed` – fired by `BusinessService.followBusiness` when a user follows a business.
- `businessProductCreated` – fired by `BusinessService.createBusinessProduct` when a product is stored.
- `notificationCreated` – fired by `NotificationService.create` whenever a notification is stored.
- `commentCreated` – fired by `CommentsService.createComment` when a comment is stored.
- `kycStatusUpdated` – fired by `KYCService.updateVerificationStatus` whenever a user's verification status changes.

### Subscribing via Hooks

```typescript
import { useEffect } from 'react';
import { eventEmitter } from '@/utils';

useEffect(() => {
  const unsubscribe = eventEmitter.on('postCreated', post => {
    console.log('New post', post.id);
  });
  return unsubscribe;
}, []);
```

```typescript
useEffect(() => {
  const unsubscribe = eventEmitter.on('userLoggedOut', user => {
    console.log('Session ended for', user.username);
  });
  return unsubscribe;
}, []);
```

This architecture ensures UNDERGROUND remains maintainable, scalable, and enjoyable to develop as it grows! 🚀
