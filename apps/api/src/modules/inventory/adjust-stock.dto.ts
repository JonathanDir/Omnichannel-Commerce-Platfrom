import { IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from "class-validator";

export class AdjustStockDto {
  @IsInt()
  @Min(-1000000)
  delta!: number;

  @IsString()
  @Length(3, 240)
  reason!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  poolId?: string;
}

export class SetBufferDto {
  @IsInt()
  @Min(0)
  @Max(1000000)
  buffer!: number;

  @IsString()
  @Length(3, 240)
  reason!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  poolId?: string;
}
