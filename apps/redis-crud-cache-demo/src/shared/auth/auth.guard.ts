import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService, bearerToken } from './auth.service';
import type { User } from '../database/entities';

export interface AuthedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: User;
  sessionToken?: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = bearerToken(request.headers.authorization);
    const user = token ? await this.auth.authenticate(token) : null;
    if (!user) {
      throw new UnauthorizedException('Sign in required');
    }
    request.user = user;
    request.sessionToken = token;
    return true;
  }
}
