import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return Math.round(haversineKm(lat1, lng1, lat2, lng2) * 1000);
}

export function calculateWithdrawalDeductions(grossAmountRwf: number) {
  const processingFeeRwf = Math.round((grossAmountRwf * env.PROCESSING_FEE_BPS) / 10000);
  const ryderCommissionRwf = Math.round((grossAmountRwf * env.RYDER_COMMISSION_BPS) / 10000);
  const totalDeductionsRwf = processingFeeRwf + ryderCommissionRwf;
  const netPayoutRwf = Math.max(0, grossAmountRwf - totalDeductionsRwf);
  return {
    grossAmountRwf,
    processingFeeRwf,
    ryderCommissionRwf,
    totalDeductionsRwf,
    netPayoutRwf,
  };
}

export function calculateSegmentPricePerSeatRwf(params: {
  basePricePerSeatRwf: number;
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropoffLat?: number | null;
  dropoffLng?: number | null;
}): number {
  const {
    basePricePerSeatRwf,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
  } = params;

  const hasCustomPickup = pickupLat !== null && pickupLat !== undefined && pickupLng !== null && pickupLng !== undefined;
  const hasCustomDropoff = dropoffLat !== null && dropoffLat !== undefined && dropoffLng !== null && dropoffLng !== undefined;

  if (!hasCustomPickup && !hasCustomDropoff) {
    return basePricePerSeatRwf;
  }

  const fullDistKm = haversineKm(originLat, originLng, destinationLat, destinationLng);
  if (fullDistKm <= 1) {
    return basePricePerSeatRwf;
  }

  const segStartLat = hasCustomPickup ? pickupLat! : originLat;
  const segStartLng = hasCustomPickup ? pickupLng! : originLng;
  const segEndLat = hasCustomDropoff ? dropoffLat! : destinationLat;
  const segEndLng = hasCustomDropoff ? dropoffLng! : destinationLng;

  const segDistKm = haversineKm(segStartLat, segStartLng, segEndLat, segEndLng);
  const ratio = Math.min(1, Math.max(0.3, segDistKm / fullDistKm));
  const scaled = Math.round((basePricePerSeatRwf * ratio) / 100) * 100;
  return Math.min(basePricePerSeatRwf, Math.max(300, scaled));
}

export function generateReceiptNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RYD-RCP-${datePart}-${rand}`;
}
