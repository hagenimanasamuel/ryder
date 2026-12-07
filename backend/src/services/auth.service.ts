import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/appError.js';
import { signAuthToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/auth.validator.js';

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepository.findByEmailForAuth(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.createUser({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone || null,
      role: input.role,
      preferredLocale: input.preferredLocale,
    });

    const token = signAuthToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    return { user, token };
  },

  async login(input: LoginInput) {
    const record = await userRepository.findByEmailForAuth(input.email);
    if (!record) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const passwordMatches = await verifyPassword(input.password, record.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (record.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is suspended or deactivated');
    }

    const { passwordHash: _ignored, ...safeUser } = record;
    const token = signAuthToken({
      sub: safeUser.id,
      role: safeUser.role,
      email: safeUser.email,
    });

    return { user: safeUser, token };
  },

  async getCurrentUser(userId: string) {
    const user = await userRepository.findSafeById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');
    }
    return user;
  },

  async updateProfile(userId: string, input: UpdateProfileInput) {
    return userRepository.updateProfile(userId, input);
  },
};
