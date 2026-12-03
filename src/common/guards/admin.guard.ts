import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { UserRole } from '../enums.js';
import type { AuthUser } from '../decorators/current-user.decorator.js';

// Dipakai bareng JwtAuthGuard (yang sudah global). JwtAuthGuard mengisi req.user,
// AdminGuard tinggal cek role. Pasang per-controller: @UseGuards(AdminGuard).
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest().user as AuthUser | undefined;
    if (user?.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Hanya admin yang dapat mengakses endpoint ini');
    }
    return true;
  }
}
