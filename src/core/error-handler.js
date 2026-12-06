/**
 * Operational error with an explicit error code and safe user-facing message.
 */
export class AppError extends Error {
  /**
   * @param {string} message Internal error message for logs
   * @param {object} [options]
   * @param {string} [options.code='INTERNAL_ERROR']
   * @param {string} [options.userMessage='Terjadi kesalahan pada sistem.']
   * @param {boolean} [options.isOperational=true]
   */
  constructor(message, options = {}) {
    super(message);
    this.name = 'AppError';
    this.code = options.code || 'INTERNAL_ERROR';
    this.userMessage = options.userMessage || 'Terjadi kesalahan pada sistem.';
    this.isOperational = options.isOperational ?? true;
  }
}

/**
 * Convert any error into a safe message suitable for WhatsApp replies
 * without leaking internal stack traces or secrets.
 * @param {unknown} err
 * @returns {string}
 */
export function toSafeUserMessage(err) {
  if (err instanceof AppError) {
    return err.userMessage;
  }
  return 'Terjadi kesalahan internal. Silakan coba lagi nanti.';
}

let globalsRegistered = false;

/**
 * Register process-level uncaughtException and unhandledRejection handlers once.
 * @param {object} logger
 * @param {Function} [onFatal]
 */
export function registerGlobalErrorHandlers(logger, onFatal) {
  if (globalsRegistered) return;
  globalsRegistered = true;

  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', { name: err?.name, message: err?.message });
    if (typeof onFatal === 'function') {
      onFatal(err);
    }
  });

  process.on('unhandledRejection', (reason) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    logger.error('Unhandled promise rejection', { message });
  });
}
