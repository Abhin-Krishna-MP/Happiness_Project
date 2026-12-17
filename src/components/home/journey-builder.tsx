"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  Check,
  Compass,
  Heart,
  HeartHandshake,
  MapPin,
  Mountain,
  Palmtree,
  Scale,
  Send,
  Share2,
  Sparkles,
  Trees,
  Umbrella,
  Users,
  Waves,
} from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { SmartImage } from "@/components/ui/smart-image";
import { media } from "@/lib/content/media";
import type { Destination, PricingRule, TourPackage, Vehicle } from "@/lib/content/types";
import { useI18n } from "@/lib/i18n/context";
import { cn, inr } from "@/lib/utils";

type TravellerType = "solo" | "couple" | "family" | "friends" | "group";
type DurationBucket = "1-3" | "4-6" | "7+";
type TravelStyle = "budget" | "comfort" | "premium" | "luxury";

interface BuilderState {
  step: 1 | 2 | 3 | 4 | 5;
  travellerType: TravellerType;
  startDate: string;
  flexibleDates: boolean;
  adults: number;
  children: number;
  duration: DurationBucket;
  pickup: string;
  style: TravelStyle;
  budgetRange: string;
  interests: string[];
}

const STORAGE_KEY = "hp.journey-builder.v1";

const DEFAULT_STATE: BuilderState = {
  step: 1,
  travellerType: "family",
  startDate: "",
  flexibleDates: true,
  adults: 2,
  children: 2,
  duration: "4-6",
  pickup: "Thrissur",
  style: "premium",
  budgetRange: "",
  interests: ["backwaters", "hills"],
};

const INTEREST_OPTIONS = [
  { id: "backwaters", icon: Waves, tags: ["alleppey", "kumarakom", "houseboat"] },
  { id: "hills", icon: Mountain, tags: ["munnar", "wayanad", "tea"] },
  { id: "beaches", icon: Umbrella, tags: ["varkala", "goa", "beach"] },
  { id: "wildlife", icon: Trees, tags: ["thekkady", "wayanad", "forest"] },
  { id: "culture", icon: Sparkles, tags: ["kochi", "heritage", "rajasthan", "hampi"] },
  { id: "adventure", icon: Compass, tags: ["wayanad", "munnar", "trek"] },
  { id: "waterfalls", icon: Waves, tags: ["athirappilly", "wayanad", "munnar"] },
  { id: "ayurveda", icon: HeartHandshake, tags: ["kumarakom", "alleppey", "varkala"] },
  { id: "houseboats", icon: Palmtree, tags: ["alleppey", "kumarakom"] },
  { id: "photography", icon: MapPin, tags: ["munnar", "varkala", "kochi", "athirappilly"] },
] as const;

export function JourneyBuilder({
  packages,
  destinations,
  vehicles,
  pricingRules,
}: {
  packages: TourPackage[];
  destinations: Destination[];
  vehicles: Vehicle[];
  pricingRules: PricingRule[];
}) {
  const { openEnquiry, toggleWishlist, isWishlisted, toggleCompare, compareSlugs, openWhatsappPreview } = useSiteState();
  const { t } = useI18n();
  const [form, setForm] = useState<BuilderState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [shareNote, setShareNote] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BuilderState>;
        setForm((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore storage access errors.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage errors.
    }
  }, [hydrated, form]);

  const totalTravellers = Math.max(1, form.adults + form.children);

  const toggleInterest = (id: string) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(id)
        ? prev.interests.filter((x) => x !== id)
        : [...prev.interests, id],
    }));
  };

  // Match real configured packages, destinations & vehicles
  const recommendation = useMemo(() => {
    const chosenInterestTags = new Set<string>(
      form.interests.flatMap((id) => INTEREST_OPTIONS.find((opt) => opt.id === id)?.tags ?? []),
    );

    const scoredPackages = packages
      .map((pkg) => {
        let score = pkg.featured ? 2 : 0;
        if (form.duration === "1-3" && pkg.days <= 3) score += 4;
        if (form.duration === "4-6" && pkg.days >= 4 && pkg.days <= 6) score += 4;
        if (form.duration === "7+" && pkg.days >= 5) score += 3;

        if (form.travellerType === "couple" && pkg.categories.includes("honeymoon")) score += 4;
        if (form.travellerType === "family" && pkg.categories.includes("family")) score += 4;
        if ((form.travellerType === "friends" || form.travellerType === "group") && pkg.categories.includes("group")) score += 4;

        const haystack = `${pkg.title} ${pkg.locationLabel} ${pkg.destinationSlugs.join(" ")} ${pkg.highlights.join(" ")}`.toLowerCase();
        for (const tag of chosenInterestTags) {
          if (haystack.includes(tag)) score += 3;
        }
        return { pkg, score };
      })
      .sort((a, b) => b.score - a.score);

    const topPackages = scoredPackages.slice(0, 2).map((x) => x.pkg);
    const primaryPkg = topPackages[0] ?? packages[0];

    const suggestedDestSlugs = Array.from(
      new Set([
        ...(primaryPkg?.destinationSlugs ?? []),
        ...destinations
          .filter((d) => d.scope === "kerala" && chosenInterestTags.has(d.slug))
          .map((d) => d.slug),
      ]),
    ).slice(0, 4);

    const suggestedDests = suggestedDestSlugs
      .map((slug) => destinations.find((d) => d.slug === slug))
      .filter((d): d is Destination => Boolean(d));

    const matchingVehicle =
      [...vehicles]
        .filter((v) => v.status === "active" && v.seats >= totalTravellers)
        .sort((a, b) => {
          if (form.style === "luxury" || form.style === "premium") {
            if (a.slug === "force-urbania" && b.slug !== "force-urbania") return -1;
          }
          return a.seats - b.seats;
        })[0] ?? vehicles[vehicles.length - 1];

    // Calculate indicative vehicle guide if a pricing rule exists
    const rule = matchingVehicle ? pricingRules.find((r) => r.vehicleSlug === matchingVehicle.slug) : undefined;
    const estDays = form.duration === "1-3" ? 3 : form.duration === "4-6" ? 5 : 7;
    const mainDest = suggestedDests[0];
    let indicativeVehicleCost: number | null = null;
    if (rule && mainDest) {
      const km = Math.max(mainDest.approxKmFromThrissur * 2 + (estDays - 1) * 40, rule.minKmPerDay * estDays);
      indicativeVehicleCost =
        km * rule.ratePerKm + rule.driverAllowancePerDay * estDays + rule.nightChargePerNight * Math.max(0, estDays - 1);
    }

    const accommodationNote =
      form.style === "luxury"
        ? "Curated luxury resorts & private houseboat options (confirmed per your dates)"
        : form.style === "premium"
          ? "Boutique 4-star resorts & premium hillside/backwater stays"
          : form.style === "comfort"
            ? "Clean, comfortable 3-star family hotels & homestays"
            : "Handpicked budget-friendly stays focused on scenic value";

    return {
      topPackages,
      primaryPkg,
      suggestedDests,
      matchingVehicle,
      indicativeVehicleCost,
      ruleIsDemo: rule?.demo ?? true,
      accommodationNote,
    };
  }, [form, packages, destinations, vehicles, pricingRules, totalTravellers]);

  const savedPlanId = `builder-${form.travellerType}-${form.duration}`;
  const isSaved = isWishlisted("itinerary", savedPlanId);

  function savePlan() {
    toggleWishlist({
      kind: "itinerary",
      slug: savedPlanId,
      title: `${t.builder.travellerTypes[form.travellerType]} Kerala Plan (${t.builder.durations[form.duration]})`,
      subtitle: `${recommendation.suggestedDests.map((d) => d.name).join(" · ")} · ${totalTravellers} travellers`,
      href: "/plan",
      imageSrc: recommendation.primaryPkg?.image.src,
    });
  }

  function enquirePlan() {
    const stops = recommendation.suggestedDests.map((d) => ({ place: d.name, nights: 1 }));
    openEnquiry({
      kind: stops.length ? "ITINERARY" : "TOUR",
      packageSlug: recommendation.primaryPkg?.slug,
      vehicleSlug: recommendation.matchingVehicle?.slug,
      startDate: form.startDate || undefined,
      passengers: totalTravellers,
      destination: recommendation.suggestedDests.map((d) => d.name).join(", "),
      pickup: form.pickup,
      stops,
      prefillMessage: `Journey Builder preferences:\n• Profile: ${form.travellerType} (${form.adults} adults, ${form.children} children)\n• Duration: ${form.duration} days (${form.flexibleDates ? "Flexible dates" : form.startDate || "Dates TBD"})\n• Style: ${form.style}${form.budgetRange ? ` · Budget: ${form.budgetRange}` : ""}\n• Interests: ${form.interests.join(", ")}\n• Suggested match: ${recommendation.primaryPkg?.title ?? "Custom Route"}`,
    });
  }

  async function sharePlan() {
    const summary = `Happiness Projects Kerala Plan (${t.builder.durations[form.duration]}, ${totalTravellers} travellers): ${recommendation.suggestedDests.map((d) => d.name).join(" → ")}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My Kerala Journey Plan", text: summary, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${summary}\n${window.location.href}`);
        setShareNote("Link copied");
        setTimeout(() => setShareNote(""), 2200);
      }
    } catch {
      // User dismissed native share sheet
    }
  }

  const customPlanHref = `/plan?stops=${encodeURIComponent(recommendation.suggestedDests.map((d) => d.name).join(","))}`;

  return (
    <section
      id="journey-builder"
      aria-label="Personalized Journey Builder"
      className="relative scroll-mt-20 overflow-hidden bg-emerald py-20 text-ivory sm:py-28 grain"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-teal/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-gold/15 blur-3xl"
      />

      <div className="container relative grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
        {/* Left editorial storytelling panel matching 04-personalized-journey-builder.png */}
        <div>
          <div className="flex items-center gap-3">
            <span className="hairline" />
            <p className="eyebrow text-gold-300">{t.builder.eyebrow}</p>
          </div>
          <h2 className="mt-4 font-display text-display-lg font-medium leading-[0.98] text-white">
            {t.builder.titleStart}{" "}
            <em className="block font-normal italic text-[#FF9B85]">{t.builder.titleAccent}</em>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ivory/85">{t.builder.subtitle}</p>

          <div className="mt-8 grid grid-cols-3 gap-4 border-y border-white/15 py-5 text-xs text-ivory/85">
            <div>
              <Sparkles className="h-5 w-5 text-gold-300" />
              <p className="mt-2 font-semibold">Real Routes</p>
              <p className="mt-0.5 text-[11px] text-ivory/65">Matched from active packages</p>
            </div>
            <div>
              <Car className="h-5 w-5 text-gold-300" />
              <p className="mt-2 font-semibold">Right Vehicle</p>
              <p className="mt-0.5 text-[11px] text-ivory/65">Sized to your group</p>
            </div>
            <div>
              <HeartHandshake className="h-5 w-5 text-gold-300" />
              <p className="mt-2 font-semibold">No Account</p>
              <p className="mt-0.5 text-[11px] text-ivory/65">Saved automatically locally</p>
            </div>
          </div>

          <div className="mt-6 hidden overflow-hidden rounded-2xl border border-white/15 shadow-lift lg:block">
            <div className="relative aspect-[16/8]">
              <SmartImage image={media.alleppey} sizes="480px" className="h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-evergreen/80 via-transparent to-transparent" />
              <p className="absolute bottom-3 left-4 text-xs font-medium text-ivory/90">
                Customisable routes starting from {form.pickup}
              </p>
            </div>
          </div>
        </div>

        {/* Right Warm Ivory Interactive Card matching 04-personalized-journey-builder.png */}
        <div className="rounded-xl3 bg-ivory-50 p-5 text-navy shadow-lift ring-1 ring-white/40 sm:p-8">
          {/* Interactive Stepper */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-4">
            <div className="flex items-center gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, step: n }))}
                  aria-label={`${t.builder.stepLabel} ${n}`}
                  className={cn(
                    "flex h-8 items-center justify-center rounded-full px-3 text-xs font-bold transition",
                    form.step === n
                      ? "bg-coral text-white"
                      : form.step > n
                        ? "bg-emerald/15 text-emerald hover:bg-emerald/25"
                        : "bg-cream text-navy/60 hover:bg-ivory-300",
                  )}
                >
                  {n < 5 ? `0${n}` : "Plan"}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
              {t.builder.stepLabel} {form.step} / 5
            </span>
          </div>

          <AnimatePresence mode="wait">
            {form.step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="font-display text-3xl font-semibold text-navy">{t.builder.travellerTitle}</h3>
                  <p className="mt-1 text-xs text-navy-500">{t.builder.travellerSubtitle}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {(["solo", "couple", "family", "friends", "group"] as const).map((type) => {
                      const active = form.travellerType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              travellerType: type,
                              adults: type === "solo" ? 1 : type === "couple" ? 2 : type === "family" ? 2 : 4,
                              children: type === "family" ? 2 : 0,
                            }))
                          }
                          className={cn(
                            "relative flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-xs font-bold transition",
                            active
                              ? "border-coral bg-coral-100/75 text-coral-600 shadow-soft"
                              : "border-navy/15 bg-white text-navy hover:border-teal/50",
                          )}
                        >
                          <Users className="h-5 w-5" />
                          <span>{t.builder.travellerTypes[type]}</span>
                          {active && (
                            <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-coral text-white">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-navy">Preferred Duration</p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {(["1-3", "4-6", "7+"] as const).map((dur) => {
                      const active = form.duration === dur;
                      return (
                        <button
                          key={dur}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setForm((f) => ({ ...f, duration: dur }))}
                          className={cn(
                            "min-h-[44px] rounded-full border px-3 text-xs font-bold transition",
                            active
                              ? "border-coral bg-coral-100 text-coral-600"
                              : "border-navy/15 bg-white text-navy hover:border-navy/35",
                          )}
                        >
                          {t.builder.durations[dur]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {form.step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-display text-3xl font-semibold text-navy">{t.builder.detailsTitle}</h3>
                  <p className="mt-1 text-xs text-navy-500">{t.builder.detailsSubtitle}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    {t.builder.preferredDate}
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-teal"
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    {t.builder.pickupLocation}
                    <select
                      value={form.pickup}
                      onChange={(e) => setForm((f) => ({ ...f, pickup: e.target.value }))}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-teal"
                    >
                      <option value="Thrissur">Thrissur</option>
                      <option value="Kochi Airport (COK)">Kochi Airport (COK)</option>
                      <option value="Ernakulam / Kochi">Ernakulam / Kochi</option>
                      <option value="Kozhikode">Kozhikode</option>
                      <option value="Thiruvananthapuram">Thiruvananthapuram</option>
                      <option value="Custom pickup">Other pickup point</option>
                    </select>
                  </label>
                </div>

                <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-navy ring-1 ring-navy/10">
                  <input
                    type="checkbox"
                    checked={form.flexibleDates}
                    onChange={(e) => setForm((f) => ({ ...f, flexibleDates: e.target.checked }))}
                    className="h-4 w-4 accent-coral"
                  />
                  <span>{t.builder.flexibleDates}</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    {t.builder.adults}
                    <input
                      type="number"
                      min={1}
                      max={100}
                      inputMode="numeric"
                      value={form.adults}
                      onChange={(e) => setForm((f) => ({ ...f, adults: Math.max(1, Number(e.target.value) || 1) }))}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-teal"
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                    {t.builder.children}
                    <input
                      type="number"
                      min={0}
                      max={50}
                      inputMode="numeric"
                      value={form.children}
                      onChange={(e) => setForm((f) => ({ ...f, children: Math.max(0, Number(e.target.value) || 0) }))}
                      className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-teal"
                    />
                  </label>
                </div>
              </motion.div>
            )}

            {form.step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="font-display text-3xl font-semibold text-navy">{t.builder.styleTitle}</h3>
                  <p className="mt-1 text-xs text-navy-500">{t.builder.styleSubtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(["budget", "comfort", "premium", "luxury"] as const).map((style) => {
                    const active = form.style === style;
                    return (
                      <button
                        key={style}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm((f) => ({ ...f, style }))}
                        className={cn(
                          "min-h-[54px] rounded-2xl border px-3 py-2 text-xs font-bold transition",
                          active
                            ? "border-coral bg-coral-100 text-coral-600 shadow-soft"
                            : "border-navy/15 bg-white text-navy hover:border-teal/50",
                        )}
                      >
                        {t.builder.styles[style]}
                      </button>
                    );
                  })}
                </div>

                <label className="block text-xs font-semibold uppercase tracking-wider text-navy/70">
                  {t.builder.budgetOptional}
                  <select
                    value={form.budgetRange}
                    onChange={(e) => setForm((f) => ({ ...f, budgetRange: e.target.value }))}
                    className="mt-1.5 h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-teal"
                  >
                    <option value="">Share options across ranges</option>
                    <option value="Under ₹15,000">Under ₹15,000</option>
                    <option value="₹15,000 – ₹35,000">₹15,000 – ₹35,000</option>
                    <option value="₹35,000 – ₹75,000">₹35,000 – ₹75,000</option>
                    <option value="₹75,000+">₹75,000+</option>
                  </select>
                </label>
              </motion.div>
            )}

            {form.step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="font-display text-3xl font-semibold text-navy">{t.builder.interestsTitle}</h3>
                  <p className="mt-1 text-xs text-navy-500">{t.builder.interestsSubtitle}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const active = form.interests.includes(item.id);
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleInterest(item.id)}
                        className={cn(
                          "inline-flex min-h-[42px] items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition",
                          active
                            ? "border-coral bg-coral-100 text-coral-600"
                            : "border-navy/15 bg-white text-navy hover:border-teal/50",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t.builder.interests[item.id]}</span>
                        {active && <Check className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {form.step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-3xl font-semibold text-navy">{t.builder.resultsTitle}</h3>
                    <p className="text-xs text-navy-500">
                      {t.builder.travellerTypes[form.travellerType]} · {totalTravellers} travellers ·{" "}
                      {t.builder.durations[form.duration]} · {t.builder.styles[form.style]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, step: 1 }))}
                    className="rounded-full border border-navy/15 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-cream"
                  >
                    {t.builder.editPreferences}
                  </button>
                </div>

                {/* Suggested destinations */}
                <div className="rounded-2xl bg-white p-3.5 shadow-soft ring-1 ring-navy/5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal">Suggested Route Stops</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-navy">
                      {form.pickup}
                    </span>
                    {recommendation.suggestedDests.map((d) => (
                      <Link
                        key={d.slug}
                        href={`/destinations/${d.slug}`}
                        className="rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-emerald hover:bg-emerald hover:text-ivory"
                      >
                        → {d.name}
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Best matched packages from real data */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {recommendation.topPackages.map((pkg) => {
                    const inCompare = compareSlugs.includes(pkg.slug);
                    return (
                      <div key={pkg.slug} className="flex flex-col rounded-2xl bg-white p-3 shadow-soft ring-1 ring-navy/5">
                        <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
                          <SmartImage image={pkg.image} sizes="260px" className="h-full w-full" />
                          <span className="absolute left-2 top-2 rounded-full bg-ivory/95 px-2.5 py-0.5 text-[10px] font-bold text-navy">
                            {pkg.days}D / {pkg.nights}N
                          </span>
                        </div>
                        <Link href={`/packages/${pkg.slug}`} className="mt-2.5 font-display text-xl font-semibold text-navy hover:text-teal">
                          {pkg.title}
                        </Link>
                        <p className="text-xs text-navy-500">{pkg.locationLabel}</p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-navy/75">
                          {pkg.highlights.join(" · ")}
                        </p>
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <span className="text-xs font-bold text-emerald">
                            {pkg.startingPrice
                              ? `From ${inr(pkg.startingPrice.amount)}${pkg.startingPrice.illustrative ? " (sample)" : ""}`
                              : t.common.requestQuote}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(pkg.slug)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition",
                              inCompare ? "bg-emerald text-ivory" : "bg-ivory text-navy hover:bg-cream",
                            )}
                          >
                            <Scale className="h-3 w-3" />
                            {inCompare ? t.compare.addedCompare : t.compare.addCompare}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Day-by-day snapshot & vehicle/stay summary */}
                {recommendation.primaryPkg && (
                  <div className="rounded-2xl bg-white p-3.5 text-xs shadow-soft ring-1 ring-navy/5">
                    <p className="font-bold uppercase tracking-wider text-teal">Day-by-Day Preview ({recommendation.primaryPkg.title})</p>
                    <ol className="mt-2 space-y-1.5">
                      {recommendation.primaryPkg.itinerary.slice(0, 4).map((day) => (
                        <li key={day.day} className="flex gap-2">
                          <span className="font-bold text-coral">D{day.day}</span>
                          <span className="font-semibold text-navy">{day.title}:</span>
                          <span className="line-clamp-1 text-navy-500">{day.description}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-3 grid gap-2 border-t border-navy/10 pt-3 sm:grid-cols-2">
                      <div>
                        <span className="font-bold text-navy">Transport match:</span>{" "}
                        <span className="text-navy-500">
                          {recommendation.matchingVehicle?.name ?? "Custom fleet"} ({recommendation.matchingVehicle?.seats ?? totalTravellers} seats)
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-navy">Stay preference:</span>{" "}
                        <span className="text-navy-500">{recommendation.accommodationNote}</span>
                      </div>
                    </div>
                    {recommendation.indicativeVehicleCost && (
                      <p className="mt-2 text-[11px] text-navy/65">
                        Indicative transport guide: approx. {inr(recommendation.indicativeVehicleCost)}{" "}
                        {recommendation.ruleIsDemo ? "(demo rates · not an official quotation)" : "(indicative only)"}.
                      </p>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={enquirePlan} className="btn-coral min-h-[44px] flex-1 px-4 text-xs">
                    <Send className="h-3.5 w-3.5" />
                    {t.builder.enquireJourney}
                  </button>
                  <button
                    type="button"
                    onClick={savePlan}
                    className={cn(
                      "btn min-h-[44px] border px-3.5 text-xs",
                      isSaved ? "border-coral bg-coral-100 text-coral-600" : "border-navy/15 bg-white text-navy",
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5", isSaved && "fill-coral")} />
                    {isSaved ? t.hero.savedWishlist : t.builder.saveJourney}
                  </button>
                  <Link href={customPlanHref} className="btn-ghost min-h-[44px] px-3.5 text-xs">
                    {t.builder.customizeRoute}
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsappPreview(
                        `Hello Happiness Projects,\n\nI created a trip plan on your website:\n• Travellers: ${t.builder.travellerTypes[form.travellerType]} (${totalTravellers})\n• Duration: ${t.builder.durations[form.duration]}\n• Pickup: ${form.pickup}\n• Style: ${t.builder.styles[form.style]}\n• Interests: ${form.interests.join(", ")}\n• Suggested destinations: ${recommendation.suggestedDests.map((d) => d.name).join(" → ")}\n\nPlease share options and an official quotation.`,
                        "Journey Builder Plan",
                      )
                    }
                    className="btn-ghost min-h-[44px] px-3.5 text-xs"
                  >
                    WhatsApp
                  </button>
                  <button type="button" onClick={sharePlan} className="btn-ghost min-h-[44px] px-3 text-xs">
                    <Share2 className="h-3.5 w-3.5" />
                    {shareNote || t.builder.shareJourney}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Wizard Navigation Footer */}
          {form.step < 5 && (
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-navy/10 pt-4">
              {form.step > 1 ? (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, step: Math.max(1, f.step - 1) as BuilderState["step"] }))}
                  className="btn-ghost min-h-[44px] px-4 text-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.builder.prevStep}
                </button>
              ) : (
                <span className="flex items-center gap-1.5 text-[11px] text-navy/60">
                  <Calendar className="h-3.5 w-3.5 text-teal" />
                  {t.builder.noAccountNotice}
                </span>
              )}

              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, step: Math.min(5, f.step + 1) as BuilderState["step"] }))}
                className="btn-coral min-h-[46px] px-6 text-xs font-bold sm:text-sm"
              >
                {form.step === 4 ? t.builder.discoverCta : t.builder.nextStep}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
