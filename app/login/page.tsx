import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AUTH_COOKIE, getSessionToken, passwordLoginEnabled } from "@/lib/password-auth";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (!passwordLoginEnabled()) redirect("/");
  const cookieStore = await cookies();
  if (cookieStore.get(AUTH_COOKIE)?.value === getSessionToken()) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 text-slate-900">
      <section className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-7">
          <p className="text-sm font-semibold tracking-wide text-slate-500">HOSTVAULT</p>
          <h1 className="mt-2 text-2xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-500">Enter the password to access your workspace.</p>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}
