import Gun from 'gun';
import 'gun/sea';
import { Platform } from 'react-native';

// Initialize Gun with appropriate peer based on platform
const gunPeers = Platform.OS === 'web' 
  ? ['https://gun-manhattan.herokuapp.com/gun'] 
  : ['http://gun-manhattan.herokuapp.com/gun'];

// Create Gun instance with peers
export const gun = Gun({
  peers: gunPeers,
  localStorage: false, // Don't use localStorage on web
  radisk: false, // Don't use RadiskDB
});

// Export SEA separately to ensure it's loaded
export const sea = Gun.SEA;

// Ensure SEA is loaded before exporting
if (!sea) {
  console.error('Gun SEA module not loaded properly');
}

// Export a helper to check if SEA is ready
export const isSEAReady = () => !!sea;