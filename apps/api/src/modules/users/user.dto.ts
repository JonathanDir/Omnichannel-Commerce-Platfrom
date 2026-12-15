import { IsBoolean, IsEmail, IsIn, IsString, Length } from "class-validator";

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

  @IsIn(["ADMIN", "MANAGER", "INVENTORY_STAFF", "CS_SUPERVISOR", "AGENT", "ANALYST", "VIEWER"])
  role!: "ADMIN" | "MANAGER" | "INVENTORY_STAFF" | "CS_SUPERVISOR" | "AGENT" | "ANALYST" | "VIEWER";
}

export class SetUserActiveDto {
  @IsBoolean()
  active!: boolean;
}
