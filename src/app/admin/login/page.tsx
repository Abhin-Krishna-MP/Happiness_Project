import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { currentUser } from "@/server/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald via-emerald-900 to-navy p-4">
      <div className="w-full max-w-md rounded-2xl bg-ivory-50 p-7 shadow-lift sm:p-9">
        <Logo />
        <h1 className="mt-6 font-display text-4xl text-navy">Staff sign in</h1>
        <p className="mt-1 text-sm text-navy-500">Happiness Projects administration</p>
        <LoginForm />
      </div>
    </main>
  );
}
