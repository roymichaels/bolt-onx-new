import { ENV } from '@/config/environment';
import { LogLevel, LOG_LEVEL_ORDER } from '@/services/logging/LogLevels';

class Logger {
  private static instance: Logger;
  private logLevel: LogLevel = ENV.DEBUG_MODE ? LogLevel.DEBUG : LogLevel.INFO;

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setLogLevel(level: LogLevel) {
    this.logLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    return (
      ENV.ENABLE_LOGGING &&
      LOG_LEVEL_ORDER[level] >= LOG_LEVEL_ORDER[this.logLevel]
    );
  }

  private formatMessage(level: string, tag: string, message: string, ...args: any[]): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] ${level} ${tag}: ${message}`;
  }

  debug(tag: string, message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(this.formatMessage('DEBUG', tag, message), ...args);
    }
  }

  info(tag: string, message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(this.formatMessage('INFO', tag, message), ...args);
    }
  }

  warn(tag: string, message: string, ...args: any[]) {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage('WARN', tag, message), ...args);
    }
  }

  error(tag: string, message: string, error?: Error, ...args: any[]) {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(this.formatMessage('ERROR', tag, message), error, ...args);
    }
  }
}

export const logger = Logger.getInstance();

// Convenience functions
export const logDebug = (tag: string, message: string, ...args: any[]) => 
  logger.debug(tag, message, ...args);

export const logInfo = (tag: string, message: string, ...args: any[]) => 
  logger.info(tag, message, ...args);

export const logWarn = (tag: string, message: string, ...args: any[]) => 
  logger.warn(tag, message, ...args);

export const logError = (tag: string, message: string, error?: Error, ...args: any[]) => 
  logger.error(tag, message, error, ...args);