# Generic App - Social Networking App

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

## Tech Stack

- React Native with Expo
- Expo Router for navigation
- TypeScript
- Gun.js for real-time data
- Lucide React Native for icons

## Getting Started

1. Install dependencies: npm install
2. Start the development server: npm start
3. Use Expo Go app to scan QR code or run on simulator
4. (Optional) Clear old Gun DB data (users, roles, keys, auth): `npm run clear-db`
5. (Optional) Remove any plaintext passwords from user records: `npm run sanitize-db`
6. (Optional) Disable push notifications by editing `config/features.ts`

### Web Push Notifications

When running on the web, a service worker in `public/sw.js` listens for new Gun.js notifications and displays browser alerts. The worker now registers automatically once a user logs in, so push alerts work out of the box. You can toggle push support at any time through `config/features.ts`.

To enable Web Push API delivery, define `WEB_PUSH_PUBLIC_KEY` in your environment. The key should match the VAPID public key used by your push server.


## Project Structure

- /app - Application routes and screens
- /components - Reusable UI components organized by atomic design
- /services - Business logic and data services
- /hooks - Custom React hooks
- /utils - Utility functions and constants
- /types - TypeScript type definitions