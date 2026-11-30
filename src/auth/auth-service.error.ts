export type AuthServiceErrorCode =
  | 'USER_EXISTS'
  | 'USER_NOT_FOUND'
  | 'PASSWORD_MISMATCH'
  | 'ADMIN_REQUIRED'
  | 'ADMIN_BOOTSTRAP_NOT_CONFIGURED'
  | 'ADMIN_BOOTSTRAP_INVALID';

export class AuthServiceError extends Error {
  constructor(
    public readonly code: AuthServiceErrorCode,
    message: string,
    public readonly statusCode = 401
  ) {
    super(message);
    this.name = 'AuthServiceError';
  }
}
