# Generic App - Social Networking App

This is a React Native Expo app built with Expo Router for social networking functionality.

## Features

- User authentication and profiles
- Real-time messaging
- Social discovery
- Admin panel
- In-app and push notifications via Gun.js and Service Workers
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

### Web Push Notifications

When running on the web, a service worker in `public/sw.js` listens for new Gun.js notifications and displays browser alerts. The service worker is registered automatically when a user is logged in.


## Project Structure

- /app - Application routes and screens
- /components - Reusable UI components organized by atomic design
- /services - Business logic and data services
- /hooks - Custom React hooks
- /utils - Utility functions and constants
- /types - TypeScript type definitions