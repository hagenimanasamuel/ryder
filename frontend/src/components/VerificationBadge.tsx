import { ShieldAlert, ShieldCheck, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DriverVerificationStatus } from '../types/api.ts';
import { StatusBadge, type BadgeTone } from './ui/StatusBadge.tsx';

interface VerificationBadgeProps {
  status: DriverVerificationStatus;
  hideIfUnverified?: boolean;
}

export function VerificationBadge({ status, hideIfUnverified = false }: VerificationBadgeProps) {
  const { t } = useTranslation('rides');

  if (hideIfUnverified && status !== 'VERIFIED') {
    return null;
  }

  let tone: BadgeTone = 'neutral';
  let Icon = ShieldAlert;
  let label = t('verification.unverified');

  if (status === 'VERIFIED') {
    tone = 'success';
    Icon = ShieldCheck;
    label = t('verification.verified');
  } else if (status === 'PENDING') {
    tone = 'warning';
    Icon = Clock;
    label = t('verification.pending');
  } else if (status === 'REJECTED') {
    tone = 'danger';
    Icon = ShieldAlert;
    label = t('verification.rejected');
  }

  return (
    <StatusBadge tone={tone}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </StatusBadge>
  );
}
