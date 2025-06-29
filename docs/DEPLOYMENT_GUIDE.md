# UNDERGROUND Deployment Guide

## Overview

This guide covers the deployment process for the UNDERGROUND application across web and mobile platforms. UNDERGROUND uses Expo's managed workflow, which simplifies the deployment process while maintaining flexibility.

## Prerequisites

Before deploying, ensure you have:

1. **Expo Account**: Create an account at [expo.dev](https://expo.dev)
2. **Expo CLI**: Install globally with `npm install -g expo-cli`
3. **EAS CLI**: Install with `npm install -g eas-cli`
4. **Expo Application Services (EAS)**: Set up with `eas build:configure`
5. **App Store / Google Play Developer Accounts**: For mobile app distribution
6. **Vercel, Netlify, or similar**: For web deployment

## Environment Setup

### Environment Variables

Create environment files for different environments:

#### .env.development
```
EXPO_PUBLIC_GUN_PEERS=https://dev-gun.underground.example.com/gun
EXPO_PUBLIC_PINATA_JWT=your_development_pinata_jwt
MATRIX_HOMESERVER=http://localhost:8008
USE_MATRIX_AUTH=true
```

#### .env.staging
```
EXPO_PUBLIC_GUN_PEERS=https://staging-gun.underground.example.com/gun
EXPO_PUBLIC_PINATA_JWT=your_staging_pinata_jwt
MATRIX_HOMESERVER=https://matrix.example.com
USE_MATRIX_AUTH=true
```


#### .env.production
```
EXPO_PUBLIC_GUN_PEERS=https://gun.underground.example.com/gun
EXPO_PUBLIC_PINATA_JWT=your_production_pinata_jwt
MATRIX_HOMESERVER=https://matrix.example.com
USE_MATRIX_AUTH=true
```

### Matrix Homeserver Setup

UNDERGROUND communicates with a Matrix homeserver for authentication and chat events.
For local development you can start a Synapse server with Docker:

```bash
docker run -it --rm -p 8008:8008 -p 8448:8448 \
  -v "$PWD/data:/data" matrixdotorg/synapse:latest generate
docker run -d --name synapse -p 8008:8008 -p 8448:8448 \
  -v "$PWD/data:/data" matrixdotorg/synapse:latest
```

Set `MATRIX_HOMESERVER=http://localhost:8008` and `USE_MATRIX_AUTH=true` in your `.env.*` files or point the variables at an existing homeserver such as `https://matrix.org`.

### Configure app.json

Update your `app.json` to include necessary configuration:

```json
{
  "expo": {
    "name": "UNDERGROUND",
    "slug": "underground-community",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "underground",
    "userInterfaceStyle": "dark",
    "splash": {
      "image": "./assets/images/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0E0D0A"
    },
    "updates": {
      "fallbackToCacheTimeout": 0,
      "url": "https://u.expo.dev/your-project-id"
    },
    "assetBundlePatterns": ["**/*"],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.yourcompany.underground"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#0E0D0A"
      },
      "package": "com.yourcompany.underground"
    },
    "web": {
      "favicon": "./assets/images/favicon.png",
      "bundler": "metro"
    },
    "extra": {
      "eas": {
        "projectId": "your-eas-project-id"
      }
    }
  }
}
```

## Web Deployment

### Building for Web

1. **Configure web output**:
   ```json
   // app.json
   {
     "expo": {
       "web": {
         "bundler": "metro"
       }
     }
   }
   ```

2. **Build the web app**:
   ```bash
   npx expo export:web
   ```
   This creates a production-ready build in the `web-build` directory.

### Deploying to Vercel

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Deploy to Vercel**:
   ```bash
   cd web-build
   vercel
   ```

3. **Configure custom domain**:
   ```bash
   vercel domains add underground.example.com
   ```

### Deploying to Netlify

1. **Install Netlify CLI**:
   ```bash
   npm install -g netlify-cli
   ```

2. **Deploy to Netlify**:
   ```bash
   cd web-build
   netlify deploy --prod
   ```

3. **Configure custom domain in Netlify dashboard**

### Configuring for Production

1. **Set up environment variables** in your hosting platform
2. **Configure CORS** for API endpoints
3. **Set up redirects** for SPA routing:

   ```
   /* /index.html 200
   ```

4. **Enable HTTPS** for secure connections

## Mobile Deployment

### EAS Build Configuration

Create an `eas.json` file:

```json
{
  "cli": {
    "version": ">= 3.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": {
      }
    },
    "preview": {
      "distribution": "internal",
      "env": {
      }
    },
    "production": {
      "env": {
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-apple-id@example.com",
        "ascAppId": "1234567890",
        "appleTeamId": "ABC123"
      },
      "android": {
        "serviceAccountKeyPath": "./path/to/service-account.json"
      }
    }
  }
}
```

### Building for iOS and Android

1. **Login to EAS**:
   ```bash
   eas login
   ```

2. **Configure the project**:
   ```bash
   eas build:configure
   ```

3. **Build for iOS**:
   ```bash
   eas build --platform ios --profile production
   ```

4. **Build for Android**:
   ```bash
   eas build --platform android --profile production
   ```

### Submitting to App Stores

1. **Submit to App Store**:
   ```bash
   eas submit --platform ios
   ```

2. **Submit to Google Play**:
   ```bash
   eas submit --platform android
   ```

### Testing Builds

1. **Create a preview build**:
   ```bash
   eas build --profile preview
   ```

2. **Share with testers**:
   ```bash
   eas build:list
   ```
   Then share the build URL with testers.

## Updates and Maintenance

### Over-the-Air Updates

UNDERGROUND uses Expo's OTA updates to deliver new features without requiring app store approval:

1. **Configure EAS Update**:
   ```bash
   eas update:configure
   ```

2. **Create an update**:
   ```bash
   eas update --branch production --message "Bug fixes and performance improvements"
   ```

3. **Roll back an update if needed**:
   ```bash
   eas update:rollback
   ```

### Monitoring

1. **Set up Expo Application Services Dashboard** for monitoring
2. **Configure error reporting** with a service of your choice
3. **Set up performance monitoring** for critical paths

## Gun.js Relay Server

For optimal performance and reliability, deploy your own Gun.js relay server:

1. **Create a simple Node.js server**:
   ```javascript
   // server.js
   const express = require('express');
   const Gun = require('gun');
   const cors = require('cors');
   
   const app = express();
   app.use(cors());
   
   app.use(Gun.serve);
   
   const server = app.listen(8765, () => {
     console.log('Gun relay server running on port 8765');
   });
   
   const gun = Gun({ web: server });
   ```

2. **Deploy to a VPS or serverless platform**:
   - Digital Ocean
   - AWS EC2
   - Heroku
   - Render

3. **Update Gun.js peers in your app**:
   ```javascript
   const peers = [
     'https://your-relay-server.example.com/gun',
     // Backup community relays
     'https://gun-manhattan.herokuapp.com/gun',
     'https://relay.peer.ooo/gun',
   ];
   
   const gun = Gun({ peers });
   ```

## Security Considerations

### SSL/TLS

Ensure all endpoints use HTTPS:

1. **Configure SSL certificates** for your domains
2. **Force HTTPS redirects** on your web server
3. **Use secure WebSocket connections** (wss://) for Gun.js

### Content Security Policy

Implement a strict CSP for web deployment:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://*.underground.example.com wss://*.underground.example.com https://gun-manhattan.herokuapp.com wss://gun-manhattan.herokuapp.com; img-src 'self' https://gateway.pinata.cloud https://images.pexels.com data:; style-src 'self' 'unsafe-inline'; script-src 'self';">
```

### API Keys and Secrets

Never expose sensitive keys in client code:

1. **Use environment variables** for configuration
2. **Create proxy endpoints** for third-party APIs
3. **Implement token rotation** for long-lived sessions

## Scaling Considerations

### Gun.js Scaling

For larger deployments:

1. **Deploy multiple relay servers** in different regions
2. **Implement sharding** for different data types
3. **Use radisk** for better persistence:
   ```javascript
   const gun = Gun({
     peers,
     radisk: true,
     localStorage: false // For server environments
   });
   ```

### Performance Optimization

1. **Implement CDN** for static assets
2. **Optimize image delivery** with responsive images
3. **Use code splitting** for faster initial load:
   ```javascript
   const ProfileScreen = lazy(() => import('./ProfileScreen'));
   ```

## Disaster Recovery

### Backup Strategy

1. **Regular data exports**:
   ```javascript
   // Export all users
   const exportUsers = async () => {
     const users = {};
     await new Promise(resolve => {
       gun.get('onx_users').map().once((userData, username) => {
         if (userData) {
           users[username] = userData;
         }
       });
       setTimeout(resolve, 5000);
     });
     
     // Save to file or cloud storage
     const blob = new Blob([JSON.stringify(users)], { type: 'application/json' });
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = `users_backup_${Date.now()}.json`;
     a.click();
   };
   ```

2. **Automated backups** on a schedule
3. **Offsite storage** for backup files

### Recovery Plan

1. **Document recovery procedures** for different scenarios
2. **Test recovery process** regularly
3. **Maintain backup relay servers** for Gun.js

## Compliance

### Privacy Regulations

Ensure compliance with:

1. **GDPR**: For European users
2. **CCPA**: For California users
3. **HIPAA**: If handling health information

### Age Verification

Implement age verification for cannabis/psychedelic content:

```javascript
const verifyAge = (birthdate) => {
  const today = new Date();
  const birth = new Date(birthdate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age >= 21; // 21+ for cannabis/psychedelic content
};
```

## Deployment Checklist

### Pre-Deployment

- [ ] Run all tests: `npm test`
- [ ] Check for linting errors: `npm run lint`
- [ ] Verify TypeScript compilation: `npm run tsc`
- [ ] Test on multiple devices and browsers
- [ ] Review app permissions
- [ ] Check bundle size: `npx expo-doctor`
- [ ] Update version numbers in app.json
- [ ] Update changelog

### Deployment

- [ ] Build for target platforms
- [ ] Run smoke tests on builds
- [ ] Deploy to staging environment first
- [ ] Verify functionality in staging
- [ ] Deploy to production
- [ ] Verify production deployment
- [ ] Tag release in version control

### Post-Deployment

- [ ] Monitor error rates
- [ ] Watch user feedback
- [ ] Check analytics for unusual patterns
- [ ] Verify Gun.js synchronization
- [ ] Test critical user flows
- [ ] Create backup of production data

## Troubleshooting Deployment Issues

### Common Deployment Errors

#### Expo Build Failures

**Problem**: Build fails on EAS Build

**Solutions**:
1. **Check build logs** for specific errors
2. **Verify app.json configuration**
3. **Check for native dependencies** that might need configuration
4. **Clear Expo cache**:
   ```bash
   expo start --clear
   ```

#### Web Build Issues

**Problem**: Web build fails or doesn't work correctly

**Solutions**:
1. **Check browser console** for errors
2. **Verify web-specific code** is properly conditioned:
   ```javascript
   if (Platform.OS === 'web') {
     // Web-specific code
   }
   ```
3. **Test with different browsers**
4. **Check for polyfills** needed for older browsers

#### App Store Rejections

**Problem**: App rejected from App Store

**Solutions**:
1. **Review rejection reason** carefully
2. **Address content policy issues** related to cannabis/psychedelics
3. **Implement age verification** if required
4. **Provide clear usage explanations** in App Store Connect
5. **Appeal if necessary** with additional information

This deployment guide provides a comprehensive overview of the process for deploying UNDERGROUND across web and mobile platforms, with special attention to the unique requirements of a cannabis and psychedelic community application.
