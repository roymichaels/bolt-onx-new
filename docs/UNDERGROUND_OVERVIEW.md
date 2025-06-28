# UNDERGROUND - Platform Overview

## Introduction

UNDERGROUND is a community-focused social platform designed for cannabis and psychedelic enthusiasts, providing a safe space for connection, education, and commerce within these communities. The platform emphasizes privacy, community-building, and authentic connections.

## Core Features

### User Experience
- **Authentication**: Secure login/signup system with username/password
- **Profiles**: Customizable user profiles with interests, bio, and avatar
- **Feed**: Real-time social feed with posts, images, and engagement features
- **Messaging**: Private, real-time messaging between users
- **Discovery**: User search and recommendation system
- **Dashboard**: Role-based dashboard for different user types

### Technical Architecture
- **Frontend**: React Native with Expo for cross-platform compatibility
- **Database**: Decentralized data storage using OrbitDB on IPFS
- **Real-time**: All interactions sync instantly across devices
- **Offline Support**: Works without internet connection, syncs when reconnected
- **End-to-End Encryption**: Sensitive data is encrypted using OrbitDB's keystore

## User Roles

UNDERGROUND operates with a hierarchical role system:

1. **Superadmin**: Complete system access and control
2. **Internal Admin**: Platform moderation and management
3. **Vendor**: Business owners who can create vendor profiles
4. **Client**: Standard users with basic platform access
5. **Guest**: Limited access for non-registered users

## Key Components

### Authentication System
- Username/password authentication
- Session persistence
- Role-based access control
- Real-time presence tracking

### Social Features
- Post creation with images, tags, and location
- Like, comment, and bookmark functionality
- User following system
- Real-time notifications

### Messaging System
- Direct messaging between users
- Group chat capabilities
- Message status tracking (delivered/read)
- Media sharing in messages

### Business Platform
- Vendor profile creation and management
- Business posts and announcements
- Product/service listings
- Customer reviews and ratings

### Admin Dashboard
- User management
- Content moderation
- Analytics and reporting
- System settings

## Technical Implementation

### Data Structure
UNDERGROUND uses OrbitDB on IPFS for decentralized data storage with the following key collections:

- `onx_users`: User profiles and authentication data
- `onx_posts`: Social posts and engagement metrics
- `onx_chats`: Direct messages between users
- `onx_comments`: Post comments and replies
- `onx_businesses`: Vendor profiles and business data
- `onx_admin_roles`: User role assignments and permissions

### Security Model
- Password hashing for authentication
- End-to-end encryption for sensitive data
- Role-based access control for features
- Content moderation system

### Performance Optimizations
- Data pagination for large datasets
- Caching strategy for frequently accessed data
- Debounced real-time updates
- Optimized image handling with compression

## Development Guidelines

### Coding Standards
- TypeScript for type safety
- Atomic design pattern for components
- Service-based architecture for business logic
- Hook-based state management

### Component Structure
- Atoms: Basic UI elements (Button, Input, Text)
- Molecules: Simple combinations (UserInfo, MessageBubble)
- Organisms: Complex components (PostCard, ChatList)
- Templates: Page layouts (AuthTemplate, MainTemplate)
- Pages: Full screens (app/(tabs)/index.tsx)

### State Management
- Global state for app-wide data (currentUser, onlineUsers)
- Local state for component-specific data
- Custom hooks for business logic and data fetching

### Error Handling
- Graceful error recovery
- User-friendly error messages
- Comprehensive error logging

## Deployment Strategy

UNDERGROUND can be deployed as:

1. **Web Application**: Accessible via modern browsers
2. **Mobile App**: Native iOS and Android applications
3. **Progressive Web App**: Installable web application with offline support

## Future Roadmap

- Enhanced encryption for all communications
- Advanced content recommendation system
- Expanded marketplace features
- Community governance tools
- Integration with external services and APIs

## Getting Started

To begin working with UNDERGROUND:

1. Review the codebase structure in `/app`, `/components`, and `/services`
2. Understand the data flow between OrbitDB, services, hooks, and components
3. Familiarize yourself with the authentication system and role-based access
4. Test the real-time capabilities with multiple connected clients

For detailed technical documentation, refer to the other documentation files in the `/docs` directory.
