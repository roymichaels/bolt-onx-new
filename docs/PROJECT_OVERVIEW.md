# UNDERGROUND Project Overview

## Introduction

UNDERGROUND is a social networking application built with React Native and Expo, designed for cannabis and psychedelic communities. It features real-time messaging, user profiles, posts, business profiles, and an admin dashboard. The application uses OrbitDB and IPFS for decentralized, real-time data storage and synchronization, ensuring privacy and resilience.

## Core Features

- **Authentication**: User registration, login, and session management with privacy-focused design
- **Real-time Messaging**: End-to-end encrypted messaging between users with real-time updates
- **Social Feed**: Post creation, likes, comments, and bookmarks with content focused on cannabis and psychedelics
- **User Profiles**: Customizable profiles with avatars, bios, and interests in the community
- **Discovery**: User search and connection features for finding like-minded individuals
- **Business Discovery**: Directory of vendors with search, category filters, and cross-promotion
- **Admin Dashboard**: Comprehensive user management, content moderation, and analytics
- **Business Profiles**: Vendor profiles for cannabis and psychedelic businesses with posts, reviews, and followers
- **KYC Verification**: Optional identity checks for vendors and high-trust users
- **Reputation Scoring**: Community-driven metrics that reward positive contributions

## Tech Stack

- **Framework**: React Native with Expo
- **Navigation**: Expo Router
- **Database**: OrbitDB on IPFS (decentralized, real-time, peer-to-peer)
- **UI Components**: Custom component library with dark mode design
- **Icons**: Lucide React Native
- **Fonts**: Expo Google Fonts (Inter)
- **Storage**: AsyncStorage for local persistence
- **Encryption**: OrbitDB identity keystore with AES fallback

## Project Structure

```
underground/
├── app/                    # Expo Router pages
│   ├── (auth)/             # Authentication screens
│   ├── (tabs)/             # Main app tabs
│   ├── business/           # Business-related screens
│   └── _layout.tsx         # Root layout
├── components/             # Reusable UI components
│   ├── atoms/              # Basic building blocks
│   ├── molecules/          # Simple combinations
│   ├── organisms/          # Complex components
│   ├── templates/          # Page layouts
│   └── ui/                 # Specialized components
├── hooks/                  # Custom React hooks
├── services/               # Business logic & APIs
│   ├── auth/               # Authentication service
│   ├── business/           # Business service
│   ├── comments/           # Comments service
│   ├── database/           # Database service
│   ├── globalState/        # Global state management
│   ├── pinata/             # IPFS image storage
│   ├── posts/              # Posts service
│   └── sea/                # Encryption service
├── styles/                 # Design system
├── utils/                  # Helper functions
├── types/                  # TypeScript definitions
└── config/                 # App configuration
```

## Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn
- Expo CLI

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd underground

# Install dependencies
npm install

# Start the development server
npm run dev
```

## Key Concepts

### Decentralized Architecture

UNDERGROUND uses OrbitDB on IPFS for a decentralized, peer-to-peer database that ensures:

1. **Privacy**: Data is stored locally and synced peer-to-peer
2. **Resilience**: No single point of failure
3. **Real-time**: Instant updates across all connected devices
4. **Offline-first**: Works without internet connection

### User Privacy

Privacy is a core value of UNDERGROUND:

1. **End-to-end encryption**: Messages and sensitive data are encrypted
2. **No central server**: Data is distributed across peers
3. **Minimal data collection**: Only essential information is stored
4. **User control**: Users decide what to share and with whom

### Dark Mode Design

The app uses a dark-themed design with a charcoal background and gold accents:

1. **Dark backgrounds**: Reduces eye strain and battery usage
2. **High contrast**: Ensures readability and accessibility
3. **Accent colors**: Strategic use of color for important elements

## Core Services

### AuthService

Handles user authentication, registration, and session management:

```typescript
// Example usage
await AuthService.login(username, password);
await AuthService.signup(username, password, fullName);
await AuthService.logout();
```

### PostsService

Manages social posts, likes, comments, and bookmarks:

```typescript
// Example usage
await PostsService.createPost({
  userId: currentUser.username,
  content: 'Just discovered a new strain!',
  images: ['https://example.com/image.jpg']
});
await PostsService.likePost(postId, currentUser.username);
```

### BusinessService

Handles business profiles, posts, reviews, and followers:

```typescript
// Example usage
await BusinessService.createBusiness({
  name: 'Green Leaf Dispensary',
  category: 'Cannabis',
  description: 'Premium cannabis products'
});
await BusinessService.followBusiness(businessId, currentUser.username);
```

## Custom Hooks

### useAuth

```typescript
const { currentUser, isAuthenticated, login, logout } = useAuth();
```

### usePosts

```typescript
const { posts, loading, createPost, likePost, bookmarkPost } = usePosts();
```

### useGlobalState

```typescript
const { currentUser, onlineUsers, totalUnreadCount } = useGlobalState();
```

## Component Architecture

UNDERGROUND follows atomic design principles:

1. **Atoms**: Basic UI elements (Button, Input, Text)
2. **Molecules**: Simple combinations (UserInfo, MessageBubble)
3. **Organisms**: Complex components (PostCard, ChatList)
4. **Templates**: Page layouts (AuthTemplate, MainTemplate)
5. **Pages**: Full screens (app/(tabs)/index.tsx)

## Admin Dashboard

The admin dashboard provides comprehensive tools for platform management:

1. **User Management**: View, edit, and moderate user accounts
2. **Content Moderation**: Review and moderate flagged content
3. **Analytics**: Track platform usage and growth metrics
4. **System Settings**: Configure platform-wide settings
5. **KYC Review**: Approve or reject submitted identity documents
6. **Reputation Management**: Adjust user scores based on community reports

### Admin Workflow

1. Review pending KYC submissions in the dashboard
2. Approve or reject each request with notes
3. Monitor user reputation scores and flag abusive accounts
4. Apply suspensions or bans when policies are violated

## Business Features

UNDERGROUND supports cannabis and psychedelic businesses:

1. **Business Profiles**: Create and manage business profiles
2. **Business Posts**: Share products, services, and announcements
3. **Reviews**: Customer reviews and ratings
4. **Followers**: Build a community around your business

### KYC and Verification

Businesses and high‑risk users must submit identification documents. Uploaded
files are reviewed through the admin dashboard before an account is marked as
verified.

### Reputation System

Every profile accumulates a reputation score based on reviews and community
interactions. Higher scores unlock additional features and help users discover
trusted vendors.

### Cross-Business Tracking

Vendors can see how users engage with multiple businesses. Analytics are
aggregated across business profiles so owners can understand reach and customer
overlap.

### Cross-Promotion

Businesses can promote partner vendors in their profiles. Promoted vendors
appear in the discovery directory so users can easily find related services.

## Security Considerations

### Data Encryption

Sensitive data is encrypted using OrbitDB's keystore. If unavailable, AES encryption is used as a fallback:

```typescript
// Example of encrypting sensitive data
const encryptedData = await orbitEncryptionService.encryptSensitiveUserData(data, username);
```

### KYC Verification

Vendor accounts can submit identity documents for review. Approved users receive a verification badge, improving trust during transactions.

### Reputation Scoring

User interactions contribute to a reputation score stored in `onx_reputation`. Higher scores unlock additional privileges and visibility.

### Access Control

Access control is implemented at multiple levels:

1. **Authentication**: Verify user identity
2. **Authorization**: Check user permissions
3. **Data validation**: Validate all user inputs
4. **Rate limiting**: Prevent abuse

## Deployment

UNDERGROUND can be deployed to various platforms:

1. **Expo Go**: For development and testing
2. **Expo EAS**: For production builds
3. **Web**: As a progressive web app

## Troubleshooting

### Common Issues

1. **OrbitDB replication issues**: Check IPFS connectivity and OrbitDB peer availability
2. **Authentication failures**: Verify credentials and check storage permissions
3. **Image upload failures**: Check Pinata API keys and network connectivity

### Debugging Tools

UNDERGROUND includes built-in debugging tools:

```javascript
// Access debug tools in development
if (__DEV__) {
  window.debugUtils.listAllUsers();
  window.debugUtils.getCurrentAuth();
  window.debugUtils.monitorNetwork();
}
```

## Community Guidelines

UNDERGROUND is designed for the cannabis and psychedelic communities with these principles:

1. **Respect**: Treat all community members with respect
2. **Education**: Focus on education and harm reduction
3. **Privacy**: Respect user privacy and data
4. **Legality**: Adhere to local laws and regulations
5. **Support**: Support responsible use and community well-being

## Future Roadmap

1. **Enhanced Encryption**: Additional encryption layers for sensitive content
2. **Community Features**: Groups, events, and community challenges
3. **Marketplace**: Peer-to-peer marketplace for legal products
4. **Educational Content**: Structured learning resources
5. **Mobile Apps**: Native iOS and Android apps

## Contributing

We welcome contributions to UNDERGROUND! Please follow these guidelines:

1. **Code Style**: Follow the existing code style and patterns
2. **Testing**: Write tests for new features
3. **Documentation**: Update documentation for changes
4. **Pull Requests**: Submit PRs with clear descriptions
5. **Issues**: Report bugs and suggest features through issues

## License

UNDERGROUND is proprietary software. All rights reserved.
