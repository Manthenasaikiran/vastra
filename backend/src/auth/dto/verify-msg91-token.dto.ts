import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class VerifyMsg91TokenDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[6-9]\d{9}$/, {
    message: 'Enter a valid 10-digit Indian mobile number',
  })
  mobile!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  accessToken!: string;
}
