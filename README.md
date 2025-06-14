# ONX - Modular Social App

A super modular React Native social application built with Expo, featuring real-time messaging, user management, and a comprehensive admin system.

## 🏗️ Architecture

This app follows a **super modular architecture** designed for rapid development and easy maintenance:

### 📁 Project Structure

```
├── components/
│   ├── atoms/           # Basic building blocks
│   ├── molecules/       # Simple combinations of atoms
│   ├── organisms/       # Complex UI components
│   ├── templates/       # Page layouts
│   └── ui/             # Legacy UI components
├── services/
│   ├── auth/           # Authentication service
│   ├── database/       # Database operations
│   └── storage/        # Local storage
├── hooks/              # Custom React hooks
├── types/              # TypeScript definitions
├── utils/              # Utility functions
├── config/             # App configuration
└── app/                # Expo Router pages
```

### 🧩 Component Architecture

#### Atoms
- **Text**: Styled text component with variants
- **Icon**: Lucide icon wrapper
- **Touchable**: Enhanced TouchableOpacity
- **Container**: Flexible container with spacing

#### Molecules
- **UserInfo**: User avatar + name display
- **StatusBadge**: User status indicator
- **StatCard**: Metric display card
- **MessageBubble**: Chat message component

#### Organisms
- **UserCard**: Complete user profile card
- **ChatList**: List of chat conversations

#### Templates
- **AuthTemplate**: Login/signup page layout
- **MainTemplate**: Main app page layout

### 🔧 Services

#### DatabaseService
Centralized database operations using Gun.js:
- User CRUD operations
- Message handling
- Real-time subscriptions
- Role management

#### AuthService
Complete authentication system:
- Login/signup
- Session management
- Role-based access
- Presence tracking

### 🎣 Custom Hooks

#### useAuth
Authentication state management:
```typescript
const { currentUser, login, logout, isAuthenticated } = useAuth();
```

#### useUsers
User data management:
```typescript
const { allUsers, onlineUsers, searchUsers } = useUsers();
```

#### useMessages
Chat functionality:
```typescript
const { messages, sendMessage } = useMessages(chatUsername);
```

#### useRealtime
Real-time subscriptions:
```typescript
const { subscribeToUser, subscribeToChat } = useRealtime();
```

### ⚙️ Configuration

#### Feature Flags
Enable/disable features easily:
```typescript
// config/features.ts
export const FEATURES = {
  MESSAGING: { REAL_TIME: true },
  ADMIN: { USER_MANAGEMENT: true },
  // ...
};
```

#### Environment Config
Centralized environment settings:
```typescript
// config/environment.ts
export const ENV = {
  API_URL: process.env.EXPO_PUBLIC_API_URL,
  DEBUG_MODE: __DEV__,
  // ...
};
```

### 🛠️ Utilities

#### Validation
Input validation functions:
```typescript
import { validateEmail, validateUsername } from '@/utils/validation';
```

#### Performance Monitoring
Track performance metrics:
```typescript
import { measureAsync, startTimer } from '@/utils/performance';
```

#### Logging
Structured logging system:
```typescript
import { logInfo, logError } from '@/utils/logger';
```

## 🚀 Getting Started

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```

### Building
```bash
npm run build:web
```

## 🎯 Key Features

- **Real-time Messaging**: Instant chat with Gun.js
- **User Management**: Complete user profiles and connections
- **Admin Dashboard**: Role-based user administration
- **Modular Design**: Hot-swappable components and services
- **Type Safety**: Full TypeScript coverage
- **Performance**: Optimized with monitoring and caching
- **Responsive**: Works on web, iOS, and Android

## 🔄 Hot-Swappable Modules

Every component, service, and hook is designed to be completely independent:

- **Components**: Props-based, no external dependencies
- **Services**: Interface-based, easily replaceable
- **Hooks**: Business logic separated from UI
- **Types**: Shared contracts for consistency

## 📱 Platform Support

- **Web**: Full functionality
- **iOS**: Native performance
- **Android**: Native performance

## 🧪 Development Philosophy

This architecture enables **vibe coding** - rapid development with:
- Zero breaking changes when modifying modules
- Clean separation of concerns
- Easy testing and debugging
- Scalable codebase structure
- Developer-friendly APIs

## 📚 Usage Examples

### Creating a New Feature
1. Define types in `types/`
2. Create service methods in `services/`
3. Build custom hook in `hooks/`
4. Compose UI with atoms/molecules
5. Add feature flag in `config/`

### Adding a New Component
1. Start with atoms for basic elements
2. Combine into molecules for simple features
3. Build organisms for complex functionality
4. Use templates for page layouts

This modular approach ensures your ONX app remains maintainable and scalable as it grows! 🎉