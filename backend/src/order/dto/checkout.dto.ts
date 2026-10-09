import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';

export class CheckoutAddressDto {
  @ApiProperty({ example: 'Vastra Customer' })
  @IsString()
  fullName!: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  phone!: string;

  @ApiProperty({ example: '12 Fashion Street' })
  @IsString()
  addressLine1!: string;

  @ApiPropertyOptional({ example: 'Near Central Mall' })
  @IsOptional()
  @IsString()
  addressLine2?: string;

  @ApiProperty({ example: 'Hyderabad' })
  @IsString()
  city!: string;

  @ApiProperty({ example: 'Telangana' })
  @IsString()
  state!: string;

  @ApiProperty({ example: '500001' })
  @IsString()
  postalCode!: string;

  @ApiPropertyOptional({ example: 'India', default: 'India' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: 'Opposite City Mall' })
  @IsOptional()
  @IsString()
  landmark?: string;
}

export class CheckoutDto {
  @ApiProperty({ type: CheckoutAddressDto })
  @ValidateNested()
  @Type(() => CheckoutAddressDto)
  shippingAddress!: CheckoutAddressDto;

  @ApiPropertyOptional({ type: CheckoutAddressDto, description: 'If omitted, billing address is the shipping address.' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutAddressDto)
  billingAddress?: CheckoutAddressDto;

  @ApiPropertyOptional({ example: [11, 12], description: 'Cart item IDs to checkout. If omitted, all cart items are checked out.' })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(1, { each: true })
  cartItemIds?: number[];
}
