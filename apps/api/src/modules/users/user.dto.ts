import { IsBoolean, IsEmail, IsIn, IsString, Length } from "class-validator";

export const workspaceRoles = ["OWNER", "ADMIN", "MANAGER", "INVENTORY_STAFF", "CS_SUPERVISOR", "AGENT", "ANALYST", "VIEWER"] as const;
export type WorkspaceRole = (typeof workspaceRoles)[number];

export class CreateUserDto {
  @IsEmail()
  @Length(3, 254)
  email!: string;

  @IsString()
  @Length(2, 120)
  name!: string;

  @IsString()
  @Length(12, 128)
  password!: string;

  @IsIn(workspaceRoles.filter((role) => role !== "OWNER"))
  role!: Exclude<WorkspaceRole, "OWNER">;
}

export class SetUserActiveDto {
  @IsBoolean()
  active!: boolean;
}

export class SetUserApprovalDto {
  @IsIn(["APPROVED", "REJECTED"])
  status!: "APPROVED" | "REJECTED";
}

export class SetUserRoleDto {
  @IsIn(workspaceRoles)
  role!: WorkspaceRole;
}

export class UpdateUserProfileDto {
  @IsString()
  @Length(2, 120)
  name!: string;
}
