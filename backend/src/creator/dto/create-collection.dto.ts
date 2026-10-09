import { IsArray, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCollectionDto {
  @IsString() @MaxLength(100) title!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsOptional() @IsArray() @IsInt({ each: true }) productIds?: number[];
}
