import type { JwtPayload } from "jsonwebtoken";
import type { UserRole } from "../../enum/user-role.enum.js";

export interface TokenPayload extends JwtPayload {
  _id: string;
  email: string;
  role?: UserRole;
}
