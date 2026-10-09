import { IsArray, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePostDto {
  @IsString() @MaxLength(100) title!: string;
  @IsOptional() @IsString() @MaxLength(500) caption?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsOptional() @IsString() @MaxLength(60) occasion?: string;
  @IsOptional() @IsArray() @IsInt({ each: true }) productIds?: number[];
}
