const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatRwf(amount: number): string {
  return `${amount.toLocaleString('en-US')} RWF`;
}

export function formatRideTime(iso: string | null): string {
  if (!iso) return 'Flexible';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Flexible';
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatRideDay(iso: string | null): string {
  if (!iso) return 'Flexible departure';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Flexible departure';
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function statusTone(status: string): 'mint' | 'amber' | 'rose' | 'sky' | 'muted' {
  switch (status) {
    case 'CONFIRMED':
    case 'COMPLETED':
    case 'ACCEPTED':
      return 'mint';
    case 'PENDING':
    case 'REQUESTED':
      return 'amber';
    case 'REJECTED':
    case 'CANCELLED':
    case 'REFUNDED':
      return 'rose';
    case 'IN_PROGRESS':
    case 'STARTED':
      return 'sky';
    default:
      return 'muted';
  }
}

export function statusLabel(status: string): string {
  return status
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
