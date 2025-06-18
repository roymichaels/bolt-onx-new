# UNDERGROUND Architecture Guide

## Overview

UNDERGROUND follows a modular, atomic design architecture that prioritizes:

- **Privacy**: Decentralized data storage and end-to-end encryption
- **Real-time**: Instant updates across all connected devices
- **Composability**: Building complex features from simple, reusable parts
- **Maintainability**: Clear separation of concerns and dependencies
- **Scalability**: Architecture that grows with the product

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
// components/organisms/PostCard/PostCard.tsx
interface PostCardProps {
  post: Post;
  currentUsername?: string;
  onLike: (postId: string) => void;
  onComment: (post: Post) => void;
  onBookmark: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  isBookmarked: boolean;
  onUserPress?: (username: string) => void;
}

export default function PostCard({
  post,
  currentUsername,
  onLike,
  onComment,
  onBookmark,
  onEdit,
  onDelete,
  isBookmarked,
  onUserPress
}: PostCardProps) {
  // Implementation
}
```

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

### Gun.js Database Architecture

UNDERGROUND uses Gun.js for decentralized, real-time data storage:

```typescript
// services/gun.ts
import Gun from 'gun';
import 'gun/sea';

// Use community relay peers for all environments
const peers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
];

const gun = Gun({
  peers,
});

export { gun };
```

### Data Schema

UNDERGROUND uses a carefully designed Gun.js schema:

```
onx_users/            # User profiles
onx_posts/            # Social posts
onx_comments/         # Post comments
onx_chats/            # Direct messages
onx_connections/      # User connections
onx_followers/        # User followers
onx_businesses/       # Business profiles
onx_business_posts/   # Business posts
onx_business_reviews/ # Business reviews
onx_admin_roles/      # User roles and permissions
onx_flagged_content/  # Reported content
```

## State Management

### Global State Architecture

```typescript
// services/globalState/GlobalStateManager.ts
class GlobalStateManager {
  private static instance: GlobalStateManager;
  private currentUser: AuthUser | null = null;
  private onlineUsers: OnlineUser[] = [];
  private allUsers: OnlineUser[] = [];
  private chats: Map<string, ChatInfo> = new Map();
  private listeners: Set<() => void> = new Set();

  static getInstance(): GlobalStateManager {
    if (!GlobalStateManager.instance) {
      GlobalStateManager.instance = new GlobalStateManager();
    }
    return GlobalStateManager.instance;
  }
  
  // Methods for state management
}

export const globalState = GlobalStateManager.getInstance();
```

### Hook-based State Access

```typescript
// hooks/useGlobalState.ts
export function useGlobalState() {
  const [currentUser, setCurrentUserState] = useState<AuthUser | null>(globalState.getCurrentUser());
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>(globalState.getOnlineUsers());
  const [allUsers, setAllUsers] = useState<OnlineUser[]>(globalState.getAllUsers());
  
  useEffect(() => {
    const unsubscribe = globalState.subscribe(() => {
      setCurrentUserState(globalState.getCurrentUser());
      setOnlineUsers(globalState.getOnlineUsers());
      setAllUsers(globalState.getAllUsers());
    });
    
    return unsubscribe;
  }, []);
  
  return {
    currentUser,
    onlineUsers,
    allUsers,
    // Other state and methods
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

// 5. Real-time Update (Gun.js listener)
gun.get('onx_chats').get(chatId).map().on((messageData, messageId) => {
  // Update local state
});

// 6. UI Update (React re-render)
// Component automatically re-renders with new message
```

## Security Architecture

### SEA (Security, Encryption, Authorization)

```typescript
// services/sea.ts
class SEAService {
  private static instance: SEAService;
  private userPair: any = null;

  // Initialize user's cryptographic key pair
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
  
  // Encrypt sensitive data
  async encryptSensitiveUserData(data: any, username: string): Promise<string | null> {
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

export const seaService = SEAService.getInstance();
```

### Data Validation

```typescript
export const validateUser = (userData: any): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!userData.username || userData.username.length < 3 || userData.username.length > 20) {
    errors.push('Username must be 3-20 characters');
  }
  
  if (!/^[a-zA-Z0-9_]+$/.test(userData.username)) {
    errors.push('Username can only contain letters, numbers, and underscores');
  }
  
  if (!userData.fullName || userData.fullName.length < 2) {
    errors.push('Full name must be at least 2 characters');
  }
  
  return { isValid: errors.length === 0, errors };
};
```

## Admin Dashboard

The admin dashboard provides comprehensive tools for platform management:

### User Management

```typescript
// components/organisms/Dashboard/UserManagement.tsx
export default function UserManagement({ onRefresh }: UserManagementProps) {
  // State and methods for managing users
  
  const updateUserRole = (username: string, newRole: string) => {
    gun.get('onx_admin_roles').get(username).put({
      role: newRole,
      status: 'active',
      grantedAt: new Date().toISOString(),
      grantedBy: currentUser?.username,
    });
  };
  
  const updateUserStatus = (username: string, newStatus: string) => {
    gun.get('onx_user_status').get(username).put({
      status: newStatus,
      reason: newStatus === 'active' ? '' : 'Administrative action',
      actionBy: currentUser?.username,
      actionAt: new Date().toISOString(),
    });
  };
  
  // Render user management UI
}
```

### Content Moderation

```typescript
// components/organisms/Dashboard/ContentModeration.tsx
export default function ContentModeration({ onRefresh }: ContentModerationProps) {
  // State and methods for moderating content
  
  const handleDeleteContent = (item: any) => {
    if (item.type === 'post') {
      gun.get('onx_posts').get(item.contentId).put(null);
    } else if (item.type === 'comment') {
      gun.get('onx_comments').get(item.contentId).put(null);
    }
    
    gun.get('onx_flagged_content').get(item.id).put(null);
  };
  
  const handleBanUser = (username: string) => {
    gun.get('onx_user_status').get(username).put({
      status: 'banned',
      reason: 'Violation of community guidelines',
      actionBy: currentUser?.username,
      actionAt: new Date().toISOString(),
    });
  };
  
  // Render content moderation UI
}
```

### KYC Verification

Admins review identity documents submitted to `onx_kyc_requests`. Approved users have `isVerified: true` on their profile.

```typescript
await AdminService.approveKyc('vendor123');
```

### Reputation Scoring

Each user has a `reputationScore` (0-100) stored in `onx_reputation`. Admins can adjust scores when handling reports.

```typescript
await AdminService.setReputation('user123', 95);
```

### Admin Workflow

1. Check the dashboard for new KYC submissions.
2. Approve or reject each request with a reason.
3. Monitor reputation scores and apply suspensions when necessary.

## Performance Optimization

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

## Testing Strategy

### Component Testing

```typescript
// components/atoms/Button/Button.test.tsx
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from './Button';

describe('Button Component', () => {
  it('renders correctly with title', () => {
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

## Deployment Strategy

UNDERGROUND can be deployed to various platforms:

1. **Development**: Expo Go app for testing
2. **Testing**: Expo Development Builds for internal testing
3. **Production**: Expo EAS Build for App Store and Google Play
4. **Web**: Expo EAS Build for web deployment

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

This architecture ensures UNDERGROUND remains maintainable, scalable, and secure as it grows.
