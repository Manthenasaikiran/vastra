import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';

// =====================================================
// ORDER ITEM DTO
// =====================================================

export class CreateOrderItemDto {
  @IsInt()
  @Min(1)
  productId: number;

  @IsInt()
  @Min(1)
  quantity: number;
}

// =====================================================
// CREATE ORDER DTO
// =====================================================

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  userId: number;

  /*
   * totalAmount is kept optional.
   *
   * The backend will calculate the actual amount
   * from the product prices.
   */

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalAmount?: number;

  /*
   * New orders automatically become PENDING
   * if status is not supplied.
   */

  @IsOptional()
  @IsString()
  status?: string;

  /*
   * Products purchased in this order.
   */

  @IsArray()
  @ValidateNested({
    each: true,
  })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];
}