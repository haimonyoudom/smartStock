const JWT_VALIDATION_ERROR_NAMES = new Set([
  'JsonWebTokenError',
  'NotBeforeError',
  'TokenExpiredError',
]);

export function isJwtValidationError(error: unknown): error is Error {
  return error instanceof Error && JWT_VALIDATION_ERROR_NAMES.has(error.name);
}
