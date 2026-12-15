import { IsIn, IsOptional, IsString, Length } from "class-validator";

export class UpdateOrderStatusDto {
  @IsString()
  @IsIn(["PAID", "PROCESSING", "SHIPPED", "CANCELLED"])
  status!: "PAID" | "PROCESSING" | "SHIPPED" | "CANCELLED";

  @IsString()
  @Length(3, 240)
  reason!: string;

  @IsOptional()
  @IsString()
  @Length(3, 128)
  trackingNumber?: string;
}
