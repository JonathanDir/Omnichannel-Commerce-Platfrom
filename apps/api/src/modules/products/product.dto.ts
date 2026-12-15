import { IsOptional, IsString, Length, Matches, MaxLength, ValidateIf } from "class-validator";

export class CreateProductDto {
  @IsString()
  @Length(2, 64)
  @Matches(/^[A-Za-z0-9._-]+$/)
  masterSku!: string;

  @IsString()
  @Length(2, 160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  variant?: string;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @Length(2, 160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  variant?: string;
}

export class MapListingDto {
  @ValidateIf((value: MapListingDto) => value.productId !== null && value.productId !== undefined)
  @IsString()
  @Length(20, 64)
  productId?: string | null;
}
