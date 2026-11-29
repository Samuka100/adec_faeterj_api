import type { UserRole } from "../enum/user-role.enum.js";

export interface AuthUserData {
  _id: string;
  name?: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  token: string;
  user: AuthUserData;
}
