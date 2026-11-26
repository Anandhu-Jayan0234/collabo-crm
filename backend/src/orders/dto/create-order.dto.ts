import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested, Min, IsEmail } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Line item title is required' })
  title: string;

  @IsNumber()
  @Min(0, { message: 'Price cannot be negative' })
  price: number;

  @IsNumber()
  @Min(1, { message: 'Quantity must be at least 1' })
  quantity: number;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsString()
  variantTitle?: string;
}

export class CreateCustomerDto {
  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Customer email must be valid' })
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  lineItems: CreateOrderItemDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateCustomerDto)
  customer?: CreateCustomerDto;

  @IsOptional()
  @IsString()
  financialStatus?: 'paid' | 'pending' | 'authorized' | 'partially_paid';

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  currency?: string;
}
