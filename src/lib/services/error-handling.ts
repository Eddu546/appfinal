export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  CRITICAL = 4,
}

export enum ErrorType {
  API_ERROR = 'API_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  CACHE_ERROR = 'CACHE_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  BUSINESS_LOGIC_ERROR = 'BUSINESS_LOGIC_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  message: string;
  errorType?: ErrorType;
  stackTrace?: string;
  metadata?: Record<string, any>;
  userId?: string;
  requestId?: string;
}

export interface ErrorContext {
  component?: string;
  action?: string;
  parameters?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  requestId?: string;
}

export class AppError extends Error {
  public readonly type: ErrorType;
  public readonly context?: ErrorContext;
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    type: ErrorType = ErrorType.UNKNOWN_ERROR,
    context?: ErrorContext,
    isRetryable: boolean = false
  ) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.context = context;
    this.isRetryable = isRetryable;
  }
}

export class LoggingService {
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;
  private logLevel: LogLevel = LogLevel.INFO;

  constructor(logLevel: LogLevel = LogLevel.INFO) {
    this.logLevel = logLevel;
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    errorType?: ErrorType,
    stackTrace?: string,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): LogEntry {
    return {
      timestamp: new Date(),
      level,
      message,
      errorType,
      stackTrace,
      metadata,
      userId,
      requestId,
    };
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private addLog(entry: LogEntry): void {
    this.logs.push(entry);
    
    // Keep only the most recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Log to console for development
    if (process.env.NODE_ENV === 'development') {
      const logMethod = this.getConsoleMethod(entry.level);
      logMethod(
        `[${entry.timestamp.toISOString()}] ${LogLevel[entry.level]}: ${entry.message}`,
        entry.metadata || '',
        entry.stackTrace || ''
      );
    }

    // TODO: Send to external logging service (e.g., Sentry, LogRocket, etc.)
    this.sendToExternalService(entry);
  }

  private getConsoleMethod(level: LogLevel): Console['log'] {
    switch (level) {
      case LogLevel.DEBUG:
        return console.debug;
      case LogLevel.INFO:
        return console.info;
      case LogLevel.WARN:
        return console.warn;
      case LogLevel.ERROR:
        return console.error;
      case LogLevel.CRITICAL:
        return console.error;
      default:
        return console.log;
    }
  }

  private async sendToExternalService(entry: LogEntry): Promise<void> {
    // Placeholder for sending to external logging services
    // In a real implementation, this would send to services like:
    // - Sentry for error tracking
    // - LogRocket for session replay
    // - DataDog for metrics and logs
    // - Custom logging API
    
    if (entry.level >= LogLevel.ERROR) {
      // Send to error tracking service
      try {
        // Example: await Sentry.captureException(entry);
      } catch (error) {
        console.error('Failed to send log to external service:', error);
      }
    }
  }

  debug(
    message: string,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return;
    
    const entry = this.createLogEntry(
      LogLevel.DEBUG,
      message,
      undefined,
      undefined,
      metadata,
      userId,
      requestId
    );
    this.addLog(entry);
  }

  info(
    message: string,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): void {
    if (!this.shouldLog(LogLevel.INFO)) return;
    
    const entry = this.createLogEntry(
      LogLevel.INFO,
      message,
      undefined,
      undefined,
      metadata,
      userId,
      requestId
    );
    this.addLog(entry);
  }

  warn(
    message: string,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): void {
    if (!this.shouldLog(LogLevel.WARN)) return;
    
    const entry = this.createLogEntry(
      LogLevel.WARN,
      message,
      undefined,
      undefined,
      metadata,
      userId,
      requestId
    );
    this.addLog(entry);
  }

  error(
    message: string,
    error?: Error | AppError,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): void {
    if (!this.shouldLog(LogLevel.ERROR)) return;
    
    const stackTrace = error?.stack;
    const errorType = error instanceof AppError ? error.type : ErrorType.UNKNOWN_ERROR;
    
    const entry = this.createLogEntry(
      LogLevel.ERROR,
      message,
      errorType,
      stackTrace,
      metadata,
      userId,
      requestId
    );
    this.addLog(entry);
  }

  critical(
    message: string,
    error?: Error | AppError,
    metadata?: Record<string, any>,
    userId?: string,
    requestId?: string
  ): void {
    if (!this.shouldLog(LogLevel.CRITICAL)) return;
    
    const stackTrace = error?.stack;
    const errorType = error instanceof AppError ? error.type : ErrorType.UNKNOWN_ERROR;
    
    const entry = this.createLogEntry(
      LogLevel.CRITICAL,
      message,
      errorType,
      stackTrace,
      metadata,
      userId,
      requestId
    );
    this.addLog(entry);

    // For critical errors, you might want to send alerts
    this.sendAlert(entry);
  }

  private async sendAlert(entry: LogEntry): Promise<void> {
    // Placeholder for sending alerts (e.g., email, Slack, SMS)
    try {
      // Example: Send to Slack channel
      // Example: Send email to administrators
      // Example: Create incident in monitoring system
      
      console.log('🚨 CRITICAL ALERT:', entry.message);
    } catch (error) {
      console.error('Failed to send alert:', error);
    }
  }

  getLogs(level?: LogLevel, limit?: number): LogEntry[] {
    let filteredLogs = this.logs;
    
    if (level !== undefined) {
      filteredLogs = filteredLogs.filter(log => log.level >= level);
    }
    
    if (limit !== undefined) {
      filteredLogs = filteredLogs.slice(-limit);
    }
    
    return filteredLogs;
  }

  clearLogs(): void {
    this.logs = [];
  }

  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }
}

export class ErrorHandler {
  private loggingService: LoggingService;

  constructor(loggingService: LoggingService) {
    this.loggingService = loggingService;
  }

  handleError(error: Error | AppError, context?: ErrorContext): AppError {
    const appError = error instanceof AppError 
      ? error 
      : new AppError(error.message, ErrorType.UNKNOWN_ERROR, context);

    // Log the error
    this.loggingService.error(
      `Error occurred: ${error.message}`,
      error,
      {
        errorType: appError.type,
        context: appError.context,
        isRetryable: appError.isRetryable,
        ...context,
      },
      context?.userId,
      context?.requestId
    );

    // Send to error tracking service
    this.trackError(appError, context);

    return appError;
  }

  handleApiError(
    error: any,
    endpoint: string,
    context?: ErrorContext
  ): AppError {
    const appError = new AppError(
      `API Error: ${error.message || 'Unknown API error'}`,
      ErrorType.API_ERROR,
      {
        ...context,
        component: 'API',
        action: endpoint,
        parameters: { endpoint, ...context?.parameters },
      },
      this.isRetryableError(error)
    );

    this.loggingService.error(
      `API Error at ${endpoint}: ${error.message}`,
      error,
      {
        endpoint,
        status: error.status,
        response: error.response,
        ...context?.parameters,
      },
      context?.userId,
      context?.requestId
    );

    return appError;
  }

  handleDatabaseError(
    error: any,
    operation: string,
    context?: ErrorContext
  ): AppError {
    const appError = new AppError(
      `Database Error: ${error.message || 'Unknown database error'}`,
      ErrorType.DATABASE_ERROR,
      {
        ...context,
        component: 'Database',
        action: operation,
        parameters: { operation, ...context?.parameters },
      },
      this.isRetryableDatabaseError(error)
    );

    this.loggingService.error(
      `Database Error during ${operation}: ${error.message}`,
      error,
      {
        operation,
        table: error.table,
        constraint: error.constraint,
        ...context?.parameters,
      },
      context?.userId,
      context?.requestId
    );

    return appError;
  }

  handleValidationError(
    message: string,
    field: string,
    value: any,
    context?: ErrorContext
  ): AppError {
    const appError = new AppError(
      `Validation Error: ${message}`,
      ErrorType.VALIDATION_ERROR,
      {
        ...context,
        component: 'Validation',
        action: 'validate',
        parameters: { field, value, ...context?.parameters },
      },
      false // Validation errors are typically not retryable
    );

    this.loggingService.warn(
      `Validation Error for field ${field}: ${message}`,
      undefined,
      {
        field,
        value,
        ...context?.parameters,
      },
      context?.userId,
      context?.requestId
    );

    return appError;
  }

  private trackError(error: AppError, context?: ErrorContext): void {
    // Placeholder for error tracking
    // In a real implementation, this would send to services like Sentry
    try {
      // Example: Sentry.captureException(error);
      // Example: trackErrorInAnalytics(error);
    } catch (trackingError) {
      this.loggingService.error(
        'Failed to track error',
        trackingError,
        { originalError: error.message }
      );
    }
  }

  private isRetryableError(error: any): boolean {
    // Determine if an API error is retryable
    const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
    return retryableStatusCodes.includes(error.status);
  }

  private isRetryableDatabaseError(error: any): boolean {
    // Determine if a database error is retryable
    const retryableCodes = ['ETIMEDOUT', 'ECONNRESET', 'EREADONLY'];
    return retryableCodes.includes(error.code);
  }

  async withErrorHandling<T>(
    fn: () => Promise<T>,
    context?: ErrorContext,
    maxRetries: number = 3
  ): Promise<T> {
    let lastError: AppError;
    let attempt = 0;

    while (attempt <= maxRetries) {
      try {
        return await fn();
      } catch (error) {
        lastError = this.handleError(error, context);
        
        if (!lastError.isRetryable || attempt === maxRetries) {
          throw lastError;
        }

        attempt++;
        
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        
        this.loggingService.info(
          `Retrying operation (attempt ${attempt + 1}/${maxRetries})`,
          { error: lastError.message, delay },
          context?.userId,
          context?.requestId
        );
      }
    }

    throw lastError!;
  }
}

// Create singleton instances
export const loggingService = new LoggingService(LogLevel.INFO);
export const errorHandler = new ErrorHandler(loggingService);

// Utility functions for common error scenarios
export const createApiError = (
  message: string,
  endpoint: string,
  context?: ErrorContext
): AppError => {
  return errorHandler.handleApiError(new Error(message), endpoint, context);
};

export const createDatabaseError = (
  message: string,
  operation: string,
  context?: ErrorContext
): AppError => {
  return errorHandler.handleDatabaseError(new Error(message), operation, context);
};

export const createValidationError = (
  message: string,
  field: string,
  value: any,
  context?: ErrorContext
): AppError => {
  return errorHandler.handleValidationError(message, field, value, context);
};

// Higher-order function for error handling
export function withErrorHandling<T>(
  fn: () => Promise<T>,
  context?: ErrorContext,
  maxRetries?: number
): () => Promise<T> {
  return () => errorHandler.withErrorHandling(fn, context, maxRetries);
}

// Decorator for class methods
export function errorHandling(context?: ErrorContext, maxRetries?: number) {
  return function (
    target: any,
    propertyName: string,
    descriptor: TypedPropertyDescriptor<(...args: any[]) => Promise<any>>
  ) {
    const method = descriptor.value!;

    descriptor.value = async function (...args: any[]): Promise<any> {
      return errorHandler.withErrorHandling(
        () => method.apply(this, args),
        {
          ...context,
          component: target.constructor.name,
          action: propertyName,
          parameters: { args },
        },
        maxRetries
      );
    };
  };
}