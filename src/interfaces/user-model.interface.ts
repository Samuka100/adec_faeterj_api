import type { Document } from "mongoose";
import type { UserRole } from "../enum/user-role.enum.js";

export interface IUser {
  name?: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface IUserDocument extends IUser, Document {
  createdAt: Date;
  updatedAt: Date;
}
