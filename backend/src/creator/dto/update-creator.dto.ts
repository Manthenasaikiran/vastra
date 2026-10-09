import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCreatorDto {
  @IsOptional() @IsString() @MaxLength(60) handle?: string;
  @IsOptional() @IsString() @MaxLength(300) bio?: string;
  @IsOptional() @IsString() @MaxLength(80) niche?: string;
}
