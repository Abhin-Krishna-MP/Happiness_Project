import Link from "next/link";
import { ArrowRight, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 py-20 text-center text-navy">
      <p className="eyebrow text-teal">404 · Page Not Found</p>
      <h1 className="mt-4 font-display text-display-md font-medium text-navy">
        This route doesn&rsquo;t exist <em className="italic text-teal">yet.</em>
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-navy-500">
        Explore our curated Kerala &amp; India tour packages, fleet vehicles, or head back to the homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
        <Link href="/packages" className="btn-coral">
          <Compass className="h-4 w-4" />
          Explore Journeys <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
