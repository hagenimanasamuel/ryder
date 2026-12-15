/** Role names used by `@Authorized(...)` on controllers. */
export const AUTH = {
  ROLE_PASSENGER: 'PASSENGER',
  ROLE_DRIVER: 'DRIVER',
  ROLE_ADMIN: 'ADMIN',
} as const;

export type AuthRole = (typeof AUTH)[keyof typeof AUTH];

/** How long a rate-limit window lasts, in milliseconds. */
export const TIME = {
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
} as const;
