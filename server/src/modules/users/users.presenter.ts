import { accessModules, roleDefaults, type AccessModule, type UserRole } from "../../constants/access.js";
import { isDemoAccount } from "./users.demo.js";

export const userDetails = { permissions: { orderBy: { module: "asc" as const } } };

type UserRecord = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  permissions: { module: string; canView: boolean }[];
};

/** The only shape of a user that may leave the API (never includes the password hash). */
export function presentUser(user: UserRecord) {
  const permissions = { ...roleDefaults[user.role as UserRole] };
  for (const permission of user.permissions) {
    if (accessModules.includes(permission.module as AccessModule)) {
      permissions[permission.module as AccessModule] = permission.canView;
    }
  }
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    permissions,
    isDemo: isDemoAccount(user.email),
  };
}

export type PublicUser = ReturnType<typeof presentUser>;
