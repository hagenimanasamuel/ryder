import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  adminService,
  type AdminDriverProfileRow,
  type AdminOverview,
  type AdminUserRow,
} from '../services/adminService.ts';
import type { Booking, Journey, UserReport, Vehicle } from '../types/api.ts';
import type { AppLocale } from '../i18n/index.ts';
import { useRealtime } from '../context/RealtimeContext.tsx';
import { ApiError } from '../services/apiClient.ts';
import { formatKigaliDateTime, formatRwf } from '../utils/format.ts';
import { VerificationBadge } from '../components/VerificationBadge.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { Button } from '../components/ui/Button.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';

type AdminTab = 'users' | 'verifications' | 'vehicles' | 'journeys' | 'bookings' | 'reports';

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'driver', 'bookings', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { lastEventTick } = useRealtime();

  const [tab, setTab] = useState<AdminTab>('verifications');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [verifications, setVerifications] = useState<AdminDriverProfileRow[]>([]);
  const [vehicles, setVehicles] = useState<
    Array<Vehicle & { driverProfile: { user: { fullName: string; email: string } } }>
  >([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [ov, u, ver, veh, jrn, bkg, rep] = await Promise.all([
        adminService.getOverview(),
        adminService.listUsers(),
        adminService.listVerifications(),
        adminService.listVehicles(),
        adminService.listJourneys(),
        adminService.listBookings(),
        adminService.listReports(),
      ]);
      setOverview(ov);
      setUsers(u);
      setVerifications(ver);
      setVehicles(veh);
      setJourneys(jrn);
      setBookings(bkg);
      setReports(rep);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('common:errors.generic'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData, lastEventTick]);

  const tabs: Array<{ key: AdminTab; count?: number }> = [
    { key: 'verifications', count: overview?.pendingVerificationsCount },
    { key: 'users', count: overview?.usersCount },
    { key: 'vehicles', count: vehicles.length },
    { key: 'journeys', count: overview?.scheduledJourneysCount },
    { key: 'bookings', count: overview?.bookingsCount },
    { key: 'reports', count: overview?.openReportsCount },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold">{t('admin:dashboard.title')}</h1>
        <p className="text-sm text-[var(--color-muted)]">{t('admin:dashboard.subtitle')}</p>
      </div>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {overview ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="ryder-surface p-4">
            <div className="text-xs text-[var(--color-muted)]">
              {t('admin:dashboard.usersCount')}
            </div>
            <div className="text-2xl font-semibold mt-1">{overview.usersCount}</div>
          </div>
          <div className="ryder-surface p-4">
            <div className="text-xs text-[var(--color-muted)]">
              {t('admin:dashboard.pendingDriversCount')}
            </div>
            <div className="text-2xl font-semibold mt-1">{overview.pendingVerificationsCount}</div>
          </div>
          <div className="ryder-surface p-4">
            <div className="text-xs text-[var(--color-muted)]">
              {t('admin:dashboard.activeJourneysCount')}
            </div>
            <div className="text-2xl font-semibold mt-1">{overview.scheduledJourneysCount}</div>
          </div>
          <div className="ryder-surface p-4">
            <div className="text-xs text-[var(--color-muted)]">
              {t('admin:dashboard.openReportsCount')}
            </div>
            <div className="text-2xl font-semibold mt-1">{overview.openReportsCount}</div>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3">
        {tabs.map((item) => (
          <Button
            key={item.key}
            size="sm"
            variant={tab === item.key ? 'primary' : 'secondary'}
            onClick={() => setTab(item.key)}
          >
            <span>{t(`admin:nav.${item.key}`)}</span>
            {item.count !== undefined && item.count > 0 ? (
              <span
                className={`px-1.5 py-0.5 text-[11px] rounded-full ${
                  tab === item.key
                    ? 'bg-white text-[var(--color-brand)]'
                    : 'bg-[var(--color-brand)] text-white'
                }`}
              >
                {item.count}
              </span>
            ) : null}
          </Button>
        ))}
      </div>

      {tab === 'verifications' ? (
        <section className="flex flex-col gap-3 ryder-animate-in">
          {verifications.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">{t('admin:verifications.empty')}</p>
          ) : (
            verifications.map((dp) => (
              <div key={dp.id} className="ryder-panel p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{dp.user.fullName}</span>{' '}
                    <span className="text-xs text-[var(--color-muted)]">({dp.user.email})</span>
                  </div>
                  <VerificationBadge status={dp.verificationStatus} />
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {t('admin:verifications.license')}: {dp.licenseNumber} |{' '}
                  {dp.licenseExpiry.slice(0, 10)} | Vehicles: {dp.vehicles.length}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    className="ryder-input flex-1"
                    placeholder={t('admin:verifications.reviewNotes')}
                    value={reviewNotes[dp.id] ?? ''}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({ ...prev, [dp.id]: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    onClick={async () => {
                      await adminService.reviewVerification(dp.id, 'APPROVE', reviewNotes[dp.id]);
                      await loadData();
                    }}
                  >
                    {t('admin:verifications.approve')}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await adminService.reviewVerification(dp.id, 'REJECT', reviewNotes[dp.id]);
                      await loadData();
                    }}
                  >
                    {t('admin:verifications.reject')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {tab === 'users' ? (
        <section className="ryder-panel overflow-x-auto ryder-animate-in">
          <table className="w-full text-sm text-start">
            <thead className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-xs text-[var(--color-muted)]">
              <tr>
                <th className="p-3 text-start">{t('admin:nav.users')}</th>
                <th className="p-3 text-start">{t('admin:users.role')}</th>
                <th className="p-3 text-start">{t('admin:users.status')}</th>
                <th className="p-3 text-end">{t('common:actions.edit')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[var(--color-border)]">
                  <td className="p-3">
                    <div className="font-medium">{u.fullName}</div>
                    <div className="text-xs text-[var(--color-muted)]">{u.email}</div>
                  </td>
                  <td className="p-3">{u.role}</td>
                  <td className="p-3">
                    <StatusBadge tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
                      {u.status}
                    </StatusBadge>
                  </td>
                  <td className="p-3 text-end">
                    <div className="inline-flex gap-2">
                      {u.status !== 'ACTIVE' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            await adminService.updateUserStatus(u.id, 'ACTIVE');
                            await loadData();
                          }}
                        >
                          {t('admin:users.activate')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={async () => {
                            await adminService.updateUserStatus(u.id, 'SUSPENDED');
                            await loadData();
                          }}
                        >
                          {t('admin:users.suspend')}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === 'vehicles' ? (
        <section className="ryder-panel overflow-x-auto ryder-animate-in">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-surface)] border-b border-[var(--color-border)] text-xs text-[var(--color-muted)]">
              <tr>
                <th className="p-3 text-start">{t('admin:nav.vehicles')}</th>
                <th className="p-3 text-start">{t('driver:vehicles.plateNumber')}</th>
                <th className="p-3 text-start">{t('driver:requests.passenger')}</th>
                <th className="p-3 text-start">{t('driver:vehicles.seatCapacity')}</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} className="border-b border-[var(--color-border)]">
                  <td className="p-3">
                    {v.make} {v.model} ({v.year}, {v.color})
                  </td>
                  <td className="p-3 font-mono">{v.plateNumber}</td>
                  <td className="p-3">{v.driverProfile.user.fullName}</td>
                  <td className="p-3">{v.seatCapacity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === 'journeys' ? (
        <section className="flex flex-col gap-3 ryder-animate-in">
          {journeys.map((j) => (
            <div
              key={j.id}
              className="ryder-panel p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div>
                <div className="font-medium">
                  {j.areaName || j.originName} &rarr; {j.destinationName}
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {j.driverProfile.user.fullName} |{' '}
                  {j.departureAt
                    ? formatKigaliDateTime(j.departureAt, locale)
                    : t('rides:card.flexibleDeparture')}{' '}
                  | {t('common:currency.rwf', { amount: formatRwf(j.pricePerSeatRwf, locale) })}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge>{j.status}</StatusBadge>
                {j.status === 'SCHEDULED' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await adminService.cancelJourney(j.id);
                      await loadData();
                    }}
                  >
                    {t('driver:journeys.cancelJourney')}
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {tab === 'bookings' ? (
        <section className="flex flex-col gap-3 ryder-animate-in">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="ryder-panel p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div>
                <div className="font-medium">
                  {b.passenger?.fullName} ({b.seatsRequested} seats)
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  {b.journey
                    ? `${b.journey.areaName || b.journey.originName} -> ${b.journey.destinationName}`
                    : b.journeyId}{' '}
                  | {t('common:currency.rwf', { amount: formatRwf(b.totalPriceRwf, locale) })} |{' '}
                  {b.paymentMethod}
                </div>
              </div>
              <StatusBadge>{t(`bookings:status.${b.status}`)}</StatusBadge>
            </div>
          ))}
        </section>
      ) : null}

      {tab === 'reports' ? (
        <section className="flex flex-col gap-3 ryder-animate-in">
          {reports.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">{t('admin:reports.empty')}</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="ryder-panel p-4 flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.reason}</span>
                  <StatusBadge>{r.status}</StatusBadge>
                </div>
                <p className="text-xs text-[var(--color-muted)]">{r.details}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await adminService.resolveReport(r.id, 'RESOLVED');
                      await loadData();
                    }}
                  >
                    {t('admin:reports.resolve')}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await adminService.resolveReport(r.id, 'DISMISSED');
                      await loadData();
                    }}
                  >
                    {t('admin:reports.dismiss')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}
    </div>
  );
}
