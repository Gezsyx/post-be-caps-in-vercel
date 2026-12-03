import { IsNotEmpty, IsString } from 'class-validator';

// Body untuk POST /auth/google: ID token yang didapat app dari Google Sign-In
export class GoogleLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'idToken wajib diisi' })
  idToken: string;
}
