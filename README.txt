# UNDERGROUND - Social Networking App

This is a React Native Expo app built with Expo Router for social networking functionality.

## Features

- User authentication and profiles
- Real-time messaging
- Social discovery
- Admin panel
- KYC verification for vendors and high-trust users
- Reputation scoring for community interactions
- Admin workflow for reviewing KYC and adjusting reputation
- In-app and push notifications via Gun.js and Service Workers (enabled by default)
- Modern component architecture
- KYC verification with document uploads
- Reputation scoring for users and businesses
- Cross-business analytics for vendors
- Connect Delivery System with driver roles, order assignment, and real-time tracking using open source maps

## Tech Stack

- React Native with Expo
- Expo Router for navigation
- TypeScript
- Gun.js for real-time data
- Lucide React Native for icons

## Getting Started

1. Install dependencies: npm install
2. Start the development server: npm start (HMR is disabled by default)
3. Use Expo Go app to scan QR code or run on simulator
4. (Optional) Clear old Gun DB data (users, roles, keys, auth): `npm run clear-db`
5. (Optional) Remove any plaintext passwords from user records: `npm run sanitize-db`
6. (Optional) Disable push notifications by editing `config/features.ts`




## Project Structure

- /app - Application routes and screens
- /components - Reusable UI components organized by atomic design
- /services - Business logic and data services
- /hooks - Custom React hooks
- /utils - Utility functions and constants
- /types - TypeScript type definitions

## Build and Deployment

1. Copy `.env.example` to `.env.development`, `.env.staging`, or `.env.production` and update the values for your environment. The main variables are:
   - `EXPO_PUBLIC_GUN_PEERS` – comma-separated Gun peer URLs
   - `MATRIX_HOMESERVER` – base URL for a Matrix homeserver
   - `USE_MATRIX_AUTH` – set to `true` to enable Matrix authentication
   - Matrix is used for real-time chat events while Gun.js stores message metadata

2. Build the Progressive Web App:
   ```bash
   npm run build:pwa
   ```
   The optimized files will be generated in `web-build/` for deployment with Vercel or Netlify.

3. Build the Android application:
   ```bash
   npm run build:android
   ```
   This uses EAS Build to create a production APK or AAB.

Web push notifications are enabled through `public/sw.js` and require `WEB_PUSH_PUBLIC_KEY` to be defined in your `.env.*` files.

### Cache Versions

The service worker caches assets using versioned names. Update these values when
making breaking changes so old caches are cleared on activate.

- `core-cache-v2` – static application assets
- `runtime-cache-v1` – API responses stored at runtime
- `tenant-<slug>` – image cache for each tenant
