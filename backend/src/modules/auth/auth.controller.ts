import type { Request, Response } from 'express';
import type { Locale, UserRole } from '@prisma/client';
import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Post,
  QueryParam,
  Req,
  Res,
} from 'routing-controllers';
import { env } from '../../config/env.js';
import {
  authService,
  getPrimaryFrontendUrl,
  resolveGoogleRedirectUri,
} from './auth.service.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { sessionCookieOptions } from '../../utils/sessionCookie.js';
import { buildPasswordResetUrl } from '../../utils/passwordReset.js';
import { created, ok } from '../../utils/apiResponse.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './auth.dto.js';

@JsonController('/auth')
export class AuthController {
  @Post('/register')
  async register(@Body({ validate: true, type: RegisterDto }) body: RegisterDto, @Req() req: Request) {
    const result = await authService.register(body);
    req.res?.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
    return created({ user: result.user, token: result.token });
  }

  @Post('/login')
  async login(@Body({ validate: true, type: LoginDto }) body: LoginDto, @Req() req: Request) {
    const result = await authService.login(body);
    req.res?.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
    return ok({ user: result.user, token: result.token });
  }

  /**
   * Login for the mobile app. React Native cannot keep the httpOnly session
   * cookie, so the same token is returned in the body and sent back as a
   * Bearer token. The web client keeps using cookie sessions.
   */
  @Post('/mobile/login')
  async mobileLogin(@Body({ validate: true, type: LoginDto }) body: LoginDto) {
    const result = await authService.login(body);
    return ok({ user: result.user, token: result.token });
  }

  @Post('/logout')
  logout(@Req() req: Request) {
    const { maxAge: _maxAge, ...clearOpts } = sessionCookieOptions();
    req.res?.clearCookie(env.COOKIE_NAME, clearOpts);
    return ok({ loggedOut: true });
  }

  @Authorized()
  @Get('/me')
  async me(@CurrentUser() user: AuthenticatedUser) {
    const currentUser = await authService.getCurrentUser(user.id);
    return ok({ user: currentUser });
  }

  @Post('/forgot-password')
  async forgotPassword(@Body({ validate: true, type: ForgotPasswordDto }) body: ForgotPasswordDto) {
    const token = await authService.requestPasswordReset(body);

    // Same answer for unknown emails so accounts cannot be enumerated.
    if (!token) return ok({ requested: true });

    const resetUrl = buildPasswordResetUrl(token);
    if (env.NODE_ENV !== 'production') {
      return ok({ requested: true, resetToken: token, resetUrl });
    }

    // Email delivery is not configured yet; operators can forward the link from the logs.
    console.info(`[auth] Password reset link for ${body.email}: ${resetUrl}`);
    return ok({ requested: true });
  }

  @Post('/reset-password')
  async resetPassword(@Body({ validate: true, type: ResetPasswordDto }) body: ResetPasswordDto) {
    return ok(await authService.resetPassword(body));
  }

  @Get('/google')
  googleStart(
    @Req() req: Request,
    @Res() res: Response,
    @QueryParam('from') from?: string,
    @QueryParam('role') roleParam?: string,
    @QueryParam('locale') localeParam?: string
  ) {
    const frontendUrl = getPrimaryFrontendUrl();
    const source = from === 'register' ? 'register' : 'login';
    const role: UserRole = roleParam === 'DRIVER' ? 'DRIVER' : 'PASSENGER';
    const locale: Locale =
      localeParam && ['en', 'rw', 'ar'].includes(localeParam) ? (localeParam as Locale) : 'en';
    const redirectUri = resolveGoogleRedirectUri(req.protocol, req.get('host'));

    const authUrl = authService.getGoogleAuthUrl({
      role,
      preferredLocale: locale,
      from: source,
      redirectUri,
    });

    if (!authUrl) {
      res.redirect(`${frontendUrl}/${source}?error=google_not_configured`);
      return res;
    }

    res.redirect(authUrl);
    return res;
  }

  @Get('/google/callback')
  async googleCallback(
    @Req() req: Request,
    @Res() res: Response,
    @QueryParam('code') code?: string,
    @QueryParam('state') state?: string,
    @QueryParam('error') errorParam?: string
  ) {
    const frontendUrl = getPrimaryFrontendUrl();

    if (errorParam) {
      res.redirect(`${frontendUrl}/login?error=google_cancelled`);
      return res;
    }

    if (!code) {
      res.redirect(`${frontendUrl}/login?error=google_failed`);
      return res;
    }

    try {
      const redirectUri = resolveGoogleRedirectUri(req.protocol, req.get('host'));
      const result = await authService.handleGoogleCallback({ code, state, redirectUri });
      res.cookie(env.COOKIE_NAME, result.token, sessionCookieOptions());
      res.redirect(
        `${frontendUrl}/auth/google/callback?status=success#token=${encodeURIComponent(result.token)}`
      );
    } catch {
      res.redirect(`${frontendUrl}/login?error=google_failed`);
    }
    return res;
  }
}
