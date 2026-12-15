import type { Locale, UserRole } from '@prisma/client';
import { prisma } from '../../config/database.js';

export const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
  phone: true,
  phoneVerified: true,
  preferredLocale: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  passengerProfile: {
    select: {
      id: true,
      universityOrOrg: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      notes: true,
    },
  },
  driverProfile: {
    select: {
      id: true,
      nationalIdLast4: true,
      licenseNumber: true,
      licenseExpiry: true,
      bio: true,
      languagesSpoken: true,
      verificationStatus: true,
      verifiedAt: true,
    },
  },
} as const;

export const userRepository = {
  findByEmailForAuth(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: {
        ...safeUserSelect,
        passwordHash: true,
      },
    });
  },

  /** Finds a passenger record created by an earlier no-account booking. */
  findGuestByPhone(phone: string) {
    return prisma.user.findFirst({
      where: {
        phone,
        role: 'PASSENGER',
        email: { endsWith: '@guest.ryder.local' },
      },
      select: safeUserSelect,
      orderBy: { createdAt: 'desc' },
    });
  },

  findSafeById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    });
  },

  findByIdForAuth(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        ...safeUserSelect,
        passwordHash: true,
      },
    });
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: safeUserSelect,
    });
  },

  createUser(input: {
    email: string;
    passwordHash: string;
    fullName: string;
    avatarUrl?: string | null;
    phone?: string | null;
    role: UserRole;
    preferredLocale: Locale;
  }) {
    return prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash,
        fullName: input.fullName,
        avatarUrl: input.avatarUrl || null,
        phone: input.phone || null,
        role: input.role,
        preferredLocale: input.preferredLocale,
        ...(input.role === 'PASSENGER'
          ? {
              passengerProfile: {
                create: {},
              },
            }
          : {}),
      },
      select: safeUserSelect,
    });
  },

  updateGoogleProfile(
    userId: string,
    data: { fullName?: string; avatarUrl?: string | null }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
      },
      select: safeUserSelect,
    });
  },

  upgradeGuestAccount(userId: string, data: { email: string; fullName: string }) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        email: data.email,
        fullName: data.fullName,
      },
      select: safeUserSelect,
    });
  },

  async updateProfile(
    userId: string,
    data: {
      fullName?: string;
      phone?: string | null;
      preferredLocale?: Locale;
      universityOrOrg?: string | null;
      emergencyContactName?: string | null;
      emergencyContactPhone?: string | null;
      notes?: string | null;
    }
  ) {
    const hasPassengerFields =
      data.universityOrOrg !== undefined ||
      data.emergencyContactName !== undefined ||
      data.emergencyContactPhone !== undefined ||
      data.notes !== undefined;

    return prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
        ...(data.preferredLocale !== undefined ? { preferredLocale: data.preferredLocale } : {}),
        ...(hasPassengerFields
          ? {
              passengerProfile: {
                upsert: {
                  create: {
                    universityOrOrg: data.universityOrOrg ?? null,
                    emergencyContactName: data.emergencyContactName ?? null,
                    emergencyContactPhone: data.emergencyContactPhone || null,
                    notes: data.notes ?? null,
                  },
                  update: {
                    ...(data.universityOrOrg !== undefined
                      ? { universityOrOrg: data.universityOrOrg }
                      : {}),
                    ...(data.emergencyContactName !== undefined
                      ? { emergencyContactName: data.emergencyContactName }
                      : {}),
                    ...(data.emergencyContactPhone !== undefined
                      ? { emergencyContactPhone: data.emergencyContactPhone || null }
                      : {}),
                    ...(data.notes !== undefined ? { notes: data.notes } : {}),
                  },
                },
              },
            }
          : {}),
      },
      select: safeUserSelect,
    });
  },
};
