# UNDERGROUND Debugging Guide 🐛

## Quick Debug Checklist

### 🔍 Component Not Rendering?
```typescript
// 1. Check if data is loading
console.log('Component data:', { users, loading, error });

// 2. Verify props are passed correctly
console.log('Component props:', props);

// 3. Check conditional rendering
if (loading) return <LoadingSpinner />;
if (error) return <ErrorMessage error={error} />;
if (!data) return <EmptyState />;
```

### 🔄 Real-time Updates Not Working?
```typescript
// 1. Verify OrbitDB connection
console.log('OrbitDB address:', orbitdb.id);

// 2. Check listener setup
useEffect(() => {
  const handler = orbitdb.users.events.on('replicated', () => {
    console.log('Real-time update');
  });

  return handler.off; // Don't forget cleanup!
}, []);

// 3. Verify data structure
gun.get('onx_users').get('testuser').once((data) => {
  console.log('User data structure:', data);
});
```

### 🔐 Authentication Issues?
```typescript
// 1. Check auth state
const { currentUser, isAuthenticated, isLoading } = useAuth();
console.log('Auth state:', { currentUser, isAuthenticated, isLoading });

// 2. Verify storage
import { StorageService, STORAGE_KEYS } from '@/services/storage';
StorageService.get(STORAGE_KEYS.CURRENT_USER).then(console.log);
StorageService.get(STORAGE_KEYS.AUTH_TOKEN).then(console.log);

// 3. Check auth service initialization
AuthService.initialize().then(() => {
  console.log('Auth service initialized');
});
```

## 🛠️ Debug Tools

### Enable Debug Mode
```typescript
// Add to your app's entry point
if (__DEV__) {
  // OrbitDB debug
  window.orbitdb = orbitdb;
  
  // Global state debug
  window.globalState = globalState;
  
  // Auth service debug
  window.AuthService = AuthService;
  
  // Storage debug
  window.StorageService = StorageService;
}
```

### Browser Console Commands
```javascript
// Check OrbitDB data
orbitdb.users.all().then(console.log);

// Check global state
globalState.getCurrentUser();
globalState.getAllUsers();

// Check storage
StorageService.getAllKeys().then(console.log);

// Test auth
AuthService.getCurrentUser().then(console.log);
```

### React Developer Tools
1. Install React Developer Tools browser extension
2. Look for components in the React tab
3. Check props and state in real-time
4. Use the Profiler to find performance issues

## 🚨 Common Issues & Solutions

### Issue: "Cannot read properties of undefined"
```typescript
// ❌ Problem
const userName = user.fullName; // user might be undefined

// ✅ Solution
const userName = user?.fullName || 'Unknown User';

// ✅ Better solution with loading state
if (!user) return <LoadingSpinner />;
return <Text>{user.fullName}</Text>;
```

### Issue: Hook Dependencies Warning
```typescript
// ❌ Problem
useEffect(() => {
  fetchData(userId);
}, []); // Missing userId dependency

// ✅ Solution
useEffect(() => {
  fetchData(userId);
}, [userId]); // Include all dependencies

// ✅ Alternative with useCallback
const fetchDataCallback = useCallback(() => {
  fetchData(userId);
}, [userId]);

useEffect(() => {
  fetchDataCallback();
}, [fetchDataCallback]);
```

### Issue: State Not Updating
```typescript
// ❌ Problem - mutating state
setUsers(users.push(newUser));

// ✅ Solution - create new array
setUsers([...users, newUser]);

// ❌ Problem - mutating object
setUser(user.name = 'New Name');

// ✅ Solution - create new object
setUser({ ...user, name: 'New Name' });
```

### Issue: Memory Leaks
```typescript
// ❌ Problem - not cleaning up listeners
useEffect(() => {
  const subscription = gun.get('data').on(callback);
}, []);

// ✅ Solution - cleanup function
useEffect(() => {
  const subscription = gun.get('data').on(callback);
  return () => subscription.off();
}, []);

// ❌ Problem - not clearing timers
useEffect(() => {
  const timer = setInterval(updateData, 1000);
}, []);

// ✅ Solution - clear timer
useEffect(() => {
  const timer = setInterval(updateData, 1000);
  return () => clearInterval(timer);
}, []);
```

### Issue: OrbitDB Data Not Syncing
```typescript
// Check if data is being written correctly
await orbitdb.users.put('testuser', {
  username: 'testuser',
  fullName: 'Test User',
  createdAt: new Date().toISOString()
});

// Verify data was written
orbitdb.users.get('testuser').then((data) => {
  console.log('Written data:', data);
});

// Check for conflicts
gun.get('onx_users').get('testuser').on((data, key, msg, ev) => {
  console.log('Data update:', { data, key, msg });
});
```

## 📊 Performance Debugging

### Check Render Performance
```typescript
// Add to component
import { Profiler } from 'react';

function onRenderCallback(id, phase, actualDuration) {
  console.log('Render performance:', { id, phase, actualDuration });
}

<Profiler id="UsersList" onRender={onRenderCallback}>
  <UsersList />
</Profiler>
```

### Memory Usage
```typescript
// Check memory usage in browser console
console.log('Memory usage:', performance.memory);

// Monitor component re-renders
const renderCount = useRef(0);
renderCount.current++;
console.log(`Component rendered ${renderCount.current} times`);
```

### Network Debugging
```typescript
// Monitor OrbitDB network activity
orbitdb.events.on('peer', (peer) => {
  console.log('Connected to peer:', peer);
});

orbitdb.events.on('peer:disconnect', (peer) => {
  console.log('Disconnected from peer:', peer);
});

// Check peer status
console.log('Current peers:', gun._.opt.peers);
```

## 🧪 Testing Debugging

### Component Testing Issues
```typescript
// Mock services in tests
jest.mock('@/services/auth/AuthService', () => ({
  getCurrentUser: jest.fn().mockResolvedValue(mockUser),
  isAuthenticated: jest.fn().mockResolvedValue(true),
}));

// Debug test failures
test('should render user name', () => {
  const { getByText, debug } = render(<UserCard user={mockUser} />);
  
  // Use debug() to see what's actually rendered
  debug();
  
  expect(getByText('John Doe')).toBeTruthy();
});
```

### Hook Testing Issues
```typescript
// Debug hook state changes
import { renderHook, act } from '@testing-library/react-hooks';

test('should update user state', () => {
  const { result } = renderHook(() => useAuth());
  
  console.log('Initial state:', result.current);
  
  act(() => {
    result.current.login('user', 'pass');
  });
  
  console.log('After login:', result.current);
});
```

## 🔧 Development Tools

### VS Code Extensions
- React Native Tools
- ES7+ React/Redux/React-Native snippets
- TypeScript Importer
- Auto Rename Tag
- Bracket Pair Colorizer

### Browser Extensions
- React Developer Tools
- Redux DevTools (if using Redux)
- OrbitDB Debugger (community extension)

### Debugging Commands
```bash
# Clear Metro cache
npx react-native start --reset-cache

# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for dependency issues
npm audit
npm audit fix
```

## 🎯 Pro Debugging Tips

### 1. Use Descriptive Console Logs
```typescript
// ❌ Bad
console.log(data);

// ✅ Good
console.log('UserService: Fetched user data:', data);
console.log('Component: Rendering with props:', props);
```

### 2. Add Debug Boundaries
```typescript
// Add debug info to components
const DebugInfo = ({ data, label }: { data: any; label: string }) => {
  if (!__DEV__) return null;
  
  return (
    <View style={{ backgroundColor: 'yellow', padding: 4 }}>
      <Text style={{ fontSize: 10 }}>{label}: {JSON.stringify(data)}</Text>
    </View>
  );
};

// Use in components
<DebugInfo data={user} label="User Data" />
```

### 3. Create Debug Hooks
```typescript
// hooks/useDebug.ts
export function useDebug(value: any, label: string) {
  useEffect(() => {
    console.log(`[${label}] Value changed:`, value);
  }, [value, label]);
  
  return value;
}

// Usage
const debuggedUser = useDebug(user, 'Current User');
```

### 4. Network Request Debugging
```typescript
// Add request/response logging
const originalFetch = window.fetch;
window.fetch = (...args) => {
  console.log('Fetch request:', args);
  return originalFetch(...args).then(response => {
    console.log('Fetch response:', response);
    return response;
  });
};
```

Remember: Good debugging is about being systematic and methodical. Start with the most likely causes and work your way through the system! 🕵️‍♂️
