import { localDatabase } from './localDatabase';
import { gun } from './gun';
import { StorageService } from './storage';

// Offline sync service to handle data when offline
export class OfflineSyncService {
  private static instance: OfflineSyncService;
  private isOnline: boolean = true;
  private pendingOperations: Array<{ type: string; path: string; data: any; timestamp: number }> = [];
  private syncInterval: NodeJS.Timeout | null = null;

  static getInstance(): OfflineSyncService {
    if (!OfflineSyncService.instance) {
      OfflineSyncService.instance = new OfflineSyncService();
    }
    return OfflineSyncService.instance;
  }

  async initialize(): Promise<void> {
    console.log('OfflineSync: Initializing offline sync service...');
    
    // Load pending operations from storage
    await this.loadPendingOperations();
    
    // Set up network monitoring
    this.setupNetworkMonitoring();
    
    // Start sync interval
    this.startSyncInterval();
    
    console.log('OfflineSync: Offline sync service initialized');
  }

  // Queue operation for offline sync
  async queueOperation(type: string, path: string, data: any): Promise<void> {
    const operation = {
      type,
      path,
      data,
      timestamp: Date.now(),
    };

    this.pendingOperations.push(operation);
    
    // Save to storage immediately
    await this.savePendingOperations();
    
    // Try to sync if online
    if (this.isOnline) {
      this.syncPendingOperations();
    }
    
    console.log('OfflineSync: Operation queued:', type, path);
  }

  // Sync all pending operations
  async syncPendingOperations(): Promise<void> {
    if (this.pendingOperations.length === 0) return;
    
    console.log('OfflineSync: Syncing', this.pendingOperations.length, 'pending operations');
    
    const operations = [...this.pendingOperations];
    const successfulOperations: number[] = [];
    
    for (let i = 0; i < operations.length; i++) {
      const operation = operations[i];
      
      try {
        await this.executeOperation(operation);
        successfulOperations.push(i);
        console.log('OfflineSync: Successfully synced operation:', operation.type, operation.path);
      } catch (error) {
        console.error('OfflineSync: Failed to sync operation:', operation, error);
      }
    }
    
    // Remove successful operations
    successfulOperations.reverse().forEach(index => {
      this.pendingOperations.splice(index, 1);
    });
    
    // Save updated pending operations
    await this.savePendingOperations();
    
    console.log('OfflineSync: Sync complete. Remaining operations:', this.pendingOperations.length);
  }

  // Execute a single operation
  private async executeOperation(operation: { type: string; path: string; data: any }): Promise<void> {
    const { type, path, data } = operation;
    
    switch (type) {
      case 'user_create':
      case 'user_update':
        gun.get('onx_users').get(path).put(data);
        break;
        
      case 'message_send':
        const [chatId, messageId] = path.split('.');
        gun.get('onx_chats').get(chatId).get(messageId).put(data);
        break;
        
      case 'settings_update':
        gun.get('onx_settings').get(path).put(data);
        break;
        
      default:
        console.warn('OfflineSync: Unknown operation type:', type);
    }
  }

  // Network monitoring
  private setupNetworkMonitoring(): void {
    // Monitor Gun.js connection status
    gun.on('hi', () => {
      if (!this.isOnline) {
        console.log('OfflineSync: Back online, syncing pending operations');
        this.isOnline = true;
        this.syncPendingOperations();
      }
    });

    gun.on('bye', () => {
      console.log('OfflineSync: Gone offline');
      this.isOnline = false;
    });

    // Web-specific network monitoring
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('OfflineSync: Network back online');
        this.isOnline = true;
        this.syncPendingOperations();
      });

      window.addEventListener('offline', () => {
        console.log('OfflineSync: Network offline');
        this.isOnline = false;
      });
    }
  }

  // Sync interval
  private startSyncInterval(): void {
    this.syncInterval = setInterval(() => {
      if (this.isOnline && this.pendingOperations.length > 0) {
        this.syncPendingOperations();
      }
    }, 30000); // Sync every 30 seconds
  }

  // Storage operations
  private async loadPendingOperations(): Promise<void> {
    try {
      const operations = await StorageService.get('offline_pending_operations');
      if (operations && Array.isArray(operations)) {
        this.pendingOperations = operations;
        console.log('OfflineSync: Loaded', operations.length, 'pending operations');
      }
    } catch (error) {
      console.error('OfflineSync: Error loading pending operations:', error);
    }
  }

  private async savePendingOperations(): Promise<void> {
    try {
      await StorageService.set('offline_pending_operations', this.pendingOperations);
    } catch (error) {
      console.error('OfflineSync: Error saving pending operations:', error);
    }
  }

  // Public methods for checking status
  getIsOnline(): boolean {
    return this.isOnline;
  }

  getPendingOperationsCount(): number {
    return this.pendingOperations.length;
  }

  async clearPendingOperations(): Promise<void> {
    this.pendingOperations = [];
    await this.savePendingOperations();
    console.log('OfflineSync: Cleared all pending operations');
  }

  // Cleanup
  destroy(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

export const offlineSync = OfflineSyncService.getInstance();