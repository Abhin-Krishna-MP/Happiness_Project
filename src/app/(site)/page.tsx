import { content } from "@/lib/content";
import { Estimator } from "@/components/home/estimator";
import { Journey } from "@/components/journey/journey";

export default async function HomePage() {
  const [settings, places, vehicles, rules] = await Promise.all([
    content.getSettings(),
    content.listDestinations(),
    content.listVehicles(),
    content.listPricingRules(),
  ]);
  const priced = new Set(rules.map((rule) => rule.vehicleSlug));
  return (
    <Journey estimator={
      <Estimator
        destinations={places
          .filter((d) => d.scope === "kerala" || d.approxKmFromThrissur < 1200)
          .map(({ slug, name }) => ({ slug, name }))}
        vehicles={vehicles
          .filter((v) => priced.has(v.slug))
          .map(({ slug, name, seats }) => ({ slug, name, seats }))}
        whatsappE164={settings.whatsappE164}
        phoneE164={settings.phoneE164}
      />
    } />
  );
}
