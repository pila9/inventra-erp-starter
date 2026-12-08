import {
  accessModules,
  roleDefaults,
  type Permissions,
  type UserRole,
  type UserStatus,
} from "../../constants/access.js";
import { isEmail, isOneOf, isRecord, isValidPassword, type Parsed } from "../../lib/validation.js";

export type UserAccountInput = {
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  permissions: Permissions;
  password: string | null;
};

const roles = ["ADMIN", "MANAGER", "STAFF"] as const;
const statuses = ["ACTIVE", "INVITED", "DISABLED"] as const;

export function parseUserAccount(value: unknown, requirePassword = false): Parsed<UserAccountInput> {
  if (!isRecord(value)) return "A user account object is required.";
  const { fullName, email, role, status, password } = value;
  if (typeof fullName !== "string" || !fullName.trim()) return "Full name is required.";
  if (fullName.trim().length > 120) return "Full name must be 120 characters or fewer.";
  if (typeof email !== "string" || !email.trim()) return "Email address is required.";
  const cleanEmail = email.trim().toLowerCase();
  if (!isEmail(cleanEmail)) return "Enter a valid email address.";
  if (!isOneOf(roles, role)) return "Role must be Admin, Manager, or Staff.";
  const normalizedStatus = status ?? "ACTIVE";
  if (!isOneOf(statuses, normalizedStatus)) return "Status must be Active, Invited, or Disabled.";
  if (requirePassword && typeof password !== "string") return "Set an initial password for this user.";
  if (password !== undefined && password !== "" && !isValidPassword(password)) {
    return "Password must be between 12 and 128 characters.";
  }

  const permissions = { ...roleDefaults[role] };
  if (value.permissions !== undefined) {
    if (!isRecord(value.permissions)) return "Module permissions must be an object.";
    for (const [module, canView] of Object.entries(value.permissions)) {
      if (!isOneOf(accessModules, module)) return `Unknown permission module: ${module}.`;
      if (typeof canView !== "boolean") return `Permission for ${module} must be true or false.`;
      permissions[module] = canView;
    }
  }
  if (role !== "ADMIN" && permissions.USER_ACCESS) {
    return "Only administrator accounts can access User Access.";
  }
  return {
    fullName: fullName.trim(),
    email: cleanEmail,
    role,
    status: normalizedStatus,
    permissions,
    password: typeof password === "string" && password ? password : null,
  };
}
