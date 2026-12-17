/**
 * Indicative trip estimator — authoritative calculation runs on the server only.
 * Pure function so it is unit-testable; rules come from the content service.
 */
import type { Destination, PricingRule, Vehicle } from "@/lib/content/types";

export interface EstimateInput {
  destination: Destination;
  vehicle: Vehicle;
  rule: PricingRule;
  days: number;
  passengers: number;
  roundTrip: boolean;
}

export interface EstimateLine { label: string; amount: number; note?: string }
export interface EstimateResult {
  ok: true;
  distanceKm: number;
  chargeableKm: number;
  lines: EstimateLine[];
  total: number;
  demoRates: boolean;
  disclaimer: string;
}
export interface EstimateError { ok: false; error: string }

/** Approximate km driven around the destination per extra day of sightseeing. */
const LOCAL_KM_PER_EXTRA_DAY = 40;

export function calculateEstimate(i: EstimateInput): EstimateResult | EstimateError {
  if (i.passengers > i.vehicle.seats) {
    return { ok: false, error: `The ${i.vehicle.name} seats up to ${i.vehicle.seats}. Please choose a larger vehicle.` };
  }
  if (i.days < 1 || i.days > 30) return { ok: false, error: "Trip length must be between 1 and 30 days." };

  const legs = i.roundTrip ? 2 : 1;
  const distanceKm = i.destination.approxKmFromThrissur * legs + Math.max(0, i.days - 1) * LOCAL_KM_PER_EXTRA_DAY;
  const minimumKm = i.rule.minKmPerDay * i.days;
  const chargeableKm = Math.max(distanceKm, minimumKm);
  const nights = Math.max(0, i.days - 1);

  const lines: EstimateLine[] = [
    {
      label: `Vehicle · ${chargeableKm.toLocaleString("en-IN")} km × ₹${i.rule.ratePerKm}/km`,
      amount: chargeableKm * i.rule.ratePerKm,
      note: chargeableKm > distanceKm ? `Minimum ${i.rule.minKmPerDay} km/day applies` : undefined,
    },
    { label: `Driver allowance · ${i.days} day${i.days > 1 ? "s" : ""}`, amount: i.rule.driverAllowancePerDay * i.days },
  ];
  if (nights > 0) lines.push({ label: `Night charges · ${nights} night${nights > 1 ? "s" : ""}`, amount: i.rule.nightChargePerNight * nights });

  const total = lines.reduce((s, l) => s + l.amount, 0);
  return {
    ok: true, distanceKm, chargeableKm, lines, total,
    demoRates: i.rule.demo,
    disclaimer: "Indicative estimate only — not a quotation and not a confirmation of availability. Tolls, parking, permits, stay and entry fees are extra at actuals. Our team confirms the final price in an official quotation.",
  };
}

/** Smallest active vehicle that seats the group (helps the UI suggest a vehicle). */
export function suggestVehicle(vehicles: Vehicle[], passengers: number) {
  return [...vehicles].filter((v) => v.status === "active" && v.seats >= passengers).sort((a, b) => a.seats - b.seats)[0] ?? null;
}
