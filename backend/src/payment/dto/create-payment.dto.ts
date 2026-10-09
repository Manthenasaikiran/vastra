import { IsInt, IsNumber } from 'class-validator';

export class CreatePaymentDto {
  @IsNumber()
  amount: number;

  @IsInt()
  orderId: number;
}