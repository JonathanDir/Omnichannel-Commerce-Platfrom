import { IsEmail, IsString, Length, MaxLength } from "class-validator";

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
