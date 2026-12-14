import type { DriverReviewSummary } from '../types/api.ts';
import { apiRequest } from './apiClient.ts';

export const reviewsService = {
  /** Public driver rating and comments, used on ride details. */
  async listForDriver(driverProfileId: string): Promise<DriverReviewSummary> {
    const { data } = await apiRequest<DriverReviewSummary>(`/drivers/${driverProfileId}/reviews`);
    return data;
  },

  /** The review the passenger left for this booking, if any. */
  async getForBooking(bookingId: string): Promise<DriverReviewSummary['reviews'][number] | null> {
    const { data } = await apiRequest<{ review: DriverReviewSummary['reviews'][number] | null }>(
      `/bookings/${bookingId}/review`
    );
    return data.review;
  },

  async submitForBooking(
    bookingId: string,
    payload: { rating: number; comment?: string }
  ): Promise<DriverReviewSummary['reviews'][number]> {
    const { data } = await apiRequest<{ review: DriverReviewSummary['reviews'][number] }>(
      `/bookings/${bookingId}/review`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return data.review;
  },
};
