import { IsBoolean, IsEmail, IsOptional, IsString, Length, MaxLength } from "class-validator";

export class LoginDto {
  @IsString()
  @Length(2, 64)
  workspaceSlug!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(1, 128)
  password!: string;
}

export class RegisterDto {
  @IsString()
  @Length(2, 120)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(2, 64)
  workspaceSlug!: string;

  @IsString()
  @Length(12, 128)
  password!: string;

  @IsBoolean()
  acceptedTerms!: boolean;
}

export class ForgotPasswordDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @Length(2, 64)
  workspaceSlug?: string;
}

export class ResetPasswordDto {
  @IsString()
  @Length(32, 256)
  token!: string;

  @IsString()
  @Length(12, 128)
  password!: string;
}
