# UNDERGROUND Quick Start Guide 🚀

## Get Coding in 2 Minutes

```bash
# 1. Start the app
npm run dev

# 2. Open browser to localhost:8081
# 3. Start building amazing features!
```

## 🎯 Want to Add a Feature? Here's How:

### Example: Adding a "Stories" Feature

#### 1. Define the Type (30 seconds)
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

#### 2. Create the Service (2 minutes)
```typescript
// services/stories/StoriesService.ts
export class StoriesService {
  static async createStory(content: string): Promise<Story> {
    const story = {
      id: generateId(),
      userId: currentUser.username,
      content,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      viewsCount: 0,
    };
    
    gun.get('onx_stories').get(story.id).put(story);
    return story;
  }
  
  static async getStories(): Promise<Story[]> {
    // Implementation
  }
}
```

#### 3. Build the Hook (1 minute)
```typescript
// hooks/useStories.ts
export function useStories() {
  const [stories, setStories] = useState<Story[]>([]);
  
  const createStory = async (content: string) => {
    const story = await StoriesService.createStory(content);
    setStories(prev => [story, ...prev]);
  };
  
  return { stories, createStory };
}
```

#### 4. Create Components (3 minutes)
```typescript
// components/organisms/StoriesList/StoriesList.tsx
export function StoriesList() {
  const { stories, createStory } = useStories();
  
  return (
    <FlatList
      data={stories}
      renderItem={({ item }) => <StoryCard story={item} />}
      horizontal
    />
  );
}
```

#### 5. Add to App (30 seconds)
```typescript
// app/(tabs)/index.tsx - Just add one line!
<StoriesList />
```

**Total time: ~7 minutes to add a complete feature!** ⚡

## 🧩 Architecture at a Glance

```
Your Idea → Types → Service → Hook → Component → Page
    ↓         ↓        ↓       ↓         ↓        ↓
  30sec    2min     1min    3min     30sec   DONE!
```

## 🎨 Design System Usage

```typescript
// Use design tokens everywhere
import { COLORS, SPACING, FONT_SIZES } from '@/styles/tokens';

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.primary[500],
  }
});
```

## 🔥 Hot Tips for Vibe Coding

### 1. Component Composition
```typescript
// Build complex UIs from simple parts
<UserCard 
  user={userData}
  onPress={openProfile}
  showActions={true}
/>
```

### 2. Real-time Everything
```typescript
// Real-time updates are automatic with Gun.js
gun.get('onx_posts').map().on((post, id) => {
  // Updates happen instantly across all devices!
});
```

### 3. Global State Made Easy
```typescript
// Access global state anywhere
const { currentUser, onlineUsers } = useGlobalState();
```

### 4. Type Safety Everywhere
```typescript
// TypeScript catches errors before you even run the code
interface UserProps {
  user: User; // Fully typed!
  onPress: () => void;
}
```

## 🛠️ Development Workflow

### Adding a New Page
```typescript
// app/(tabs)/new-feature.tsx
export default function NewFeatureScreen() {
  return (
    <MainTemplate>
      <YourAwesomeComponent />
    </MainTemplate>
  );
}
```

### Modifying Existing Features
1. Find the component in `/components`
2. Update the hook in `/hooks`
3. Modify the service in `/services`
4. Everything updates automatically!

### Testing Your Code
```typescript
// Every component is testable
import { render } from '@testing-library/react-native';
import { YourComponent } from './YourComponent';

test('renders correctly', () => {
  const { getByText } = render(<YourComponent />);
  expect(getByText('Hello')).toBeTruthy();
});
```

## 🎉 Why This Architecture Rocks

- **⚡ Fast Development**: Build features in minutes, not hours
- **🔄 Real-time by Default**: Everything syncs instantly
- **🧩 Modular**: Change any part without breaking others
- **🎨 Beautiful**: Design system ensures consistency
- **🔒 Secure**: Gun.js SEA encryption built-in
- **📱 Cross-platform**: Works on web, iOS, and Android
- **🧪 Testable**: Every part can be tested in isolation

## 🚀 Ready to Build Something Amazing?

Your UNDERGROUND app is ready for rapid development. Every pattern is established, every tool is configured, and every component is waiting to be composed into something incredible.

**Happy coding!** ✨
