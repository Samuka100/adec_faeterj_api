import mongoose, { Model, Schema } from "mongoose";
import { UserRole } from "../../enum/user-role.enum.js";
import type { IUserDocument } from "../../common/interfaces/user-model.interface.js";
import { StatusRegisterEnum } from "../../enum/status-register.enum.js";

const userSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(StatusRegisterEnum),
      default: StatusRegisterEnum.ATIVO,
    },
    email: {
      type: String,
      required: [true, "E-mail é obrigatório"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Senha é obrigatória"],
      select: false, 
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.USER,
    },
  },
  { timestamps: true }
);

export const UserModel: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", userSchema);