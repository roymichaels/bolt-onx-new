# UNDERGROUND Technical Guide

## Architecture Overview

UNDERGROUND is built on a modern, decentralized architecture designed for real-time social interactions. This guide provides technical details on the implementation, data flow, and key components.

## Tech Stack

- **Frontend**: React Native with Expo
- **Navigation**: Expo Router
- **Database**: Gun.js (decentralized, real-time)
- **State Management**: Custom hooks + context
- **UI Components**: Custom component library
- **Icons**: Lucide React Native
- **Fonts**: Google Fonts via Expo
- **Storage**: AsyncStorage for local persistence
- **Media**: Pinata IPFS for decentralized media storage

## Core Services

### AuthService

The authentication service manages user sessions, login/signup, and role-based access control.

```typescript
// Key methods
AuthService.login(username, password)
AuthService.signup(username, password, fullName)
AuthService.logout()
AuthService.getCurrentUser()
AuthService.isAuthenticated()
AuthService.updateUserRole(role)
```

### Gun.js Database

Gun.js provides decentralized, real-time data storage with offline support.

```typescript
// Data structure
gun.get('onx_users').get(username).put(userData)
gun.get('onx_posts').get(postId).put(postData)
gun.get('onx_chats').get(chatId).get(messageId).put(messageData)
```

### SEA Encryption

Security, Encryption, and Authorization (SEA) module for end-to-end encryption.

```typescript
// Encryption examples
seaService.encryptSensitiveData(data, username)
seaService.decryptSensitiveData(encryptedData, username)
```

## Data Flow

1. **User Interaction**: Component captures user input
2. **Hook Processing**: Custom hook processes the action
3. **Service Call**: Service performs data operations
4. **Gun.js Storage**: Data is stored in Gun.js
5. **Real-time Updates**: Changes propagate to all connected clients
6. **UI Update**: Components re-render with new data

## Key Hooks

### useAuth

Manages authentication state and operations.

```typescript
const { 
  currentUser, 
  isLoading, 
  isAuthenticated, 
  login, 
  signup, 
  logout 
} = useAuth();
```

### useGlobalState

Provides access to global application state.

```typescript
const { 
  currentUser, 
  onlineUsers, 
  allUsers, 
  totalUnreadCount, 
  chats, 
  searchUsers 
} = useGlobalState();
```

### usePosts

Handles social post operations.

```typescript
const { 
  posts, 
  loading, 
  createPost, 
  likePost, 
  bookmarkPost, 
  deletePost 
} = usePosts();
```

### useMessages

Manages messaging functionality.

```typescript
const { 
  messages, 
  loading, 
  sendMessage, 
  chatId 
} = useMessages(chatUsername);
```

### useBusiness

Handles business/vendor operations.

```typescript
const { 
  business, 
  posts, 
  reviews, 
  isFollowing, 
  loading, 
  followBusiness, 
  createPost 
} = useBusiness(businessId);
```

## Component Architecture

UNDERGROUND follows the Atomic Design pattern:

1. **Atoms**: Basic UI elements (Button, Input, Avatar)
2. **Molecules**: Simple combinations (UserInfo, MessageBubble)
3. **Organisms**: Complex components (PostCard, ChatList)
4. **Templates**: Page layouts (AuthTemplate, MainTemplate)
5. **Pages**: Full screens (app/(tabs)/index.tsx)

## Navigation Structure

- **Auth Flow**: Login and signup screens
- **Main Tabs**: Home, Discovery, Messages, Dashboard
- **Profile**: User profiles and settings
- **Business**: Vendor profiles and management

## Real-time Implementation

Gun.js provides real-time synchronization across all connected clients:

```typescript
// Real-time listener example
gun.get('onx_posts').map().on((postData, postId) => {
  // Update UI with new post data
});
```

## Security Implementation

1. **Authentication**: Username/password with secure storage
2. **Encryption**: SEA module for end-to-end encryption
3. **Access Control**: Role-based permissions
4. **Data Validation**: Input validation before storage

## Error Handling

Comprehensive error handling strategy:

```typescript
try {
  // Operation that might fail
} catch (error) {
  console.error('Service: Error description:', error);
  // Handle error appropriately
} finally {
  // Cleanup operations
}
```

## Performance Optimizations

1. **Debouncing**: Limit frequent operations
2. **Pagination**: Load data in chunks
3. **Memoization**: Cache expensive calculations
4. **Image Compression**: Reduce media size before upload

## Testing Strategy

1. **Component Testing**: Test UI components in isolation
2. **Hook Testing**: Verify hook behavior
3. **Service Testing**: Validate service operations
4. **Integration Testing**: Test component interactions

## Deployment Considerations

1. **Web Deployment**: Standard web hosting
2. **Mobile Deployment**: Expo EAS Build for iOS/Android
3. **Performance Monitoring**: Track key metrics
4. **Error Tracking**: Capture and report errors

## Common Patterns

### Real-time Data Subscription

```typescript
useEffect(() => {
  const unsubscribe = gun.get('onx_entity').get(id).on((data) => {
    // Update state with new data
  });
  
  return () => unsubscribe();
}, [id]);
```

### Optimistic Updates

```typescript
// Update UI immediately
setData(newData);

// Then persist to database
try {
  await service.updateData(id, newData);
} catch (error) {
  // Revert UI on failure
  setData(originalData);
  showError(error);
}
```

### Form Handling

```typescript
const [values, setValues] = useState(initialValues);
const [errors, setErrors] = useState({});

const handleChange = (field, value) => {
  setValues(prev => ({ ...prev, [field]: value }));
  // Clear field error when user starts typing
  if (errors[field]) {
    setErrors(prev => ({ ...prev, [field]: undefined }));
  }
};

const handleSubmit = async () => {
  if (!validateForm()) return;
  
  try {
    await submitData(values);
    // Success handling
  } catch (error) {
    // Error handling
  }
};
```

## Troubleshooting

### Common Issues

1. **Gun.js Connection**: Check peer availability and network status
2. **Authentication Errors**: Verify credentials and token storage
3. **Real-time Updates**: Ensure proper subscription setup and cleanup
4. **Image Upload Failures**: Check file size and format

### Debugging Tools

1. **Console Logging**: Structured logs with context
2. **React DevTools**: Inspect component hierarchy
3. **Gun.js Debug Mode**: Enable detailed Gun.js logs
4. **Performance Monitoring**: Track operation timing

## Best Practices

1. **Code Organization**: Follow established patterns
2. **Error Handling**: Graceful degradation
3. **Performance**: Optimize for mobile devices
4. **Security**: Validate all inputs
5. **Documentation**: Document complex logic

## Conclusion

UNDERGROUND's architecture provides a solid foundation for building a feature-rich, real-time social platform. By understanding these technical details, you can effectively maintain and extend the application.
