export type AuthServiceErrorCode =
  | "USER_EXISTS"
  | "USER_NOT_FOUND"
  | "PASSWORD_MISMATCH";

export class AuthServiceError extends Error {
  constructor(
    public readonly code: AuthServiceErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}
