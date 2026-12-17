import { MessageCircle } from "lucide-react";

export function WhatsAppFab({ href }: { href: string }) {
  return (
    <a
      href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-4 right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-[#1f9d55] pl-4 pr-4 text-white shadow-lift transition-all hover:pr-5 sm:bottom-6 sm:right-6"
    >
      <MessageCircle className="h-6 w-6" />
      <span className="hidden text-sm font-semibold sm:inline">WhatsApp</span>
    </a>
  );
}
