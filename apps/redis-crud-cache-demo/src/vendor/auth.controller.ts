import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService, bearerToken } from '../shared/auth/auth.service';
import { AuthGuard, type AuthedRequest } from '../shared/auth/auth.guard';
import { LoginDto } from '../shared/auth/auth.dto';

@Controller('api/v1/auth')
@ApiTags('Auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.username, dto.password);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  async logout(
    @Headers('authorization') authorization?: string,
  ): Promise<void> {
    await this.auth.logout(bearerToken(authorization));
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  me(@Req() request: AuthedRequest) {
    return { username: request.user?.username ?? '' };
  }
}
