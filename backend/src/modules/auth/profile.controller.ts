import { Authorized, Body, CurrentUser, JsonController, Patch } from 'routing-controllers';
import { authService } from './auth.service.js';
import { UpdateProfileDto } from './auth.dto.js';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { ok } from '../../utils/apiResponse.js';

@JsonController('/profile')
@Authorized()
export class ProfileController {
  @Patch('/')
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ validate: true, type: UpdateProfileDto }) body: UpdateProfileDto
  ) {
    const updated = await authService.updateProfile(user.id, body);
    return ok({ user: updated });
  }
}
