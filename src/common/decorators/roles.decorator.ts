import { SetMetadata } from '@nestjs/common';
export const ROLES = ['admin', 'manager', 'warehouse', 'measurer', 'installer'] as const;
export type Role = (typeof ROLES)[number];
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const Public = () => SetMetadata('public', true);
