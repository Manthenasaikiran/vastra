import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Min } from 'class-validator';

export class CreateCartDto {
  @ApiProperty({ example: 5, description: 'Product ID' })
  @IsInt()
  @Min(1)
  productId!: number;

  @ApiPropertyOptional({ example: 23, description: 'Optional product variant ID (size/color/SKU)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  variantId?: number;

  @ApiProperty({ example: 1, minimum: 1, description: 'Quantity to add' })
  @IsInt()
  @Min(1)
  quantity!: number;
}
