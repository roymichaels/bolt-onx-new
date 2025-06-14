import { useState, useEffect } from 'react';
import { offlineSync } from '@/services/offlineSync';

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOperations, setPendingOperations] = useState(0);

  useEffect(() => {
    // Initialize offline sync
    offlineSync.initialize();

    // Set up status monitoring
    const checkStatus = () => {
      setIsOnline(offlineSync.getIsOnline());
      setPendingOperations(offlineSync.getPendingOperationsCount());
    };

    // Check status every 5 seconds
    const interval = setInterval(checkStatus, 5000);
    
    // Initial check
    checkStatus();

    return () => {
      clearInterval(interval);
    };
  }, []);

  const forceSync = async () => {
    await offlineSync.syncPendingOperations();
    setPendingOperations(offlineSync.getPendingOperationsCount());
  };

  const clearPending = async () => {
    await offlineSync.clearPendingOperations();
    setPendingOperations(0);
  };

  return {
    isOnline,
    pendingOperations,
    forceSync,
    clearPending,
  };
}