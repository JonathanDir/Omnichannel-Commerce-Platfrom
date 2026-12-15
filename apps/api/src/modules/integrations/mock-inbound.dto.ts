import { IsString, Length } from "class-validator";

export class MockInboundDto {
  @IsString()
  @Length(2, 64)
  storeId!: string;

  @IsString()
  @Length(2, 160)
  externalConversationId!: string;

  @IsString()
  @Length(2, 160)
  externalMessageId!: string;

  @IsString()
  @Length(1, 120)
  customer!: string;

  @IsString()
  @Length(1, 2000)
  body!: string;
}
