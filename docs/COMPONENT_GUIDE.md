# Generic App Component Guide

## Component Architecture Overview

Generic App uses **Atomic Design** principles to create a scalable, maintainable component system.

## 🧩 Component Hierarchy

```
Atoms → Molecules → Organisms → Templates → Pages
```

### Atoms (Basic Building Blocks)

#### Text Component
```typescript
// components/atoms/Text/Text.tsx
import React from 'react';
import { Text as RNText, TextStyle } from 'react-native';
import { COLORS, FONT_SIZES } from '@/styles/tokens';

interface TextProps {
  children: React.ReactNode;
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
  weight?: 'regular' | 'medium' | 'bold';
  color?: string;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  style?: TextStyle;
}

export function Text({
  children,
  variant = 'body',
  weight = 'regular',
  color = COLORS.neutral[900],
  align = 'left',
  numberOfLines,
  style,
}: TextProps) {
  return (
    <RNText 
      style={[
        styles[variant],
        styles[weight],
        { color, textAlign: align },
        style
      ]}
      numberOfLines={numberOfLines}
    >
      {children}
    </RNText>
  );
}

// Usage
<Text variant="h1" weight="bold" color={COLORS.primary[500]}>
  Welcome to Generic App
</Text>
```

#### Button Component
```typescript
// components/atoms/Button/Button.tsx
import React from 'react';
import { TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text } from '../Text/Text';
import { COLORS, SPACING } from '@/styles/tokens';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
}: ButtonProps) {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        styles[variant],
        styles[size],
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor(variant)} />
      ) : (
        <Text 
          variant={getTextVariant(size)} 
          weight="medium" 
          color={getTextColor(variant)}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// Usage
<Button 
  title="Sign In" 
  variant="primary" 
  size="lg" 
  onPress={handleSignIn}
  loading={isLoading}
/>
```

#### Input Component
```typescript
// components/atoms/Input/Input.tsx
import React, { useState } from 'react';
import { View, TextInput } from 'react-native';
import { Text } from '../Text/Text';
import { COLORS, SPACING } from '@/styles/tokens';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({ 
  label, 
  error, 
  helperText, 
  leftIcon, 
  rightIcon,
  style, 
  ...props 
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label && (
        <Text variant="label" weight="medium" style={styles.label}>
          {label}
        </Text>
      )}
      
      <View style={[
        styles.inputContainer,
        isFocused && styles.focused,
        error && styles.error,
      ]}>
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        
        <TextInput
          style={[styles.input, style]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={COLORS.neutral[400]}
          {...props}
        />
        
        {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
      </View>
      
      {error && (
        <Text variant="caption" color={COLORS.error} style={styles.errorText}>
          {error}
        </Text>
      )}
      
      {helperText && !error && (
        <Text variant="caption" color={COLORS.neutral[500]} style={styles.helperText}>
          {helperText}
        </Text>
      )}
    </View>
  );
}

// Usage
<Input
  label="Username"
  placeholder="Enter your username"
  value={username}
  onChangeText={setUsername}
  error={usernameError}
  leftIcon={<User size={20} color={COLORS.neutral[400]} />}
/>
```

### Molecules (Simple Combinations)

#### UserInfo Component
```typescript
// components/molecules/UserInfo/UserInfo.tsx
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { SPACING, COLORS } from '@/styles/tokens';

interface UserInfoProps {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline?: boolean;
  showOnlineStatus?: boolean;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function UserInfo({
  username,
  fullName,
  avatar,
  isOnline = false,
  showOnlineStatus = false,
  subtitle,
  size = 'md',
}: UserInfoProps) {
  return (
    <View style={styles.container}>
      <Avatar
        source={avatar}
        name={fullName}
        size={size}
        showOnlineStatus={showOnlineStatus}
        isOnline={isOnline}
      />
      
      <View style={styles.info}>
        <Text 
          variant={size === 'lg' ? 'h3' : 'body'} 
          weight="medium"
        >
          {fullName}
        </Text>
        
        <Text 
          variant="caption" 
          color={COLORS.neutral[500]}
        >
          @{username}
        </Text>
        
        {subtitle && (
          <Text 
            variant="label" 
            color={COLORS.neutral[400]}
          >
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}

// Usage
<UserInfo
  username="john_doe"
  fullName="John Doe"
  avatar="https://example.com/avatar.jpg"
  isOnline={true}
  showOnlineStatus={true}
  subtitle="Last seen 2 hours ago"
  size="md"
/>
```

#### MessageBubble Component
```typescript
// components/molecules/MessageBubble/MessageBubble.tsx
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { COLORS, SPACING, BORDER_RADIUS } from '@/styles/tokens';

interface MessageBubbleProps {
  text: string;
  isOwn: boolean;
  timestamp: string;
  senderName?: string;
  showSender?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}

export function MessageBubble({
  text,
  isOwn,
  timestamp,
  senderName,
  showSender = false,
  onPress,
  onLongPress,
}: MessageBubbleProps) {
  return (
    <Touchable 
      onPress={onPress} 
      onLongPress={onLongPress}
      style={[styles.container, isOwn && styles.ownContainer]}
    >
      {showSender && !isOwn && senderName && (
        <Text 
          variant="label" 
          color={COLORS.primary[600]} 
          weight="medium"
          style={styles.senderName}
        >
          {senderName}
        </Text>
      )}
      
      <View style={[
        styles.bubble,
        isOwn ? styles.ownBubble : styles.otherBubble,
      ]}>
        <Text color={isOwn ? COLORS.white : COLORS.neutral[900]}>
          {text}
        </Text>
        
        <Text
          variant="label"
          color={isOwn ? COLORS.white : COLORS.neutral[500]}
          style={styles.timestamp}
        >
          {timestamp}
        </Text>
      </View>
    </Touchable>
  );
}

// Usage
<MessageBubble
  text="Hey! How are you doing?"
  isOwn={false}
  timestamp="2:30 PM"
  senderName="John Doe"
  showSender={true}
  onPress={handleMessagePress}
  onLongPress={handleMessageLongPress}
/>
```

### Organisms (Complex Components)

#### UserCard Component
```typescript
// components/organisms/UserCard/UserCard.tsx
import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Button } from '@/components/atoms/Button/Button';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { UserInfo } from '@/components/molecules/UserInfo/UserInfo';
import { StatusBadge } from '@/components/molecules/StatusBadge/StatusBadge';
import { User } from '@/types';
import { COLORS, SPACING } from '@/styles/tokens';

interface UserCardProps {
  user: User;
  onPress?: () => void;
  onAction?: (action: string) => void;
  showActions?: boolean;
  showStatus?: boolean;
}

export function UserCard({
  user,
  onPress,
  onAction,
  showActions = false,
  showStatus = false,
}: UserCardProps) {
  const subtitle = user.isOnline
    ? 'Online'
    : `Last seen ${formatTimeAgo(user.lastSeen)}`;

  return (
    <Touchable onPress={onPress} style={styles.container}>
      <UserInfo
        username={user.username}
        fullName={user.fullName}
        avatar={user.avatar}
        isOnline={user.isOnline}
        showOnlineStatus
        subtitle={subtitle}
      />

      <View style={styles.metadata}>
        {user.role && user.role !== 'user' && (
          <Text variant="label" color={COLORS.primary[600]} weight="medium">
            Role: {user.role}
          </Text>
        )}
        
        {showStatus && user.status && (
          <StatusBadge status={user.status} size="sm" />
        )}
      </View>

      {user.bio && (
        <Text 
          variant="caption" 
          color={COLORS.neutral[600]} 
          numberOfLines={2}
          style={styles.bio}
        >
          {user.bio}
        </Text>
      )}

      {showActions && onAction && (
        <View style={styles.actions}>
          <Button
            title="View Profile"
            onPress={() => onAction('view')}
            variant="outline"
            size="sm"
            style={styles.actionButton}
          />
          <Button
            title="Message"
            onPress={() => onAction('message')}
            variant="primary"
            size="sm"
            style={styles.actionButton}
          />
        </View>
      )}
    </Touchable>
  );
}

// Usage
<UserCard
  user={userData}
  onPress={handleUserPress}
  onAction={handleUserAction}
  showActions={true}
  showStatus={true}
/>
```

#### ChatList Component
```typescript
// components/organisms/ChatList/ChatList.tsx
import React from 'react';
import { FlatList, View } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { UserInfo } from '@/components/molecules/UserInfo/UserInfo';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { COLORS, SPACING } from '@/styles/tokens';
import { formatTimeAgo } from '@/utils/helpers';

interface ChatItem {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
  updatedAt: string;
}

interface ChatListProps {
  chats: ChatItem[];
  onChatPress: (username: string) => void;
  currentUsername?: string;
}

export function ChatList({ chats, onChatPress, currentUsername }: ChatListProps) {
  const renderChatItem = ({ item }: { item: ChatItem }) => {
    const isUnread = item.unreadCount > 0;
    
    return (
      <Touchable 
        onPress={() => onChatPress(item.username)} 
        style={styles.chatItem}
      >
        <UserInfo
          username={item.username}
          fullName={item.fullName}
          avatar={item.avatar}
          isOnline={item.isOnline}
          showOnlineStatus
        />
        
        <View style={styles.chatMeta}>
          <View style={styles.messageInfo}>
            {item.lastMessage ? (
              <>
                <Text
                  variant="caption"
                  color={isUnread ? COLORS.neutral[800] : COLORS.neutral[600]}
                  weight={isUnread ? 'medium' : 'regular'}
                  numberOfLines={1}
                >
                  {item.lastMessage.sender === currentUsername ? 'You: ' : ''}
                  {item.lastMessage.text}
                </Text>
                <Text variant="label" color={COLORS.neutral[400]}>
                  {formatTimeAgo(new Date(item.lastMessage.timestamp).toISOString())}
                </Text>
              </>
            ) : (
              <Text variant="caption" color={COLORS.neutral[400]}>
                No messages yet
              </Text>
            )}
          </View>
          
          {isUnread && (
            <View style={styles.unreadBadge}>
              <Text variant="label" color={COLORS.white} weight="bold">
                {item.unreadCount > 99 ? '99+' : item.unreadCount.toString()}
              </Text>
            </View>
          )}
        </View>
      </Touchable>
    );
  };

  return (
    <FlatList
      data={chats}
      renderItem={renderChatItem}
      keyExtractor={(item) => item.username}
      showsVerticalScrollIndicator={false}
    />
  );
}

// Usage
<ChatList
  chats={chatData}
  onChatPress={handleChatPress}
  currentUsername={currentUser?.username}
/>
```

### Templates (Page Layouts)

#### AuthTemplate Component
```typescript
// components/templates/AuthTemplate/AuthTemplate.tsx
import React from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/atoms/Text/Text';
import { Container } from '@/components/atoms/Container/Container';
import { COLORS, SPACING } from '@/styles/tokens';

interface AuthTemplateProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthTemplate({ children, title, subtitle }: AuthTemplateProps) {
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text variant="h1" weight="bold" color={COLORS.primary[500]} align="center">
              Generic App
            </Text>
            <Text variant="body" color={COLORS.neutral[600]} align="center">
              Connect with like-minded people
            </Text>
          </View>

          <Container style={styles.form} backgroundColor={COLORS.white} padding="lg">
            <Text variant="h2" weight="bold" style={styles.title}>
              {title}
            </Text>
            <Text variant="body" color={COLORS.neutral[600]} style={styles.subtitle}>
              {subtitle}
            </Text>
            
            {children}
          </Container>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Usage
<AuthTemplate title="Welcome back" subtitle="Sign in to your account">
  <LoginForm />
</AuthTemplate>
```

#### MainTemplate Component
```typescript
// components/templates/MainTemplate/MainTemplate.tsx
import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/styles/tokens';

interface MainTemplateProps {
  children: React.ReactNode;
  backgroundColor?: string;
}

export function MainTemplate({ 
  children, 
  backgroundColor = COLORS.neutral[50] 
}: MainTemplateProps) {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.content}>
        {children}
      </View>
    </SafeAreaView>
  );
}

// Usage
<MainTemplate backgroundColor={COLORS.white}>
  <YourPageContent />
</MainTemplate>
```

## 🎨 Styling Guidelines

### Design Tokens Usage
```typescript
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/styles/tokens';

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  }
});
```

### Responsive Design
```typescript
import { Platform, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const isTablet = width > 768;

const styles = StyleSheet.create({
  container: {
    ...Platform.select({
      web: {
        maxWidth: isTablet ? 1200 : '100%',
        alignSelf: 'center',
      },
      default: {
        flex: 1,
      }
    })
  }
});
```

## 🧪 Component Testing

### Basic Component Test
```typescript
// components/atoms/Button/Button.test.tsx
import React from 'react';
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

  it('shows loading state', () => {
    const { getByTestId } = render(
      <Button title="Test Button" onPress={() => {}} loading={true} />
    );
    expect(getByTestId('loading-indicator')).toBeTruthy();
  });

  it('is disabled when disabled prop is true', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button title="Test Button" onPress={onPress} disabled={true} />
    );
    
    fireEvent.press(getByText('Test Button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
```

### Complex Component Test
```typescript
// components/organisms/UserCard/UserCard.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { UserCard } from './UserCard';

const mockUser = {
  id: '1',
  username: 'testuser',
  fullName: 'Test User',
  bio: 'Test bio',
  isOnline: true,
  lastSeen: '2024-01-20T15:30:00Z',
};

describe('UserCard Component', () => {
  it('renders user information correctly', () => {
    const { getByText } = render(
      <UserCard user={mockUser} />
    );
    
    expect(getByText('Test User')).toBeTruthy();
    expect(getByText('@testuser')).toBeTruthy();
    expect(getByText('Test bio')).toBeTruthy();
  });

  it('calls onPress when card is pressed', () => {
    const onPress = jest.fn();
    const { getByTestId } = render(
      <UserCard user={mockUser} onPress={onPress} />
    );
    
    fireEvent.press(getByTestId('user-card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows action buttons when showActions is true', () => {
    const onAction = jest.fn();
    const { getByText } = render(
      <UserCard user={mockUser} showActions={true} onAction={onAction} />
    );
    
    expect(getByText('View Profile')).toBeTruthy();
    expect(getByText('Message')).toBeTruthy();
  });
});
```

## 📚 Component Documentation

### Component README Template
```markdown
# ComponentName

Brief description of what this component does.

## Usage

```typescript
import { ComponentName } from '@/components/path/ComponentName';

<ComponentName
  prop1="value1"
  prop2={value2}
  onAction={handleAction}
/>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| prop1 | string | - | Description of prop1 |
| prop2 | boolean | false | Description of prop2 |
| onAction | function | - | Callback when action occurs |

## Examples

### Basic Usage
```typescript
<ComponentName prop1="basic" />
```

### Advanced Usage
```typescript
<ComponentName
  prop1="advanced"
  prop2={true}
  onAction={(action) => console.log(action)}
/>
```

## Styling

This component uses the following design tokens:
- Colors: `COLORS.primary[500]`, `COLORS.neutral[900]`
- Spacing: `SPACING.md`, `SPACING.lg`
- Typography: `FONT_SIZES.md`

## Accessibility

- Supports screen readers
- Keyboard navigation
- High contrast mode
```

## 🔄 Component Lifecycle

### Component Creation Checklist
- [ ] Create component file with TypeScript interface
- [ ] Add styles using design tokens
- [ ] Write unit tests
- [ ] Add to component index file
- [ ] Update documentation
- [ ] Add Storybook story (if applicable)

### Component Update Process
1. Update component implementation
2. Update tests if needed
3. Update documentation
4. Test in multiple contexts
5. Update version if breaking changes

## 🎯 Best Practices

### Component Design
1. **Single Responsibility**: Each component has one clear purpose
2. **Composition**: Build complex components from simpler ones
3. **Props Interface**: Well-defined TypeScript interfaces
4. **Default Props**: Sensible defaults for optional props
5. **Error Handling**: Graceful handling of edge cases

### Performance
1. **React.memo**: Use for expensive components
2. **useCallback**: Stable function references
3. **useMemo**: Cache expensive calculations
4. **Lazy Loading**: Load components when needed

### Accessibility
1. **Screen Readers**: Proper accessibility labels
2. **Keyboard Navigation**: Support keyboard interaction
3. **Color Contrast**: Meet WCAG guidelines
4. **Focus Management**: Clear focus indicators

### Testing
1. **Unit Tests**: Test component behavior
2. **Integration Tests**: Test component interactions
3. **Visual Tests**: Test component appearance
4. **Accessibility Tests**: Test screen reader support

This component system ensures Generic App remains scalable, maintainable, and enjoyable to develop! 🚀
