import { IsInt, IsOptional, IsString, Length, MaxLength, Min } from "class-validator";

export class CreateReservationDto {
  @IsInt()
  @Min(1)
  quantity!: number;

  @IsString()
  @Length(1, 120)
  reference!: string;

  @IsString()
  @Length(12, 128)
  idempotencyKey!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  poolId?: string;
}

export class FinalizeReservationDto {
  @IsString()
  @Length(12, 128)
  idempotencyKey!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  reason?: string;
}
