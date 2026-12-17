import Link from "next/link";
export default function Forbidden() {
  return (<main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ivory p-6 text-center">
    <p className="font-display text-5xl text-navy">No access</p><p className="max-w-sm text-navy-500">Your role doesn&rsquo;t include this area. Ask the owner if you need it.</p>
    <Link href="/admin" className="btn-primary">Back to dashboard</Link></main>);
}
