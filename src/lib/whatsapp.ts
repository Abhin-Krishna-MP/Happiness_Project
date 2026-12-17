/** Build a wa.me click-to-chat link with a prefilled message (official, no automation). */
export function whatsappLink(numberE164: string, message: string) {
  const n = numberE164.replace(/[^\d]/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
}

export const waMessages = {
  general: () => "Hello Happiness Projects, I'd like to plan something with you.",
  package: (title: string, url?: string) => `Hello Happiness Projects, I'm interested in the "${title}" package.${url ? `\n${url}` : ""}\nPlease share details and availability.`,
  vehicle: (name: string) => `Hello Happiness Projects, I'd like to enquire about the ${name}.\nPickup:\nDestination:\nDates:\nPassengers:`,
  event: (kind?: string) => `Hello Happiness Projects, I'd like to plan ${kind ? `a ${kind}` : "an event"}.\nDate:\nLocation:\nExpected guests:`,
};
