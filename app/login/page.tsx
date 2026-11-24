"use client";

import { FormEvent, useState } from "react";
import { Dumbbell, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("Authentication service will be connected in the next deployment step.");
    window.setTimeout(() => setLoading(false), 500);
  }

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0d0f] px-5 py-10 text-white"><div className="pointer-events-none absolute inset-0"><div className="orb orb-green" /><div className="orb orb-orange" /></div><div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/10 bg-white/[.04] shadow-2xl backdrop-blur-xl lg:grid-cols-2"><section className="hidden min-h-[620px] flex-col justify-between bg-gradient-to-br from-lime-300/15 via-transparent to-orange-300/10 p-10 lg:flex"><div><div className="mb-16 flex items-center gap-3"><div className="brand-mark"><Dumbbell size={21} /></div><div><p className="font-bold">OUR<span className="text-lime-300">GYM</span></p><p className="text-[10px] uppercase tracking-[.25em] text-white/40">Management portal</p></div></div><p className="max-w-sm text-5xl font-bold leading-[1.05] tracking-tight">Train smarter.<br /><span className="text-lime-300">Manage better.</span></p><p className="mt-6 max-w-sm text-sm leading-6 text-white/50">Everything your gym needs to grow stronger, organized in one powerful workspace.</p></div><div className="flex items-center gap-3 text-sm text-white/50"><ShieldCheck className="text-lime-300" size={18} /> Secure role-based access</div></section><section className="p-7 sm:p-12"><div className="mb-12 lg:hidden"><div className="brand-mark mb-4"><Dumbbell size={21} /></div><p className="font-bold">OUR<span className="text-lime-300">GYM</span></p></div><p className="text-sm font-medium text-lime-300">Welcome back</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Sign in to your portal</h1><p className="mt-3 text-sm text-white/45">Use your registered account to continue.</p><form onSubmit={submit} className="mt-10 space-y-5"><label className="block"><span className="mb-2 block text-xs font-medium text-white/60">Email address</span><span className="relative block"><Mail className="absolute left-3 top-3.5 text-white/35" size={17} /><input required type="email" placeholder="you@example.com" className="field pl-10" /></span></label><label className="block"><span className="mb-2 block text-xs font-medium text-white/60">Password</span><span className="relative block"><LockKeyhole className="absolute left-3 top-3.5 text-white/35" size={17} /><input required type={show ? "text" : "password"} placeholder="••••••••" className="field px-10" /><button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3.5 text-white/35">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label><div className="flex justify-end"><a href="#" className="text-xs text-lime-300">Forgot password?</a></div><button disabled={loading} className="primary-button w-full justify-center">{loading ? "Signing in…" : "Sign in to dashboard"}</button>{message && <p className="rounded-xl border border-lime-300/20 bg-lime-300/10 p-3 text-xs text-lime-200">{message}</p>}</form><p className="mt-10 text-center text-xs text-white/30">Need access? Contact your gym administrator.</p></section></div></main>;
}
