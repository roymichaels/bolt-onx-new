# UNDERGROUND Security Guide

## Overview

Security is a core value of UNDERGROUND. As a platform serving the cannabis and psychedelic communities, we prioritize user privacy and data protection. This guide outlines our security architecture, best practices, and implementation details.

## Security Architecture

### Decentralized Data Storage

UNDERGROUND uses Gun.js for decentralized, peer-to-peer data storage:

1. **No Central Server**: Data is distributed across peers
2. **Local-First**: Data is stored locally and synced with peers
3. **Resilient**: No single point of failure
4. **Censorship-Resistant**: Difficult to block or take down

```javascript
// Gun.js initialization with multiple peers for redundancy
const peers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
];

const gun = Gun({
  peers,
});
```

### End-to-End Encryption

UNDERGROUND uses Gun.js SEA (Security, Encryption, Authorization) for end-to-end encryption. If SEA is not available, the app falls back to AES encryption with the `crypto-js` library:

```javascript
// Encrypt sensitive data
async function encryptMessage(message, recipientPublicKey) {
  if (!seaService.isAuthenticated()) {
    throw new Error('User not authenticated');
  }
  
  return await seaService.encryptData(message, recipientPublicKey);
}

// Decrypt received message
async function decryptMessage(encryptedMessage, senderPublicKey) {
  if (!seaService.isAuthenticated()) {
    throw new Error('User not authenticated');
  }
  
  return await seaService.decryptData(encryptedMessage, senderPublicKey);
}
```

### Authentication System

UNDERGROUND implements a secure authentication system:

```javascript
// User registration with key pair generation
async function registerUser(username, password, fullName) {
  // Create user in Gun.js
  const user = {
    id: generateId(),
    username,
    fullName,
    createdAt: new Date().toISOString(),
  };

  gun.get('onx_users').get(username).put(user);
  gun.get('onx_auth').get(username).put({ passwordHash: await hashPassword(password) });
  
  // Generate cryptographic key pair
  await seaService.initializeUser(username, password);
  
  // Store public key for others to find
  await seaService.storePublicKey(username);
}

// Secure login
async function loginUser(username, password) {
  // Authenticate with Gun.js
  const [userData, authData] = await Promise.all([
    new Promise(resolve => gun.get('onx_users').get(username).once(resolve)),
    new Promise(resolve => gun.get('onx_auth').get(username).once(resolve))
  ]);

  if (!userData || !authData || !(await verifyPassword(password, authData.passwordHash))) {
    throw new Error('Invalid credentials');
  }
  
  // Load cryptographic key pair
  const authenticated = await seaService.authenticateUser(username, password);
  
  if (!authenticated) {
    throw new Error('Authentication failed');
  }
  
  // Generate session token
  const token = `token_${generateId()}`;
  
  // Store in secure storage
  await StorageService.set('auth_token', token);
  await StorageService.set('current_user', {
    id: userData.id,
    username,
    fullName: userData.fullName,
    token,
  });
}
```

## Data Protection

### Sensitive Data Handling

UNDERGROUND carefully handles sensitive user data:

```javascript
// Encrypt sensitive user data
async function storeUserPreferences(username, preferences) {
  // Encrypt preferences with user-specific key
  const encryptedPreferences = await seaService.encryptSensitiveUserData(
    preferences,
    username
  );
  
  // Store encrypted data
  gun.get('onx_user_preferences').get(username).put({
    data: encryptedPreferences,
    updatedAt: new Date().toISOString(),
  });
}

// Decrypt user data
async function getUserPreferences(username) {
  // Get encrypted data
  const encryptedData = await new Promise(resolve => {
    gun.get('onx_user_preferences').get(username).once(data => {
      resolve(data?.data);
    });
  });
  
  if (!encryptedData) {
    return null;
  }
  
  // Decrypt data
  return await seaService.decryptSensitiveUserData(encryptedData, username);
}
```

### Data Minimization

UNDERGROUND follows the principle of data minimization:

1. **Collect only necessary data**: We only store what's needed
2. **Limit sensitive information**: Minimize storage of personal details
3. **User control**: Users decide what to share
4. **Regular cleanup**: Remove unnecessary data

```javascript
// Example of data minimization in user profiles
function createUserProfile(fullUserData) {
  // Only store essential fields
  const minimalProfile = {
    username: fullUserData.username,
    fullName: fullUserData.fullName,
    avatar: fullUserData.avatar,
    bio: fullUserData.bio,
    interests: fullUserData.interests,
    createdAt: new Date().toISOString(),
  };
  
  // Omit sensitive fields
  // No email, phone, precise location, etc.
  
  return minimalProfile;
}
```

## Access Control

### Role-Based Access Control

UNDERGROUND implements role-based access control (RBAC):

```javascript
// Define roles and permissions
const ROLES = {
  user: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: false,
    canManageUsers: false,
  },
  moderator: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: false,
  },
  admin: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: true,
  },
  superadmin: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: true,
    canManageSystem: true,
  },
};

// Check permission
function hasPermission(user, permission) {
  if (!user || !user.role) {
    return false;
  }
  
  const role = user.role;
  return ROLES[role] && ROLES[role][permission];
}

// Usage in components
function AdminPanel({ user }) {
  if (!hasPermission(user, 'canManageUsers')) {
    return <AccessDenied />;
  }
  
  return <UserManagement />;
}
```

### KYC Verification

Certain vendor accounts require identity verification. KYC requests are stored in `onx_kyc_requests` and reviewed by administrators.

```javascript
// Mark user as verified
gun.get('onx_verified_users').get(username).put({ verifiedAt: Date.now() });
```

### Reputation Scoring

Each user has a reputation score between 0 and 100 stored in `onx_reputation`. Administrators can adjust scores when addressing abuse reports.

```javascript
gun.get('onx_reputation').get(username).put({ score: 80 });
```

### Content Access Control

UNDERGROUND controls access to content based on visibility settings:

```javascript
// Post visibility settings
const POST_VISIBILITY = {
  public: 'public',     // Visible to everyone
  friends: 'friends',   // Visible to connections only
  private: 'private',   // Visible to creator only
};

// Check if user can view post
function canViewPost(post, viewer) {
  // Public posts are visible to everyone
  if (post.visibility === POST_VISIBILITY.public) {
    return true;
  }
  
  // Creator can always view their own posts
  if (post.userId === viewer.username) {
    return true;
  }
  
  // Friends-only posts require connection
  if (post.visibility === POST_VISIBILITY.friends) {
    return isConnected(post.userId, viewer.username);
  }
  
  // Private posts are only for the creator
  return false;
}

// Check if users are connected
async function isConnected(user1, user2) {
  const connection = await new Promise(resolve => {
    gun.get('onx_connections').get(user1).get(user2).once(resolve);
  });
  
  return connection && connection.status === 'following';
}
```

## Input Validation and Sanitization

### Input Validation

UNDERGROUND validates all user inputs:

```javascript
// Validate user registration data
function validateUserRegistration(data) {
  const errors = {};
  
  // Username validation
  if (!data.username) {
    errors.username = 'Username is required';
  } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(data.username)) {
    errors.username = 'Username must be 3-20 characters and contain only letters, numbers, and underscores';
  }
  
  // Password validation
  if (!data.password) {
    errors.password = 'Password is required';
  } else if (data.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  
  // Full name validation
  if (!data.fullName) {
    errors.fullName = 'Full name is required';
  } else if (data.fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
```

### Content Sanitization

UNDERGROUND sanitizes user-generated content:

```javascript
// Sanitize text content
function sanitizeContent(content) {
  if (!content) return '';
  
  return content
    // Remove potentially dangerous HTML
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    // Allow only basic formatting
    .replace(/<(?!\/?(b|i|p|br)(?=>|\s.*>))\/?.*?>/gi, '')
    .trim();
}

// Sanitize image URLs
function sanitizeImageUrl(url) {
  if (!url) return null;
  
  // Only allow specific domains
  const allowedDomains = [
    'gateway.pinata.cloud',
    'images.pexels.com',
    'underground.example.com',
  ];
  
  try {
    const urlObj = new URL(url);
    if (allowedDomains.some(domain => urlObj.hostname.endsWith(domain))) {
      return url;
    }
    return null;
  } catch (error) {
    return null;
  }
}
```

## Secure Communication

### HTTPS Everywhere

UNDERGROUND enforces HTTPS for all communications:

```javascript
// Redirect HTTP to HTTPS
if (window.location.protocol === 'http:' && window.location.hostname !== 'localhost') {
  window.location.href = window.location.href.replace('http:', 'https:');
}

// Use secure WebSockets
const secureWebSocketUrl = 'wss://relay.underground.example.com/gun';
```

### Content Security Policy

UNDERGROUND implements a strict Content Security Policy:

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  connect-src 'self' https://*.underground.example.com wss://*.underground.example.com https://gun-manhattan.herokuapp.com wss://gun-manhattan.herokuapp.com https://api.pinata.cloud;
  img-src 'self' https://gateway.pinata.cloud https://images.pexels.com data:;
  style-src 'self' 'unsafe-inline';
  script-src 'self';
  font-src 'self' https://fonts.gstatic.com;
">
```

## Threat Mitigation

### Rate Limiting

UNDERGROUND implements rate limiting to prevent abuse:

```javascript
// Simple rate limiter for API calls
class RateLimiter {
  constructor(limit, interval) {
    this.limit = limit;        // Max requests
    this.interval = interval;  // Time window in ms
    this.requests = new Map(); // User -> [timestamps]
  }
  
  isAllowed(userId) {
    const now = Date.now();
    
    // Get user's request timestamps
    const userRequests = this.requests.get(userId) || [];
    
    // Filter to recent requests within the time window
    const recentRequests = userRequests.filter(
      time => time > now - this.interval
    );
    
    // Check if under the limit
    if (recentRequests.length < this.limit) {
      // Add current request
      recentRequests.push(now);
      this.requests.set(userId, recentRequests);
      return true;
    }
    
    return false;
  }
}

// Usage
const messageLimiter = new RateLimiter(10, 60000); // 10 messages per minute

function sendMessage(userId, message) {
  if (!messageLimiter.isAllowed(userId)) {
    throw new Error('Rate limit exceeded. Please try again later.');
  }
  
  // Send message
}
```

### Brute Force Protection

UNDERGROUND protects against brute force attacks:

```javascript
// Login attempt tracker
class LoginAttemptTracker {
  constructor(maxAttempts, lockoutTime) {
    this.maxAttempts = maxAttempts;    // Max failed attempts
    this.lockoutTime = lockoutTime;    // Lockout duration in ms
    this.attempts = new Map();         // Username -> [timestamps]
    this.lockouts = new Map();         // Username -> lockout end time
  }
  
  isLocked(username) {
    const lockoutEnd = this.lockouts.get(username);
    if (lockoutEnd && Date.now() < lockoutEnd) {
      return true;
    }
    
    // Clear expired lockout
    if (lockoutEnd) {
      this.lockouts.delete(username);
    }
    
    return false;
  }
  
  recordAttempt(username, success) {
    if (success) {
      // Reset on successful login
      this.attempts.delete(username);
      this.lockouts.delete(username);
      return;
    }
    
    // Record failed attempt
    const now = Date.now();
    const userAttempts = this.attempts.get(username) || [];
    
    // Add current attempt
    userAttempts.push(now);
    this.attempts.set(username, userAttempts);
    
    // Check if should lock
    if (userAttempts.length >= this.maxAttempts) {
      this.lockouts.set(username, now + this.lockoutTime);
      this.attempts.delete(username);
    }
  }
  
  getRemainingAttempts(username) {
    const userAttempts = this.attempts.get(username) || [];
    return Math.max(0, this.maxAttempts - userAttempts.length);
  }
  
  getLockoutRemaining(username) {
    const lockoutEnd = this.lockouts.get(username);
    if (!lockoutEnd) return 0;
    
    return Math.max(0, lockoutEnd - Date.now());
  }
}

// Usage
const loginTracker = new LoginAttemptTracker(5, 15 * 60 * 1000); // 5 attempts, 15 min lockout

async function handleLogin(username, password) {
  // Check if account is locked
  if (loginTracker.isLocked(username)) {
    const remainingMs = loginTracker.getLockoutRemaining(username);
    const remainingMin = Math.ceil(remainingMs / 60000);
    throw new Error(`Account temporarily locked. Try again in ${remainingMin} minutes.`);
  }
  
  // Attempt login
  try {
    const result = await AuthService.login(username, password);
    loginTracker.recordAttempt(username, result.success);
    
    if (!result.success) {
      const remaining = loginTracker.getRemainingAttempts(username);
      throw new Error(`Invalid credentials. ${remaining} attempts remaining.`);
    }
    
    return result;
  } catch (error) {
    loginTracker.recordAttempt(username, false);
    throw error;
  }
}
```

### XSS Protection

UNDERGROUND protects against cross-site scripting (XSS):

```javascript
// Render user-generated content safely
function SafeContent({ content }) {
  // Sanitize content
  const sanitized = sanitizeContent(content);
  
  // Replace URLs with clickable links
  const withLinks = sanitized.replace(
    /(https?:\/\/[^\s]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  
  // Render with dangerouslySetInnerHTML but only after sanitization
  return (
    <div
      dangerouslySetInnerHTML={{
        __html: withLinks,
      }}
    />
  );
}
```

## Privacy Features

### User Privacy Controls

UNDERGROUND gives users control over their privacy:

```javascript
// User privacy settings
interface PrivacySettings {
  profileVisibility: 'public' | 'connections' | 'private';
  allowMessages: 'everyone' | 'connections' | 'nobody';
  showOnlineStatus: boolean;
  showActivity: boolean;
  allowTagging: boolean;
}

// Update privacy settings
async function updatePrivacySettings(username, settings) {
  // Encrypt settings for additional security
  const encryptedSettings = await seaService.encryptSensitiveUserData(
    settings,
    username
  );
  
  // Store encrypted settings
  gun.get('onx_user_settings').get(username).get('privacy').put({
    data: encryptedSettings,
    updatedAt: new Date().toISOString(),
  });
}

// Check privacy permission
async function canViewProfile(viewerUsername, profileUsername) {
  // Get profile owner's privacy settings
  const encryptedSettings = await new Promise(resolve => {
    gun.get('onx_user_settings').get(profileUsername).get('privacy').once(data => {
      resolve(data?.data);
    });
  });
  
  if (!encryptedSettings) {
    return true; // Default to public if no settings
  }
  
  // Decrypt settings
  const settings = await seaService.decryptSensitiveUserData(
    encryptedSettings,
    profileUsername
  );
  
  // Check visibility setting
  switch (settings.profileVisibility) {
    case 'public':
      return true;
    case 'connections':
      return await isConnected(viewerUsername, profileUsername);
    case 'private':
      return viewerUsername === profileUsername;
    default:
      return true;
  }
}
```

### Anonymous Mode

UNDERGROUND supports anonymous browsing:

```javascript
// Enable anonymous mode
function enableAnonymousMode() {
  // Store original user
  localStorage.setItem('original_user', JSON.stringify(globalState.getCurrentUser()));
  
  // Clear current user from global state
  globalState.setCurrentUser(null);
  
  // Set anonymous flag
  localStorage.setItem('anonymous_mode', 'true');
  
  // Disable real-time presence
  if (AuthService.userPresenceInterval) {
    clearInterval(AuthService.userPresenceInterval);
  }
  
  // Update UI
  return true;
}

// Disable anonymous mode
async function disableAnonymousMode() {
  // Get original user
  const originalUserJson = localStorage.getItem('original_user');
  if (!originalUserJson) {
    return false;
  }
  
  const originalUser = JSON.parse(originalUserJson);
  
  // Restore user
  globalState.setCurrentUser(originalUser);
  
  // Clear anonymous flag
  localStorage.removeItem('anonymous_mode');
  
  // Restart presence tracking
  AuthService.startPresenceTracking();
  
  // Update UI
  return true;
}
```

## Security Testing

### Penetration Testing

UNDERGROUND undergoes regular penetration testing:

1. **Authentication Testing**: Verify login security
2. **Authorization Testing**: Check access controls
3. **Data Validation Testing**: Test input handling
4. **Encryption Testing**: Verify data protection
5. **Client-Side Testing**: Check for frontend vulnerabilities

### Vulnerability Scanning

Regular automated scanning for:

1. **Dependency Vulnerabilities**: Using npm audit
2. **Code Vulnerabilities**: Using static analysis tools
3. **API Vulnerabilities**: Using API scanning tools
4. **Network Vulnerabilities**: Using network scanners

```bash
# Example npm audit
npm audit

# Fix vulnerabilities
npm audit fix
```

## Incident Response

### Security Incident Response Plan

1. **Detection**: Identify and confirm security incidents
2. **Containment**: Limit the impact of the incident
3. **Eradication**: Remove the threat from the system
4. **Recovery**: Restore affected systems and data
5. **Post-Incident Analysis**: Learn from the incident

### Breach Notification

In case of a data breach:

1. **Internal Notification**: Alert security team immediately
2. **User Notification**: Inform affected users promptly
3. **Regulatory Notification**: Comply with legal requirements
4. **Public Disclosure**: Transparent communication if needed

## Security Best Practices for Developers

### Secure Coding Guidelines

1. **Input Validation**: Validate all user inputs
   ```javascript
   function validateInput(input, pattern, maxLength) {
     if (!input || typeof input !== 'string') {
       return false;
     }
     
     if (input.length > maxLength) {
       return false;
     }
     
     if (pattern && !pattern.test(input)) {
       return false;
     }
     
     return true;
   }
   ```

2. **Output Encoding**: Encode data before displaying
   ```javascript
   function encodeHtml(text) {
     return text
       .replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#039;');
   }
   ```

3. **Secure Dependencies**: Keep dependencies updated
   ```bash
   npm outdated
   npm update
   ```

4. **Error Handling**: Don't expose sensitive information
   ```javascript
   try {
     // Operation
   } catch (error) {
     console.error('Internal error:', error);
     return { success: false, error: 'An error occurred' }; // Generic message
   }
   ```

5. **Secure Storage**: Use secure storage for sensitive data
   ```javascript
   // Instead of localStorage for sensitive data
   await SecureStore.setItemAsync('auth_token', token);
   ```

### Code Review Security Checklist

- [ ] Input validation for all user inputs
- [ ] Output encoding for user-generated content
- [ ] Proper authentication and authorization checks
- [ ] Secure handling of sensitive data
- [ ] No hardcoded secrets or credentials
- [ ] Proper error handling without information leakage
- [ ] Protection against common web vulnerabilities
- [ ] Secure third-party integrations

## Compliance

### Legal Compliance

UNDERGROUND complies with relevant regulations:

1. **GDPR**: For European users
   - Data minimization
   - User consent
   - Right to be forgotten

2. **CCPA**: For California users
   - Privacy disclosures
   - Opt-out rights
   - Data access rights

3. **Age Verification and KYC**
   - Age gates and content warnings
   - Optional KYC document upload for high‑risk accounts

### Industry Standards

UNDERGROUND follows industry security standards:

1. **OWASP Top 10**: Protection against common web vulnerabilities
2. **NIST Guidelines**: Following cybersecurity best practices
3. **ISO 27001**: Information security management principles

## Conclusion

Security is not a one-time effort but an ongoing process. UNDERGROUND is committed to continuously improving our security posture to protect our users and their data. This guide will be regularly updated to reflect the latest security practices and technologies.

Remember: The most secure code is code that's never written. Always question whether a feature is necessary and what security implications it might have before implementing it.
