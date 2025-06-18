# UNDERGROUND Troubleshooting Guide

## Common Issues and Solutions

### Authentication Issues

#### Problem: Unable to Login

**Symptoms:**
- Login button doesn't respond
- Error message about invalid credentials
- Stuck on loading screen

**Solutions:**
1. **Check credentials**: Verify username and password
2. **Clear storage**: 
   ```javascript
   await StorageService.clear();
   ```
3. **Check Gun.js connection**:
   ```javascript
   console.log('Gun peers:', gun._.opt.peers);
   ```
4. **Reinitialize auth service**:
   ```javascript
   await AuthService.initialize();
   ```

#### Problem: Session Not Persisting

**Symptoms:**
- Logged out after page refresh
- Need to login repeatedly

**Solutions:**
1. **Check storage permissions**: Ensure browser storage is enabled
2. **Verify initialization**:
   ```javascript
   console.log('Auth initialized:', AuthService.isInitialized);
   ```
3. **Check storage data**:
   ```javascript
   const user = await StorageService.get(STORAGE_KEYS.CURRENT_USER);
   console.log('Stored user:', user);
   ```

### Gun.js Issues

#### Problem: Data Not Syncing

**Symptoms:**
- Changes not appearing on other devices
- Missing data that should be present

**Solutions:**
1. **Check peer connections**:
   ```javascript
   console.log('Gun peers:', gun._.opt.peers);
   gun.on('hi', peer => console.log('Connected to peer:', peer));
   ```
2. **Verify data is being written**:
   ```javascript
   gun.get('onx_users').get('testuser').once(data => {
     console.log('User data:', data);
   });
   ```
3. **Use explicit paths**: Avoid deep nesting and use explicit paths
   ```javascript
   // Instead of:
   gun.get('onx_users').get(username).get('profile').get('settings').put(data);
   
   // Use:
   gun.get('onx_users').get(username).put({
     profile_settings: data
   });
   ```

#### Problem: Duplicate Data

**Symptoms:**
- Multiple copies of the same data
- Inconsistent data across devices

**Solutions:**
1. **Use unique IDs**: Ensure all data has unique identifiers
   ```javascript
   const uniqueId = generateId();
   ```
2. **Check for existing data before writing**:
   ```javascript
   gun.get('onx_posts').get(postId).once(existingData => {
     if (!existingData) {
       gun.get('onx_posts').get(postId).put(newData);
     }
   });
   ```
3. **Use Gun.js conflict resolution**:
   ```javascript
   // Let Gun.js handle conflicts with timestamps
   const data = {
     ...newData,
     _timestamp: Date.now()
   };
   ```

### UI Issues

#### Problem: Components Not Rendering

**Symptoms:**
- Blank screens
- Missing UI elements
- React errors in console

**Solutions:**
1. **Check for null data**:
   ```javascript
   // Instead of:
   return <Text>{user.name}</Text>;
   
   // Use:
   return user ? <Text>{user.name}</Text> : null;
   ```
2. **Add error boundaries**:
   ```javascript
   try {
     return <Component data={data} />;
   } catch (error) {
     console.error('Render error:', error);
     return <ErrorFallback error={error} />;
   }
   ```
3. **Verify component props**:
   ```javascript
   console.log('Component props:', props);
   ```

#### Problem: Styling Issues

**Symptoms:**
- Misaligned elements
- Incorrect colors or sizes
- Layout breaking on different screen sizes

**Solutions:**
1. **Check style objects**:
   ```javascript
   console.log('Applied styles:', styles);
   ```
2. **Use platform-specific styles**:
   ```javascript
   const styles = StyleSheet.create({
     container: {
       ...Platform.select({
         web: { maxWidth: 600 },
         ios: { paddingTop: 50 },
         android: { paddingTop: 30 },
       }),
     },
   });
   ```
3. **Verify design tokens**:
   ```javascript
   console.log('Colors:', COLORS);
   console.log('Spacing:', SPACING);
   ```

### Performance Issues

#### Problem: Slow Loading

**Symptoms:**
- App takes a long time to load
- Laggy interactions
- High memory usage

**Solutions:**
1. **Measure performance**:
   ```javascript
   const start = performance.now();
   // Operation
   const end = performance.now();
   console.log(`Operation took ${end - start}ms`);
   ```
2. **Implement lazy loading**:
   ```javascript
   const HeavyComponent = lazy(() => import('./HeavyComponent'));
   
   return (
     <Suspense fallback={<Loading />}>
       <HeavyComponent />
     </Suspense>
   );
   ```
3. **Optimize re-renders**:
   ```javascript
   const MemoizedComponent = React.memo(Component);
   
   const callback = useCallback(() => {
     // Function body
   }, [dependency1, dependency2]);
   ```

#### Problem: Memory Leaks

**Symptoms:**
- App slows down over time
- Crashes after extended use
- Increasing memory usage

**Solutions:**
1. **Clean up subscriptions**:
   ```javascript
   useEffect(() => {
     const subscription = someService.subscribe();
     return () => subscription.unsubscribe();
   }, []);
   ```
2. **Use refs for mounted state**:
   ```javascript
   const isMounted = useRef(true);
   
   useEffect(() => {
     return () => {
       isMounted.current = false;
     };
   }, []);
   
   const fetchData = async () => {
     const data = await someService.getData();
     if (isMounted.current) {
       setState(data);
     }
   };
   ```
3. **Clear timers and intervals**:
   ```javascript
   useEffect(() => {
     const timer = setInterval(() => {
       // Do something
     }, 1000);
     
     return () => clearInterval(timer);
   }, []);
   ```

### Hook Issues

#### Problem: Infinite Re-renders

**Symptoms:**
- Component re-renders continuously
- Console fills with logs
- App becomes unresponsive

**Solutions:**
1. **Check effect dependencies**:
   ```javascript
   // Instead of:
   useEffect(() => {
     setData(computeData());
   });
   
   // Use:
   useEffect(() => {
     setData(computeData());
   }, [dependency1, dependency2]);
   ```
2. **Use functional updates**:
   ```javascript
   // Instead of:
   setCount(count + 1);
   
   // Use:
   setCount(prevCount => prevCount + 1);
   ```
3. **Memoize expensive calculations**:
   ```javascript
   const expensiveValue = useMemo(() => {
     return computeExpensiveValue(a, b);
   }, [a, b]);
   ```

#### Problem: Stale Closures

**Symptoms:**
- Functions using old state values
- Updates not reflecting latest state

**Solutions:**
1. **Use refs for latest values**:
   ```javascript
   const latestValue = useRef(value);
   
   useEffect(() => {
     latestValue.current = value;
   }, [value]);
   
   const handleEvent = useCallback(() => {
     console.log('Latest value:', latestValue.current);
   }, []);
   ```
2. **Include dependencies in useCallback/useMemo**:
   ```javascript
   const handleSubmit = useCallback(() => {
     submitForm(formData);
   }, [formData, submitForm]);
   ```
3. **Use effect cleanup properly**:
   ```javascript
   useEffect(() => {
     const handler = () => {
       console.log('Current value:', value);
     };
     
     window.addEventListener('event', handler);
     return () => window.removeEventListener('event', handler);
   }, [value]);
   ```

## Debugging Techniques

### Console Debugging

```javascript
// Structured logging
console.log('[AuthService] Login attempt:', { username, timestamp: new Date() });

// Group related logs
console.group('Form Submission');
console.log('Form data:', formData);
console.log('Validation result:', isValid);
console.groupEnd();

// Timing operations
console.time('fetchData');
await fetchData();
console.timeEnd('fetchData');

// Conditional debugging
if (__DEV__) {
  console.log('Debug info:', debugData);
}
```

### React DevTools

1. Install React DevTools browser extension
2. Inspect component hierarchy
3. Monitor component props and state
4. Check component re-renders
5. Profile performance

### Network Debugging

```javascript
// Monitor Gun.js network activity
gun.on('hi', peer => console.log('Connected to peer:', peer));
gun.on('bye', peer => console.log('Disconnected from peer:', peer));

// Check data sync
gun.get('onx_users').get(username).on((data, key) => {
  console.log('User data updated:', key, data);
});

// Monitor API calls
const originalFetch = window.fetch;
window.fetch = (...args) => {
  console.log('Fetch request:', args);
  return originalFetch(...args).then(response => {
    console.log('Fetch response:', response);
    return response;
  });
};
```

## Advanced Troubleshooting

### Gun.js Data Exploration

```javascript
// List all users
gun.get('onx_users').map().once((userData, username) => {
  console.log('User:', username, userData);
});

// List all posts
gun.get('onx_posts').map().once((postData, postId) => {
  console.log('Post:', postId, postData);
});

// List all chats for a user
const username = 'user123';
gun.get('onx_chats').map().once((chatData, chatId) => {
  if (chatId.includes(username)) {
    console.log('Chat:', chatId, chatData);
  }
});
```

### State Management Debugging

```javascript
// Debug global state
console.log('Global state:', {
  currentUser: globalState.getCurrentUser(),
  onlineUsers: globalState.getOnlineUsers(),
  allUsers: globalState.getAllUsers(),
});

// Monitor state changes
const unsubscribe = globalState.subscribe(() => {
  console.log('Global state updated:', {
    currentUser: globalState.getCurrentUser(),
    onlineUsers: globalState.getOnlineUsers(),
  });
});

// Clean up subscription
unsubscribe();
```

### Performance Profiling

```javascript
// Profile component rendering
const Profiler = ({ id, children }) => {
  const onRender = (id, phase, actualDuration) => {
    console.log(`Component ${id} took ${actualDuration}ms to ${phase}`);
  };
  
  return (
    <React.Profiler id={id} onRender={onRender}>
      {children}
    </React.Profiler>
  );
};

// Usage
<Profiler id="PostList">
  <PostList posts={posts} />
</Profiler>
```

## Common Error Messages

### "Unable to resolve module"

**Problem**: Missing dependency or incorrect import path

**Solution**:
1. Check if the module is installed:
   ```bash
   npm list module-name
   ```
2. Install the missing dependency:
   ```bash
   npm install module-name
   ```
3. Check import path for typos:
   ```javascript
   // Instead of:
   import { Component } from './componets/Component';
   
   // Use:
   import { Component } from './components/Component';
   ```

### "Cannot read property 'X' of undefined/null"

**Problem**: Trying to access properties on undefined or null objects

**Solution**:
1. Use optional chaining:
   ```javascript
   // Instead of:
   const name = user.profile.name;
   
   // Use:
   const name = user?.profile?.name;
   ```
2. Add null checks:
   ```javascript
   if (user && user.profile) {
     const name = user.profile.name;
   }
   ```
3. Provide default values:
   ```javascript
   const name = (user && user.profile && user.profile.name) || 'Unknown';
   ```

### "Maximum update depth exceeded"

**Problem**: Infinite loop in React rendering

**Solution**:
1. Check useEffect dependencies:
   ```javascript
   // Instead of:
   useEffect(() => {
     setCount(count + 1);
   }, [count]); // This creates an infinite loop
   
   // Use:
   useEffect(() => {
     setCount(prevCount => prevCount + 1);
   }, []); // Run once on mount
   ```
2. Move state updates outside render:
   ```javascript
   // Instead of:
   function Component() {
     const [count, setCount] = useState(0);
     setCount(count + 1); // Causes infinite loop
     return <div>{count}</div>;
   }
   
   // Use:
   function Component() {
     const [count, setCount] = useState(0);
     
     useEffect(() => {
       setCount(count + 1);
     }, []);
     
     return <div>{count}</div>;
   }
   ```

### "Invalid hook call"

**Problem**: Hooks called conditionally or outside component

**Solution**:
1. Only call hooks at the top level:
   ```javascript
   // Instead of:
   function Component() {
     if (condition) {
       useEffect(() => {}, []); // Error
     }
     return <div />;
   }
   
   // Use:
   function Component() {
     useEffect(() => {
       if (condition) {
         // Effect logic
       }
     }, [condition]);
     return <div />;
   }
   ```
2. Only call hooks in React functions:
   ```javascript
   // Instead of:
   function regularFunction() {
     const [state, setState] = useState(0); // Error
   }
   
   // Use:
   function Component() {
     const [state, setState] = useState(0); // Correct
     return <div />;
   }
   ```

## Platform-Specific Issues

### Web

#### Problem: Storage Limitations

**Symptoms:**
- Data not persisting between sessions
- Storage quota exceeded errors

**Solutions:**
1. **Use smaller data chunks**:
   ```javascript
   // Instead of storing one large object
   await StorageService.set('largeData', hugeObject);
   
   // Split into smaller pieces
   await StorageService.set('data_part1', part1);
   await StorageService.set('data_part2', part2);
   ```
2. **Clean up old data**:
   ```javascript
   // Remove unused data
   const keys = await StorageService.getAllKeys();
   for (const key of keys) {
     if (key.startsWith('temp_')) {
       await StorageService.remove(key);
     }
   }
   ```
3. **Use IndexedDB for larger storage** (via a library)

#### Problem: Cross-Origin Issues

**Symptoms:**
- API requests failing
- Gun.js peer connection issues
- Console errors about CORS

**Solutions:**
1. **Use proper CORS headers on servers**
2. **Use proxy for development**:
   ```javascript
   // In development config
   const devProxy = {
     '/api': {
       target: 'https://api.example.com',
       changeOrigin: true,
       pathRewrite: { '^/api': '' },
     },
   };
   ```
3. **Use same-origin Gun.js peers when possible**

### Mobile

#### Problem: Performance on Low-end Devices

**Symptoms:**
- Slow rendering
- Laggy animations
- High battery usage

**Solutions:**
1. **Reduce render complexity**:
   ```javascript
   // Use simpler components for low-end devices
   const Component = Platform.OS === 'web' ? ComplexComponent : SimpleComponent;
   ```
2. **Implement virtualized lists**:
   ```javascript
   <FlatList
     data={largeDataset}
     renderItem={renderItem}
     windowSize={5} // Render fewer items at once
     maxToRenderPerBatch={10}
     updateCellsBatchingPeriod={50}
   />
   ```
3. **Optimize images**:
   ```javascript
   // Use appropriate image sizes
   const imageSize = Platform.OS === 'web' ? 'large' : 'small';
   const imageUrl = `https://example.com/image_${imageSize}.jpg`;
   ```

#### Problem: Permissions Issues

**Symptoms:**
- Camera or photo library access failing
- Location services not working
- Storage permission denied

**Solutions:**
1. **Check and request permissions properly**:
   ```javascript
   const [permission, requestPermission] = Camera.useCameraPermissions();
   
   if (!permission?.granted) {
     // Request permission
     await requestPermission();
   }
   ```
2. **Provide clear explanations for permission requests**
3. **Handle permission denial gracefully**:
   ```javascript
   if (!permission?.granted) {
     return (
       <View>
         <Text>We need camera permission to take photos</Text>
         <Button title="Grant Permission" onPress={requestPermission} />
       </View>
     );
   }
   ```

## Emergency Recovery

### Data Corruption

If you suspect data corruption in Gun.js:

1. **Backup current data**:
   ```javascript
   const backup = {};
   gun.get('onx_users').map().once((data, key) => {
     backup[`users_${key}`] = data;
   });
   localStorage.setItem('gun_backup', JSON.stringify(backup));
   ```

2. **Clear Gun.js storage**:
   ```javascript
   localStorage.clear(); // Warning: This clears all localStorage
   ```

3. **Restore from backup**:
   ```javascript
   const backup = JSON.parse(localStorage.getItem('gun_backup'));
   Object.entries(backup).forEach(([key, value]) => {
     if (key.startsWith('users_')) {
       const username = key.replace('users_', '');
       gun.get('onx_users').get(username).put(value);
     }
   });
   ```

### Authentication Reset

If a user is completely locked out:

1. **Clear auth storage**:
   ```javascript
   await StorageService.remove(STORAGE_KEYS.AUTH_TOKEN);
   await StorageService.remove(STORAGE_KEYS.CURRENT_USER);
   ```

2. **Reset Gun.js user data** (admin only):
   ```javascript
   // Reset user password (admin operation)
   gun.get('onx_users').get(username).get('password').put('newpassword');
   
   // Reset user role (superadmin operation)
   gun.get('onx_admin_roles').get(username).put({
     role: 'user',
     status: 'active',
     grantedAt: new Date().toISOString(),
     grantedBy: 'system_recovery',
   });
   ```

### Emergency Contacts

For critical issues that cannot be resolved using this guide, contact:

1. **Technical Lead**: tech@underground.example.com
2. **Security Team**: security@underground.example.com
3. **Emergency Support**: support@underground.example.com

## Preventative Measures

### Regular Backups

Implement regular data backups:

```javascript
// Scheduled backup function
const backupData = async () => {
  const backup = {
    timestamp: new Date().toISOString(),
    users: {},
    posts: {},
    // Other data collections
  };
  
  // Collect user data
  await new Promise(resolve => {
    gun.get('onx_users').map().once((userData, username) => {
      if (userData) {
        backup.users[username] = userData;
      }
    });
    
    setTimeout(resolve, 5000); // Give time for data collection
  });
  
  // Store backup
  localStorage.setItem(`backup_${Date.now()}`, JSON.stringify(backup));
  
  console.log('Backup completed:', backup.timestamp);
};

// Run backup daily
setInterval(backupData, 24 * 60 * 60 * 1000);
```

### Monitoring

Implement monitoring for critical operations:

```javascript
// Monitor authentication attempts
const originalLogin = AuthService.login;
AuthService.login = async (username, password) => {
  console.log(`Login attempt: ${username} at ${new Date().toISOString()}`);
  try {
    const result = await originalLogin(username, password);
    console.log(`Login result for ${username}: ${result.success ? 'success' : 'failure'}`);
    return result;
  } catch (error) {
    console.error(`Login error for ${username}:`, error);
    throw error;
  }
};

// Monitor Gun.js connectivity
gun.on('hi', peer => {
  console.log(`Connected to peer: ${peer} at ${new Date().toISOString()}`);
});

gun.on('bye', peer => {
  console.log(`Disconnected from peer: ${peer} at ${new Date().toISOString()}`);
});
```

### Health Checks

Implement regular health checks:

```javascript
// Basic health check function
const checkSystemHealth = async () => {
  const health = {
    timestamp: new Date().toISOString(),
    auth: false,
    database: false,
    storage: false,
  };
  
  // Check auth service
  try {
    await AuthService.initialize();
    health.auth = true;
  } catch (error) {
    console.error('Health check: Auth service error:', error);
  }
  
  // Check Gun.js
  try {
    let gunResponded = false;
    gun.get('health_check').put({ timestamp: Date.now() });
    gun.get('health_check').once(() => {
      gunResponded = true;
    });
    
    // Wait for response
    await new Promise(resolve => setTimeout(resolve, 1000));
    health.database = gunResponded;
  } catch (error) {
    console.error('Health check: Gun.js error:', error);
  }
  
  // Check storage
  try {
    await StorageService.set('health_check', { timestamp: Date.now() });
    const data = await StorageService.get('health_check');
    health.storage = !!data;
  } catch (error) {
    console.error('Health check: Storage error:', error);
  }
  
  console.log('System health:', health);
  return health;
};

// Run health check periodically
setInterval(checkSystemHealth, 15 * 60 * 1000); // Every 15 minutes
```

By following this troubleshooting guide, you should be able to diagnose and resolve most issues that arise in the UNDERGROUND application.
