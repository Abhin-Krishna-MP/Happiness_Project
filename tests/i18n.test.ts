import { describe, expect, it } from "vitest";
import { DICTIONARIES, LOCALIZED_DESTINATIONS } from "@/lib/i18n/dictionaries";

function leafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      out.push(...leafKeys(v as Record<string, unknown>, key));
    } else {
      out.push(key);
    }
  }
  return out.sort();
}

describe("i18n dictionaries & Kerala destination localisations", () => {
  it("keeps identical keys across English, Malayalam, and Hindi", () => {
    const enKeys = leafKeys(DICTIONARIES.en as unknown as Record<string, unknown>);
    expect(leafKeys(DICTIONARIES.ml as unknown as Record<string, unknown>)).toEqual(enKeys);
    expect(leafKeys(DICTIONARIES.hi as unknown as Record<string, unknown>)).toEqual(enKeys);
  });

  it("provides Malayalam and Hindi names for all 8 Kerala destinations", () => {
    const keralaSlugs = ["munnar", "alleppey", "varkala", "wayanad", "thekkady", "kochi", "kumarakom", "athirappilly"];
    for (const slug of keralaSlugs) {
      expect(LOCALIZED_DESTINATIONS.ml[slug]?.name).toBeTruthy();
      expect(LOCALIZED_DESTINATIONS.hi[slug]?.name).toBeTruthy();
    }
  });
});
