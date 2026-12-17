"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { BusinessSettings, Destination, EventCategory, TourPackage, Vehicle } from "@/lib/content/types";

export type WishlistKind = "package" | "destination" | "vehicle" | "event" | "itinerary";

export interface WishlistItem {
  id: string;
  kind: WishlistKind;
  slug: string;
  title: string;
  subtitle: string;
  href: string;
  imageSrc?: string | null;
  meta?: Record<string, string | number | boolean | string[]>;
  savedAt: number;
}

export interface RecentlyViewedItem {
  kind: "package" | "destination" | "vehicle";
  slug: string;
  title: string;
  subtitle: string;
  href: string;
  imageSrc?: string | null;
  viewedAt: number;
}

export interface EnquiryContextPayload {
  kind?: "TOUR" | "VEHICLE" | "EVENT" | "ITINERARY";
  packageSlug?: string;
  vehicleSlug?: string;
  eventCategory?: string;
  pickup?: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  passengers?: number;
  guests?: number;
  budgetRange?: string;
  eventLocation?: string;
  tripType?: string;
  prefillMessage?: string;
  stops?: { place: string; nights: number; notes?: string }[];
}

export interface SiteCatalog {
  settings: BusinessSettings;
  destinations: Destination[];
  packages: TourPackage[];
  vehicles: Vehicle[];
  eventCategories: EventCategory[];
}

interface SiteStateValue {
  catalog: SiteCatalog;
  wishlist: WishlistItem[];
  isWishlisted: (kind: WishlistKind, slug: string) => boolean;
  toggleWishlist: (item: Omit<WishlistItem, "id" | "savedAt">) => boolean;
  removeWishlist: (id: string) => void;
  clearWishlist: () => void;
  recentlyViewed: RecentlyViewedItem[];
  trackView: (item: Omit<RecentlyViewedItem, "viewedAt">) => void;
  clearRecentlyViewed: () => void;
  compareSlugs: string[];
  toggleCompare: (slug: string) => "added" | "removed" | "limit";
  clearCompare: () => void;
  enquiryOpen: boolean;
  enquiryPayload: EnquiryContextPayload;
  openEnquiry: (payload?: EnquiryContextPayload) => void;
  closeEnquiry: () => void;
  whatsappModal: { open: boolean; message: string; contextLabel: string };
  openWhatsappPreview: (message: string, contextLabel?: string) => void;
  closeWhatsappPreview: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  compareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
}

const WISHLIST_KEY = "hp.wishlist.v1";
const RECENT_KEY = "hp.recent.v1";
const COMPARE_KEY = "hp.compare.v1";

const SiteStateContext = createContext<SiteStateValue | null>(null);

export function SiteStateProvider({ catalog, children }: { catalog: SiteCatalog; children: ReactNode }) {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryPayload, setEnquiryPayload] = useState<EnquiryContextPayload>({ kind: "TOUR" });
  const [whatsappModal, setWhatsappModal] = useState({ open: false, message: "", contextLabel: "Happiness Projects" });
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    try {
      const w = window.localStorage.getItem(WISHLIST_KEY);
      if (w) setWishlist(JSON.parse(w) as WishlistItem[]);
      const r = window.localStorage.getItem(RECENT_KEY);
      if (r) setRecentlyViewed(JSON.parse(r) as RecentlyViewedItem[]);
      const c = window.localStorage.getItem(COMPARE_KEY);
      if (c) setCompareSlugs((JSON.parse(c) as string[]).slice(0, 3));
    } catch {
      // Ignore storage access errors.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors.
    }
  }, [hydrated, wishlist]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {
      // Ignore storage quota errors.
    }
  }, [hydrated, recentlyViewed]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compareSlugs));
    } catch {
      // Ignore storage quota errors.
    }
  }, [hydrated, compareSlugs]);

  // Global keyboard shortcut (Cmd/Ctrl+K) for search and Escape to close drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setEnquiryOpen(false);
        setWishlistOpen(false);
        setCompareOpen(false);
        setWhatsappModal((prev) => ({ ...prev, open: false }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isWishlisted = useCallback(
    (kind: WishlistKind, slug: string) => wishlist.some((item) => item.kind === kind && item.slug === slug),
    [wishlist],
  );

  const toggleWishlist = useCallback((item: Omit<WishlistItem, "id" | "savedAt">) => {
    let added = false;
    setWishlist((prev) => {
      const exists = prev.find((x) => x.kind === item.kind && x.slug === item.slug);
      if (exists) {
        added = false;
        return prev.filter((x) => x.id !== exists.id);
      }
      added = true;
      return [{ ...item, id: `${item.kind}:${item.slug}`, savedAt: Date.now() }, ...prev].slice(0, 60);
    });
    return added;
  }, []);

  const removeWishlist = useCallback((id: string) => {
    setWishlist((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const clearWishlist = useCallback(() => setWishlist([]), []);

  const trackView = useCallback((item: Omit<RecentlyViewedItem, "viewedAt">) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((x) => !(x.kind === item.kind && x.slug === item.slug));
      return [{ ...item, viewedAt: Date.now() }, ...filtered].slice(0, 10);
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => setRecentlyViewed([]), []);

  const toggleCompare = useCallback((slug: string) => {
    let outcome: "added" | "removed" | "limit" = "added";
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        outcome = "removed";
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 3) {
        outcome = "limit";
        return prev;
      }
      outcome = "added";
      return [...prev, slug];
    });
    return outcome;
  }, []);

  const clearCompare = useCallback(() => setCompareSlugs([]), []);

  const openEnquiry = useCallback((payload?: EnquiryContextPayload) => {
    setEnquiryPayload({ kind: "TOUR", ...payload });
    setEnquiryOpen(true);
  }, []);

  const closeEnquiry = useCallback(() => setEnquiryOpen(false), []);

  const openWhatsappPreview = useCallback((message: string, contextLabel = "Happiness Projects") => {
    setWhatsappModal({ open: true, message, contextLabel });
  }, []);

  const closeWhatsappPreview = useCallback(() => {
    setWhatsappModal((prev) => ({ ...prev, open: false }));
  }, []);

  const value = useMemo<SiteStateValue>(
    () => ({
      catalog,
      wishlist,
      isWishlisted,
      toggleWishlist,
      removeWishlist,
      clearWishlist,
      recentlyViewed,
      trackView,
      clearRecentlyViewed,
      compareSlugs,
      toggleCompare,
      clearCompare,
      enquiryOpen,
      enquiryPayload,
      openEnquiry,
      closeEnquiry,
      whatsappModal,
      openWhatsappPreview,
      closeWhatsappPreview,
      searchOpen,
      setSearchOpen,
      wishlistOpen,
      setWishlistOpen,
      compareOpen,
      setCompareOpen,
      assistantOpen,
      setAssistantOpen,
    }),
    [
      catalog,
      wishlist,
      isWishlisted,
      toggleWishlist,
      removeWishlist,
      clearWishlist,
      recentlyViewed,
      trackView,
      clearRecentlyViewed,
      compareSlugs,
      toggleCompare,
      clearCompare,
      enquiryOpen,
      enquiryPayload,
      openEnquiry,
      closeEnquiry,
      whatsappModal,
      openWhatsappPreview,
      closeWhatsappPreview,
      searchOpen,
      wishlistOpen,
      compareOpen,
      assistantOpen,
    ],
  );

  return <SiteStateContext.Provider value={value}>{children}</SiteStateContext.Provider>;
}

export function useSiteState() {
  const ctx = useContext(SiteStateContext);
  if (!ctx) throw new Error("useSiteState must be used inside SiteStateProvider");
  return ctx;
}
