import * as FileSystem from 'expo-file-system';
import { ENV } from '@/config/environment';

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

class LoggingService {
  private static instance: LoggingService;
  private logDir = FileSystem.documentDirectory + 'logs';
  private logFile = this.logDir + '/latest.log';

  private constructor() {
    this.init();
  }

  static getInstance(): LoggingService {
    if (!LoggingService.instance) {
      LoggingService.instance = new LoggingService();
    }
    return LoggingService.instance;
  }

  private async init() {
    if (!ENV.ENABLE_LOGGING) return;
    try {
      await FileSystem.makeDirectoryAsync(this.logDir, { intermediates: true });
    } catch {}
  }

  private async rotateIfNeeded() {
    if (!ENV.ENABLE_LOGGING) return;
    try {
      const info = await FileSystem.getInfoAsync(this.logFile);
      if (info.exists && info.size > 1024 * 1024) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const dest = `${this.logDir}/log-${timestamp}.log`;
        await FileSystem.moveAsync({ from: this.logFile, to: dest });
        await this.cleanupOldLogs();
      }
    } catch {}
  }

  private async cleanupOldLogs() {
    try {
      const files = await FileSystem.readDirectoryAsync(this.logDir);
      const logs = files
        .filter((f) => /^log-.*\.log$/.test(f))
        .sort();
      while (logs.length > 5) {
        const old = logs.shift();
        if (old) {
          await FileSystem.deleteAsync(`${this.logDir}/${old}`, { idempotent: true });
        }
      }
    } catch {}
  }

  private format(args: any[]): string {
    return args
      .map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))
      .join(' ');
  }

  private async write(level: LogLevel, args: any[]) {
    if (!ENV.ENABLE_LOGGING) return;
    const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${this.format(args)}\n`;
    try {
      await this.rotateIfNeeded();
      await FileSystem.writeAsStringAsync(this.logFile, line, {
        encoding: FileSystem.EncodingType.UTF8,
        append: true,
      });
    } catch {}
  }

  debug(...args: any[]) {
    if (!ENV.ENABLE_LOGGING) return;
    console.debug(...args);
    this.write('debug', args);
  }

  info(...args: any[]) {
    if (!ENV.ENABLE_LOGGING) return;
    console.info(...args);
    this.write('info', args);
  }

  warn(...args: any[]) {
    if (!ENV.ENABLE_LOGGING) return;
    console.warn(...args);
    this.write('warn', args);
  }

  error(...args: any[]) {
    if (!ENV.ENABLE_LOGGING) return;
    console.error(...args);
    this.write('error', args);
  }
}

export const loggingService = LoggingService.getInstance();
