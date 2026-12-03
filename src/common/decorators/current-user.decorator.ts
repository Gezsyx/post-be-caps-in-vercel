import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../enums.js';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

// Ambil user yang sudah diverifikasi JwtAuthGuard: `@CurrentUser() user: AuthUser`
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    return context.switchToHttp().getRequest().user;
  },
);
