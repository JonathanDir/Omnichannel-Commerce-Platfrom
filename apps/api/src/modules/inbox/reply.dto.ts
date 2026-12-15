import { IsIn, IsOptional, IsString, Length, ValidateIf } from "class-validator";

export class ReplyDto {
  @IsString()
  @Length(1, 2000)
  body!: string;

  @IsString()
  @Length(12, 128)
  idempotencyKey!: string;
}

export class ConversationStatusDto {
  @IsString()
  @IsIn(["OPEN", "PENDING", "RESOLVED"])
  status!: "OPEN" | "PENDING" | "RESOLVED";
}

export class AssigneeDto {
  @ValidateIf((value: AssigneeDto) => value.userId !== null && value.userId !== undefined)
  @IsString()
  @Length(2, 64)
  userId?: string | null;
}
