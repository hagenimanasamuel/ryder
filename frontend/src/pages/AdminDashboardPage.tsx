import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  adminService,
  type AdminDriverProfileRow,
  type AdminFinancialsResponse,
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

type AdminTab =
  | 'payouts'
  | 'users'
  | 'verifications'
  | 'vehicles'
  | 'journeys'
  | 'bookings'
  | 'reports';

const ADMIN_TABS: AdminTab[] = [
  'payouts',
  'verifications',
  'users',
  'vehicles',
  'journeys',
  'bookings',
  'reports',
];

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation(['admin', 'common', 'driver', 'bookings', 'rides']);
  const locale = (i18n.language as AppLocale) || 'en';
  const { lastEventTick } = useRealtime();

  const navigate = useNavigate();
  const { tab: tabParam } = useParams<{ tab?: string }>();
  const tab: AdminTab = ADMIN_TABS.includes(tabParam as AdminTab)
    ? (tabParam as AdminTab)
    : 'verifications';
  const setTab = (next: AdminTab) =>
    navigate(next === 'verifications' ? '/admin' : `/admin/${next}`);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [verifications, setVerifications] = useState<AdminDriverProfileRow[]>([]);
  const [vehicles, setVehicles] = useState<
    Array<Vehicle & { driverProfile: { user: { fullName: string; email: string } } }>
  >([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [financials, setFinancials] = useState<AdminFinancialsResponse | null>(null);
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});
  const [busyWithdrawalId, setBusyWithdrawalId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [ov, fin, u, ver, veh, jrn, bkg, rep] = await Promise.all([
        adminService.getOverview(),
        adminService.getFinancials(),
        adminService.listUsers(),
        adminService.listVerifications(),
        adminService.listVehicles(),
        adminService.listJourneys(),
        adminService.listBookings(),
        adminService.listReports(),
      ]);
      setOverview(ov);
      setFinancials(fin);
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-12 flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
        {t('admin:dashboard.title')}
      </h1>

      <nav className="flex flex-wrap items-center gap-2 border-b border-black/[0.07] pb-4" aria-label="Admin sections">
        {ADMIN_TABS.map((key) => {
          const active = tab === key;
          const label = key.charAt(0).toUpperCase() + key.slice(1);
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0e0f12] text-white shadow-[0_6px_20px_-12px_rgba(15,23,42,0.5)]'
                  : 'border border-black/[0.08] bg-white text-ink/75 hover:bg-black/[0.04] hover:text-ink'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {feedbackMsg ? <Alert tone="success">{feedbackMsg}</Alert> : null}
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

      {tab === 'payouts' && financials ? (
        <section className="flex flex-col gap-5 ryder-animate-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="ryder-surface p-4">
              <div className="text-xs text-[var(--color-muted)]">Escrow held (active trips)</div>
              <div className="text-xl font-bold mt-1">
                {formatRwf(financials.summary.escrowHeldRwf, locale)} RWF
              </div>
              <div className="text-[11px] text-ink/50 mt-0.5">
                {financials.summary.escrowHeldCount} held bookings
              </div>
            </div>
            <div className="ryder-surface p-4">
              <div className="text-xs text-[var(--color-muted)]">Driver available wallets</div>
              <div className="text-xl font-bold mt-1">
                {formatRwf(financials.summary.driverAvailableTotalRwf, locale)} RWF
              </div>
              <div className="text-[11px] text-ink/50 mt-0.5">Ready for payout</div>
            </div>
            <div className="ryder-surface p-4">
              <div className="text-xs text-[var(--color-muted)]">Pending driver payouts</div>
              <div className="text-xl font-bold mt-1 text-amber-700">
                {formatRwf(financials.summary.pendingWithdrawalGrossRwf, locale)} RWF
              </div>
              <div className="text-[11px] text-ink/50 mt-0.5">
                {financials.summary.pendingWithdrawalsCount} withdrawal request(s)
              </div>
            </div>
            <div className="ryder-surface p-4">
              <div className="text-xs text-[var(--color-muted)]">Ryder commission earned</div>
              <div className="text-xl font-bold mt-1 text-emerald-700">
                {formatRwf(financials.summary.realizedRyderCommissionRwf, locale)} RWF
              </div>
              <div className="text-[11px] text-ink/50 mt-0.5">
                Disbursed net: {formatRwf(financials.summary.realizedNetPayoutRwf, locale)} RWF
              </div>
            </div>
          </div>

          <div className="ryder-panel p-5 flex flex-col gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Driver withdrawal requests</h2>
              <p className="text-xs text-ink/55 mt-0.5">
                Disburse driver earnings automatically via KEYYPRESS Pay Mobile Money or mark paid after manual MoMo transfer.
              </p>
            </div>

            {financials.withdrawals.length === 0 ? (
              <p className="text-sm text-ink/55 py-4">No driver withdrawal requests yet.</p>
            ) : (
              financials.withdrawals.map((wd) => {
                const driverUser = wd.wallet?.driverProfile?.user;
                const isPending = wd.status === 'PENDING' || wd.status === 'APPROVED';
                return (
                  <div
                    key={wd.id}
                    className="rounded-xl border border-black/[0.08] bg-[#fafafa] p-4 flex flex-col gap-3 text-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-ink">
                          {driverUser?.fullName || 'Driver'}{' '}
                          {driverUser?.email ? (
                            <span className="text-xs font-normal text-ink/55">
                              ({driverUser.email})
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-ink/65 mt-0.5">
                          Send <strong className="text-ink">{formatRwf(wd.netPayoutRwf, locale)} RWF</strong> net
                          to <strong className="font-mono text-ink">{wd.payoutDestination}</strong> ({wd.payoutMethod})
                        </div>
                        <div className="text-[11px] text-ink/50 mt-0.5">
                          Gross: {formatRwf(wd.grossAmountRwf, locale)} RWF · Processing fee:{' '}
                          {formatRwf(wd.processingFeeRwf, locale)} RWF · Ryder commission:{' '}
                          {formatRwf(wd.ryderCommissionRwf, locale)} RWF · Requested{' '}
                          {formatKigaliDateTime(wd.createdAt, locale)}
                        </div>
                        {wd.referenceCode ? (
                          <div className="text-[11px] font-mono text-emerald-700 mt-1">
                            Ref: {wd.referenceCode}
                          </div>
                        ) : null}
                      </div>
                      <StatusBadge
                        tone={
                          wd.status === 'PAID'
                            ? 'success'
                            : wd.status === 'REJECTED'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {wd.status}
                      </StatusBadge>
                    </div>

                    {isPending ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          className="ryder-input flex-1 text-xs"
                          placeholder="MoMo reference code (optional if disbursing via KEYYPRESS)"
                          value={payoutRefs[wd.id] ?? ''}
                          onChange={(e) =>
                            setPayoutRefs((prev) => ({ ...prev, [wd.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          disabled={busyWithdrawalId === wd.id}
                          onClick={async () => {
                            setBusyWithdrawalId(wd.id);
                            setErrorMsg(null);
                            setFeedbackMsg(null);
                            try {
                              await adminService.processWithdrawal(wd.id, {
                                status: 'PAID',
                                disburseViaKeyypress: true,
                              });
                              setFeedbackMsg(
                                `Disbursed ${formatRwf(wd.netPayoutRwf, locale)} RWF via KEYYPRESS Pay to ${wd.payoutDestination}.`
                              );
                              await loadData();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof ApiError
                                  ? `${err.message}. You can also send via MoMo and click "Mark paid".`
                                  : 'Automatic payout failed.'
                              );
                            } finally {
                              setBusyWithdrawalId(null);
                            }
                          }}
                        >
                          Disburse via KEYYPRESS
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyWithdrawalId === wd.id}
                          onClick={async () => {
                            setBusyWithdrawalId(wd.id);
                            setErrorMsg(null);
                            setFeedbackMsg(null);
                            try {
                              await adminService.processWithdrawal(wd.id, {
                                status: 'PAID',
                                referenceCode: payoutRefs[wd.id]?.trim() || undefined,
                                notes: 'Settled via Mobile Money',
                              });
                              setFeedbackMsg('Withdrawal marked as paid.');
                              await loadData();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof ApiError ? err.message : 'Could not update withdrawal.'
                              );
                            } finally {
                              setBusyWithdrawalId(null);
                            }
                          }}
                        >
                          Mark paid
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busyWithdrawalId === wd.id}
                          onClick={async () => {
                            setBusyWithdrawalId(wd.id);
                            setErrorMsg(null);
                            setFeedbackMsg(null);
                            try {
                              await adminService.processWithdrawal(wd.id, {
                                status: 'REJECTED',
                                notes: 'Rejected by admin; funds returned to driver wallet',
                              });
                              setFeedbackMsg('Withdrawal rejected and refunded to driver wallet.');
                              await loadData();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof ApiError ? err.message : 'Could not reject withdrawal.'
                              );
                            } finally {
                              setBusyWithdrawalId(null);
                            }
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {financials.disputes.length > 0 ? (
            <div className="ryder-panel p-5 flex flex-col gap-3">
              <h2 className="text-base font-semibold text-ink">Disputed bookings</h2>
              {financials.disputes.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="font-semibold text-ink">
                      {d.passenger?.fullName || 'Passenger'} · {formatRwf(d.totalPriceRwf, locale)} RWF
                    </div>
                    <div className="text-xs text-ink/65 mt-0.5">
                      Reason: {d.disputeReason || 'Trip dispute'}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={async () => {
                        await adminService.resolveDispute(d.id, {
                          resolution: 'RELEASE_TO_DRIVER',
                        });
                        await loadData();
                      }}
                    >
                      Release to driver
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        await adminService.resolveDispute(d.id, {
                          resolution: 'REFUND_PASSENGER',
                        });
                        await loadData();
                      }}
                    >
                      Refund passenger
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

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
