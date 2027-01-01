import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login";
import { currentUser, pendingMfaUser } from "@/lib/auth";
import { isDemo } from "@/lib/env";
export const metadata = { title: "Staff sign-in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const u = await currentUser(); if (u && u.role !== "patient") redirect("/admin");
  const code = (await searchParams).step === "code" && !!(await pendingMfaUser());
  return <main className="marble grid min-h-dvh place-items-center px-4 py-10"><div className="w-full max-w-md rounded-3xl border border-rule bg-white-warm p-8 shadow-[0_24px_60px_-30px_#3d2b17aa]"><Image src="/brand/smile-plus-wordmark.webp" alt="Smile Plus Dental Clinic" width={960} height={324} sizes="180px" className="w-44" priority /><h1 className="mb-6 mt-7 text-3xl">{code ? "Confirm it is you" : "Staff sign-in"}</h1>{isDemo() ? <><p>Presentation mode has no passwords. Choose a role in the presentation guide.</p><a href="/demo" className="btn btn-metal mt-5">Open the presentation guide</a></> : <LoginForm step={code ? "code" : "password"} />}<p className="mt-7"><Link href="/en" className="link">Go to the clinic website</Link></p></div></main>;
}
