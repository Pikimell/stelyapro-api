import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from './roles.decorator';
export interface CurrentUserData {
  id: string;
  role: Role;
  email: string;
}
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserData =>
    context.switchToHttp().getRequest().user,
);
