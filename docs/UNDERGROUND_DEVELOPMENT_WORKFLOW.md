# UNDERGROUND Development Workflow

This guide outlines the recommended development workflow for the UNDERGROUND platform, covering environment setup, development practices, and deployment procedures.

## Development Environment Setup

### Prerequisites

- Node.js 16+ and npm 8+
- Expo CLI (`npm install -g expo-cli`)
- Git for version control
- A code editor (VS Code recommended)
- Expo Go app on mobile devices for testing

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd underground-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Web: Open http://localhost:8081 in your browser
   - Mobile: Scan the QR code with Expo Go app

## Development Workflow

### Feature Development Process

1. **Create a feature branch**
   ```bash
   git checkout -b feature/feature-name
   ```

2. **Implement the feature**
   - Follow the component architecture (Atoms → Molecules → Organisms → Templates → Pages)
   - Use existing services and hooks where possible
   - Create new services/hooks as needed following established patterns

3. **Test the feature**
   - Test on web and mobile platforms
   - Verify real-time functionality with multiple clients
   - Check for edge cases and error states

4. **Submit for review**
   - Create a pull request with detailed description
   - Address review feedback
   - Merge when approved

### Code Organization

#### Adding a New Feature

Let's walk through adding a "Stories" feature as an example:

1. **Define types**
   ```typescript
   // types/story.ts
   export interface Story {
     id: string;
     userId: string;
     content: string;
     mediaUrl?: string;
     expiresAt: string;
     viewsCount: number;
   }
   ```

2. **Create service**
   ```typescript
   // services/stories/StoriesService.ts
   export class StoriesService {
     static async createStory(content: string): Promise<Story> {
       // Implementation
     }
     
     static async getStories(): Promise<Story[]> {
       // Implementation
     }
   }
   ```

3. **Build hook**
   ```typescript
   // hooks/useStories.ts
   export function useStories() {
     const [stories, setStories] = useState<Story[]>([]);
     
     const createStory = async (content: string) => {
       // Implementation
     };
     
     return { stories, createStory };
   }
   ```

4. **Create components**
   ```typescript
   // components/organisms/StoriesList/StoriesList.tsx
   export function StoriesList() {
     const { stories, createStory } = useStories();
     
     return (
       // Component implementation
     );
   }
   ```

5. **Add to app**
   ```typescript
   // app/(tabs)/index.tsx - Add to home screen
   <StoriesList />
   ```

### Modifying Existing Features

1. **Locate relevant files**
   - Components in `/components`
   - Business logic in `/hooks` and `/services`
   - Types in `/types`
   - Screens in `/app`

2. **Make changes following established patterns**
   - Maintain consistent naming conventions
   - Follow existing code style
   - Update types as needed

3. **Test changes thoroughly**
   - Verify on all platforms
   - Check for regressions

### Global State Best Practices

UNDERGROUND uses a centralized `globalState` service to share data such as the
current user, online users and chat info across the app. Whenever possible avoid
creating ad-hoc context providers or local state containers and subscribe to the
existing global state instead.

```typescript
// Old approach – custom React context
const [user, setUser] = useState<AuthUser | null>(null);
```

```typescript
// Recommended – leverage the provided hook
const { currentUser, setCurrentUser } = useGlobalState();
```

```typescript
// Access multiple global values in any component
const { currentUser, onlineUsers, totalUnreadCount } = useGlobalState();
```

Updates to the global state should go through the service so that all listeners
are notified. To react to changes from anywhere in the app you can subscribe
directly:

```typescript
useEffect(() => {
  const unsubscribe = globalState.subscribe(() => {
    // handle updates here
  });
  return unsubscribe;
}, []);
```

The app's event system also surfaces key actions. Besides events like
`postCreated` and `userLoggedIn`, you can now listen for `userLoggedOut`,
`commentCreated`, and `kycStatusUpdated` for more granular reactions to state
changes.

## Testing

### Manual Testing

1. **Functional Testing**
   - Verify all features work as expected
   - Test user flows from start to finish
   - Check edge cases and error states

2. **Cross-Platform Testing**
   - Test on web browser
   - Test on iOS devices/simulator
   - Test on Android devices/emulator

3. **Responsive Testing**
   - Test on various screen sizes
   - Verify layout adapts appropriately

### Automated Testing

1. **Component Testing**
   ```typescript
   // components/atoms/Button/Button.test.tsx
   import { render, fireEvent } from '@testing-library/react-native';
   import { Button } from './Button';

   test('calls onPress when pressed', () => {
     const onPress = jest.fn();
     const { getByText } = render(
       <Button title="Test Button" onPress={onPress} />
     );
     
     fireEvent.press(getByText('Test Button'));
     expect(onPress).toHaveBeenCalledTimes(1);
   });
   ```

2. **Hook Testing**
   ```typescript
   // hooks/useAuth.test.ts
   import { renderHook, act } from '@testing-library/react-hooks';
   import { useAuth } from './useAuth';

   test('should login successfully', async () => {
     const { result } = renderHook(() => useAuth());
     
     await act(async () => {
       await result.current.login('testuser', 'password123');
     });
     
     expect(result.current.isAuthenticated).toBe(true);
   });
   ```

3. **Service Testing**
   ```typescript
   // services/auth/AuthService.test.ts
   import { AuthService } from './AuthService';

   test('should validate credentials', async () => {
     const result = await AuthService.login('user', 'pass');
     expect(result.success).toBe(true);
   });
   ```

## Debugging

### Common Issues and Solutions

1. **Gun.js Connection Issues**
   - Check network connectivity
   - Verify Gun.js peers are accessible
   - Check browser console for connection errors

2. **Authentication Problems**
   - Clear local storage and try again
   - Verify credentials are correct
   - Check token expiration

3. **Real-time Updates Not Working**
   - Ensure proper subscription setup
   - Verify data structure matches expected format
   - Check for listener cleanup in useEffect

4. **Image Upload Failures**
   - Verify file size and format
   - Check Pinata API credentials
   - Ensure proper error handling

### Debugging Tools

1. **Browser DevTools**
   - Console for logging
   - Network tab for API requests
   - React DevTools for component inspection

2. **Expo DevTools**
   - Device logs
   - Performance metrics
   - Network requests

3. **Custom Debug Utilities**
   ```typescript
   // In development mode
   debugUtils.listAllUsers();
   debugUtils.getCurrentAuth();
   debugUtils.getGlobalState();
   ```

## Deployment

### Web Deployment

1. **Build the web version**
   ```bash
   npm run build:web
   ```

2. **Deploy to hosting service**
   - Upload the `web-build` directory to your hosting provider
   - Configure any necessary environment variables

### Mobile Deployment

1. **Configure app.json**
   - Update app name, version, and bundle identifier
   - Configure permissions and capabilities

2. **Build with EAS Build**
   ```bash
   eas build --platform ios
   eas build --platform android
   ```

3. **Submit to App Stores**
   ```bash
   eas submit --platform ios
   eas submit --platform android
   ```

## Performance Optimization

### Web Performance

1. **Optimize bundle size**
   - Import only needed components
   - Use dynamic imports for large features

2. **Image optimization**
   - Use appropriate image sizes
   - Implement lazy loading
   - Consider using WebP format

### Mobile Performance

1. **Minimize re-renders**
   - Use React.memo for expensive components
   - Implement shouldComponentUpdate carefully

2. **Optimize lists**
   - Use FlatList with proper key extraction
   - Implement pagination for large datasets
   - Use getItemLayout for fixed-size items

3. **Reduce JavaScript bridge traffic**
   - Batch updates when possible
   - Use native components where appropriate

## Security Best Practices

1. **Data Validation**
   - Validate all user inputs
   - Sanitize content before storage
   - Implement proper error handling

2. **Authentication**
   - Use secure password storage
   - Implement proper session management
   - Consider adding two-factor authentication

3. **Data Encryption**
   - Use SEA for sensitive data
   - Encrypt user-to-user communications
   - Protect API keys and secrets

## Conclusion

Following this development workflow will help maintain code quality, ensure consistent implementation, and provide a smooth development experience for the UNDERGROUND platform. Adapt these guidelines as needed for specific project requirements.
