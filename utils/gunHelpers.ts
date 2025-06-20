export interface GunAck {
  err?: string;
  ok?: boolean;
}

/**
 * Wrap a Gun put operation with a timeout and network failure handling.
 * Resolves when the ack is received or the timeout is reached.
 */
export function putWithAck(
  node: any,
  data: any,
  timeout = 1000,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        handleAckError({ err: 'timeout' });
        resolve();
      }
    }, timeout);
    node.put(data, (ack: GunAck) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      handleAckError(ack);
      if (ack && ack.err) {
        reject(new Error(ack.err));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Fetch a single value from Gun using `once` with a timeout.
 */
export function onceWithTimeout<T>(
  node: any,
  timeout = 5000,
): Promise<T | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        handleAckError({ err: 'timeout' });
        resolve(null);
      }
    }, timeout);
    node.once((data: T) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      handleAckError({});
      resolve(data);
    });
  });
}

/** Handle ack errors and mark the network offline if needed */
export function handleAckError(ack: GunAck) {
  if (ack && ack.err) {
    try {
      const { globalState } = require('@/services/globalState');
      globalState.setNetworkStatus(false);
    } catch {}
    try {
      const { loggingService } = require('@/services/logging');
      loggingService.error('Gun operation error:', ack.err);
    } catch {}
  } else {
    try {
      const { globalState } = require('@/services/globalState');
      globalState.setNetworkStatus(true);
    } catch {}
  }
}

