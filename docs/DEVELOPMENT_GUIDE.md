# UNDERGROUND Development Guide

## Quick Start for New Developers

Welcome to UNDERGROUND! This guide will get you up and running quickly with our modular architecture.

## 🚀 Setup

```bash
# Clone and install
git clone <repository-url>
cd underground
npm install

# Start development
npm run dev
```

## 🧩 Understanding the Architecture

### The Big Picture
```
User Interaction → Hooks → Services → Database → Real-time Updates → UI
```

### Component Hierarchy
```
Pages (app/) → Templates → Organisms → Molecules → Atoms
```

## 📁 Project Structure Deep Dive

```
underground/
├── 📱 app/                    # Expo Router pages
│   ├── (auth)/               # Authentication screens
│   ├── (tabs)/               # Main app tabs
│   └── _layout.tsx           # Root layout
├── 🧩 components/            # Reusable UI components
│   ├── atoms/                # Basic building blocks
│   ├── molecules/            # Simple combinations
│   ├── organisms/            # Complex components
│   ├── templates/            # Page layouts
│   └── ui/                   # Specialized components
├── 🎣 hooks/                 # Custom React hooks
├── 🔧 services/              # Business logic & APIs
├── 🎨 styles/                # Design system
├── 🛠️ utils/                 # Helper functions
├── 📊 types/                 # TypeScript definitions
└── ⚙️ config/                # App configuration
```

## 🎯 Development Workflow

### 1. Creating a New Feature

Let's say you want to add a "Notifications" feature:

#### Step 1: Define Types
```typescript
// types/notification.ts
export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'like' | 'follow';
  title: string;
  content: string;
  image?: string;
  isRead: boolean;
  createdAt: string;
}
```

#### Step 2: Create Service
```typescript
// services/notifications/NotificationService.ts
export class NotificationService {
  static async getNotifications(userId: string): Promise<Notification[]> {
    // Implementation
  }
  
  static async markAsRead(notificationId: string): Promise<void> {
    // Implementation
  }
}
```

#### Step 3: Build Hook
```typescript
// hooks/useNotifications.ts
export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  
  const markAsRead = useCallback(async (id: string) => {
    await NotificationService.markAsRead(id);
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  }, []);
  
  return { notifications, loading, markAsRead };
}
```

#### Step 4: Create Components
```typescript
// components/molecules/NotificationItem/NotificationItem.tsx
export function NotificationItem({ notification, onPress }: NotificationItemProps) {
  return (
    <Touchable onPress={onPress} style={styles.container}>
      <Text variant="body" weight={notification.isRead ? 'regular' : 'bold'}>
        {notification.title}
      </Text>
      <Text variant="caption">{notification.content}</Text>
    </Touchable>
  );
}

// components/organisms/NotificationsList/NotificationsList.tsx
export function NotificationsList() {
  const { notifications, markAsRead } = useNotifications();
  
  return (
    <FlatList
      data={notifications}
      renderItem={({ item }) => (
        <NotificationItem 
          notification={item} 
          onPress={() => markAsRead(item.id)} 
        />
      )}
    />
  );
}
```

#### Step 5: Add to App
```typescript
// app/(tabs)/notifications.tsx
import { NotificationsList } from '@/components/organisms/NotificationsList';

export default function NotificationsScreen() {
  return (
    <MainTemplate>
      <NotificationsList />
    </MainTemplate>
  );
}
```

### 2. Modifying Existing Features

#### Finding the Right File
```bash
# Looking for user-related code?
find . -name "*user*" -type f

# Need to modify authentication?
ls services/auth/

# Want to update a component?
ls components/organisms/
```

#### Making Changes
1. **Components**: Look in `components/` hierarchy
2. **Business Logic**: Check `hooks/` and `services/`
3. **Types**: Update in `types/`
4. **Styling**: Modify in component's StyleSheet

### 3. Adding New Pages

```typescript
// app/(tabs)/new-feature.tsx
import { MainTemplate } from '@/components/templates/MainTemplate';
import { NewFeatureContent } from '@/components/organisms/NewFeatureContent';

export default function NewFeatureScreen() {
  return (
    <MainTemplate>
      <NewFeatureContent />
    </MainTemplate>
  );
}
```

## 🎨 Styling Guidelines

### Using the Design System
```typescript
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.neutral[900],
  }
});
```

### Dark Mode Design

UNDERGROUND uses a dark-themed design with a charcoal background and gold accents:

```typescript
// Dark mode colors
export const COLORS = {
  primary: {
    50: '#FFF8E1',
    100: '#FFECB3',
    500: '#B99C5A', // Gold primary color
    600: '#B37F00',
    700: '#996A00',
    900: '#664600',
  },
  neutral: {
    50: '#0E0D0A', // Darkest background
    100: '#1B1A17', // Card background
    200: '#262521', // Borders
    300: '#403F3B', // Disabled text
    400: '#6B6A65', // Placeholder text
    500: '#9E9D96', // Secondary text
    600: '#DAD7CE', // Primary text
    700: '#EDEBE6', // Highlighted text
    800: '#F6F5F2', // Bright text
    900: '#FFFFFF', // White text
  },
  white: '#1B1A17', // Card background in dark mode
  black: '#000000',
}; 
```

### Color Guidelines

UNDERGROUND defines a dark-oriented palette in `utils/constants.ts`. Use these
`COLORS` tokens instead of hard-coded values to keep the UI consistent:

```typescript
import { COLORS } from '@/utils/constants';

const styles = StyleSheet.create({
  highlight: {
    backgroundColor: COLORS.primary[500],
    color: COLORS.white,
  },
});
```

You can override the palette for a business brand by creating a custom theme.
`createCustomTheme` merges your overrides with the default light theme:

```typescript
import { createCustomTheme } from '@/styles/theme';
import { COLORS } from '@/utils/constants';

const businessTheme = createCustomTheme({
  colors: {
    ...COLORS,
    primary: {
      ...COLORS.primary,
      500: '#FF5722', // Brand primary color
    },
  },
});
```


## 🔧 Working with Services

### Service Pattern
```typescript
export class YourService {
  // Static methods for stateless operations
  static async getData(): Promise<Data[]> {
    try {
      // Implementation
      return data;
    } catch (error) {
      console.error('YourService: Error getting data:', error);
      throw error;
    }
  }
}
```

### Using Services in Hooks
```typescript
export function useYourFeature() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await YourService.getData();
      setData(result);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    loadData();
  }, [loadData]);
  
  return { data, loading, refresh: loadData };
}
```

## 🎣 Hook Patterns

### Data Fetching Hook
```typescript
export function useDataFetching<T>(
  fetchFn: () => Promise<T>,
  dependencies: any[] = []
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFn();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, dependencies);
  
  useEffect(() => {
    fetch();
  }, [fetch]);
  
  return { data, loading, error, refetch: fetch };
}
```

### Real-time Hook
```typescript
export function useRealTimeData<T>(
  subscriptionFn: (callback: (data: T) => void) => () => void,
  dependencies: any[] = []
) {
  const [data, setData] = useState<T[]>([]);
  
  useEffect(() => {
    const unsubscribe = subscriptionFn((newData) => {
      setData(prev => [...prev, newData]);
    });
    
    return unsubscribe;
  }, dependencies);
  
  return data;
}
```

## 🧪 Testing Your Code

### Component Tests
```typescript
// components/atoms/Button/Button.test.tsx
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from './Button';

describe('Button', () => {
  it('should render with title', () => {
    const { getByText } = render(
      <Button title="Test" onPress={() => {}} />
    );
    expect(getByText('Test')).toBeTruthy();
  });
});
```

### Hook Tests
```typescript
// hooks/useAuth.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAuth } from './useAuth';

describe('useAuth', () => {
  it('should login successfully', async () => {
    const { result } = renderHook(() => useAuth());
    
    await act(async () => {
      await result.current.login('user', 'pass');
    });
    
    expect(result.current.isAuthenticated).toBe(true);
  });
});
```

## 🐛 Debugging Tips

### Common Issues and Solutions

#### 1. Component Not Updating
```typescript
// ❌ Wrong - mutating state
setUsers(users.push(newUser));

// ✅ Correct - creating new array
setUsers([...users, newUser]);
```

#### 2. Hook Dependencies
```typescript
// ❌ Wrong - missing dependencies
useEffect(() => {
  fetchData(userId);
}, []);

// ✅ Correct - include all dependencies
useEffect(() => {
  fetchData(userId);
}, [userId]);
```

#### 3. Memory Leaks
```typescript
// ❌ Wrong - not cleaning up
useEffect(() => {
  const subscription = subscribeToData(callback);
}, []);

// ✅ Correct - cleanup function
useEffect(() => {
  const subscription = subscribeToData(callback);
  return () => subscription.unsubscribe();
}, []);
```

### Debug Tools

#### Enable Debug Mode
```typescript
// In development, enable debugging
if (__DEV__) {
  // Gun.js debug
  window.gun = gun;
  
  // Global state debug
  window.globalState = globalState;
  
  // Performance monitoring
  window.performance = performanceMonitor;
}
```

## 🚀 Performance Tips

### Optimize Re-renders
```typescript
// Use React.memo for expensive components
export const ExpensiveComponent = React.memo(({ data }: Props) => {
  return <ComplexVisualization data={data} />;
});

// Use useMemo for expensive calculations
const expensiveValue = useMemo(() => {
  return heavyCalculation(data);
}, [data]);

// Use useCallback for stable function references
const handlePress = useCallback(() => {
  onPress(id);
}, [id, onPress]);
```

### Lazy Loading
```typescript
// Lazy load heavy components
const HeavyComponent = lazy(() => import('./HeavyComponent'));

function App() {
  return (
    <Suspense fallback={<Loading />}>
      <HeavyComponent />
    </Suspense>
  );
}
```

## 📦 Adding Dependencies

### Before Adding a New Package
1. Check if existing utilities can solve the problem
2. Consider the bundle size impact
3. Ensure it's actively maintained
4. Check platform compatibility (web/mobile)

### Installation
```bash
# Install new dependency
npm install package-name

# Install types if needed
npm install @types/package-name --save-dev
```

## 🏗️ PWA Builder

UNDERGROUND includes a small tool for generating Progressive Web App (PWA)
packages for a tenant. You can find the source under
`app/screens/dashboard/pwa-builder/`:

```text
pwa-builder/
├── index.tsx                # Entry screen rendered inside the dashboard
├── PWAManagementScreen.tsx  # View for previously built PWAs
components/pwa-builder/      # Form and preview components
│   └── core/
│       ├── atoms/
│       │   ├── TextInput.tsx
│       │   ├── ColorPicker.tsx
│       │   ├── ImagePicker.tsx
│       │   └── index.ts
│       ├── molecules/
│       │   ├── TextInput.tsx
│       │   ├── ColorPicker.tsx
│       │   ├── ImagePicker.tsx
│       │   └── index.ts
│       └── organisms/
│           ├── PWAConfigForm.tsx
│           └── index.ts
hooks/pwa-builder/           # usePWABuilder hook
services/pwa-builder/        # Template and builder services
```

### Launching the Builder

1. Start the Expo development server:
   ```bash
   npm run dev
   ```
2. Open the app in the simulator or Expo Go and navigate to **Dashboard → PWA
   Builder**. Only vendor administrators can access this tab.

### Running Tests

Tests for builder services and hooks live alongside the rest of the project.
Run Jest with the path to the builder folder to execute them:

```bash
npm test app/screens/dashboard/pwa-builder
```
You can also run `npm test` without arguments to execute the entire suite.

## 🔄 Git Workflow

### Branch Naming
```bash
# Feature branches
git checkout -b feature/user-notifications

# Bug fixes
git checkout -b fix/login-validation

# Refactoring
git checkout -b refactor/auth-service
```

### Commit Messages
```bash
# Format: type(scope): description
git commit -m "feat(auth): add password reset functionality"
git commit -m "fix(ui): resolve button alignment issue"
git commit -m "refactor(hooks): simplify useAuth implementation"
```

## 🎉 Best Practices

### Code Style
1. **Consistent naming**: Use descriptive, consistent names
2. **Small functions**: Keep functions focused and small
3. **Type everything**: Use TypeScript for all code
4. **Document complex logic**: Add comments for complex algorithms

### Component Design
1. **Single responsibility**: Each component has one job
2. **Composition**: Build complex UIs from simple parts
3. **Props interface**: Well-defined TypeScript interfaces
4. **Error boundaries**: Handle errors gracefully

### Performance
1. **Measure first**: Use performance tools before optimizing
2. **Lazy load**: Load components when needed
3. **Memoize**: Cache expensive calculations
4. **Debounce**: Limit API calls and updates

### Security
1. **Validate inputs**: Never trust user input
2. **Encrypt sensitive data**: Use Gun.js SEA for encryption
3. **Sanitize outputs**: Prevent XSS attacks
4. **Use HTTPS**: Always use secure connections

## 🆘 Getting Help

### Documentation
- Check this guide first
- Look at component examples in `/components`
- Review service patterns in `/services`

### Code Examples
- Every component has usage examples
- Check test files for more examples
- Look at existing pages in `/app`

### Debugging
- Use React Developer Tools
- Check browser console for errors
- Enable debug mode in development

Happy coding! 🚀✨
