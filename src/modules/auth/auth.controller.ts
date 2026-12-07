import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Public, Roles, ROLES } from '../../common/decorators/roles.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/auth.dto';
@ApiTags('auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() data: LoginDto) {
    return this.auth.login(data);
  }
  @Get('me')
  @Roles(...ROLES)
  @ApiBearerAuth()
  me(@CurrentUser() user: CurrentUserData) {
    return user;
  }
}
