import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
export class StyleRequestDto { @IsString() @MaxLength(80) occasion!: string; @IsOptional() @IsString() @MaxLength(500) prompt?: string; @IsOptional() @IsInt() @Min(500) budgetPaise?: number; }
