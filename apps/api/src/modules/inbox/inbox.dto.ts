import { IsOptional, IsString, Length } from "class-validator";

export class InternalNoteDto {
  @IsString()
  @Length(1, 2000)
  content!: string;
}

export class ReplyTemplateDto {
  @IsString()
  @Length(2, 80)
  name!: string;

  @IsString()
  @Length(1, 2000)
  content!: string;
}

export class MarkReadDto {
  @IsOptional()
  @IsString()
  conversationId?: string;
}
