/**
 * Calculates parcel shipping charge using the SwiftParcel pricing rule:
 * charge = ₹50 + ₹20 * weightKg, multiplied by 1.5 for express, rounded to nearest rupee.
 */
export function calculateParcelCharge(weightKg, serviceType = 'standard') {
  const weight = Number(weightKg);
  if (!Number.isFinite(weight) || weight <= 0) {
    return 0;
  }
  const base = 50 + 20 * weight;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}
