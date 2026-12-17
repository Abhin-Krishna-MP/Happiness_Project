import { describe, expect, it } from "vitest";
import { calculateEstimate, suggestVehicle } from "../src/server/estimate";
import { destinations, pricingRules, vehicles } from "../src/lib/content/seed";

const munnar = destinations.find((d) => d.slug === "munnar")!;
const t12 = vehicles.find((v) => v.slug === "traveller-12-seater")!;
const rule = pricingRules.find((r) => r.vehicleSlug === t12.slug)!;

describe("calculateEstimate", () => {
  it("applies the per-day minimum when the route is short", () => {
    const r = calculateEstimate({ destination: munnar, vehicle: t12, rule, days: 3, passengers: 12, roundTrip: true });
    if (!r.ok) throw new Error(r.error);
    // 155*2 + 2*40 = 390 km driven; minimum 250*3 = 750 km
    expect(r.distanceKm).toBe(390);
    expect(r.chargeableKm).toBe(750);
    expect(r.total).toBe(750 * rule.ratePerKm + 3 * rule.driverAllowancePerDay + 2 * rule.nightChargePerNight);
    expect(r.demoRates).toBe(true);
  });

  it("rejects more passengers than seats", () => {
    const r = calculateEstimate({ destination: munnar, vehicle: t12, rule, days: 2, passengers: 13, roundTrip: true });
    expect(r.ok).toBe(false);
  });

  it("omits night charges for a day trip", () => {
    const r = calculateEstimate({ destination: munnar, vehicle: t12, rule, days: 1, passengers: 4, roundTrip: true });
    if (!r.ok) throw new Error(r.error);
    expect(r.lines.some((l) => l.label.startsWith("Night"))).toBe(false);
  });

  it("uses actual distance when it exceeds the minimum", () => {
    const goa = destinations.find((d) => d.slug === "goa")!;
    const r = calculateEstimate({ destination: goa, vehicle: t12, rule, days: 2, passengers: 8, roundTrip: true });
    if (!r.ok) throw new Error(r.error);
    expect(r.chargeableKm).toBe(r.distanceKm);
  });
});

describe("suggestVehicle", () => {
  it("picks the smallest vehicle that fits", () => {
    expect(suggestVehicle(vehicles, 15)?.slug).toBe("traveller-17-seater");
    expect(suggestVehicle(vehicles, 30)?.slug).toBe("bus-49-seater");
    expect(suggestVehicle(vehicles, 80)).toBeNull();
  });
});
