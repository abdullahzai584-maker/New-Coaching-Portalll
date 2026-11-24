"use client";

import { useState } from "react";
import { Activity, Bell, CalendarDays, ChevronDown, Dumbbell, Users, WalletCards, TrendingUp, Menu, X } from "lucide-react";

const stats = [
  { label: "Total Members", value: "1,248", change: "+12.5%", icon: Users },
  { label: "Monthly Revenue", value: "₨ 842,500", change: "+8.2%", icon: WalletCards },
  { label: "Today’s Attendance", value: "186", change: "+4.6%", icon: Activity },
  { label: "Active Trainers", value: "24", change: "+2 new", icon: Dumbbell },
];

const activity = [
  ["Muhammad Ahmed", "Renewed Premium Membership", "2 min ago", "MA"],
  ["Ayesha Khan", "Checked in at Main Branch", "18 min ago", "AK"],
  ["Usman Ali", "Booked Personal Training", "32 min ago", "UA"],
];

export default function DashboardPage() {
  const [open, setOpen] = useState(false);
  return (
    <main className="min-h-screen bg-[#0b0d0f] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden"><div className="orb orb-green" /><div className="orb orb-orange" /></div>
      <aside className={`fixed inset-y-0 left-0 z-30 w-72 border-r border-white/10 bg-[#101316]/95 p-6 backdrop-blur-xl transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-10 flex items-center justify-between"><div className="flex items-center gap-3"><div className="brand-mark"><Dumbbell size={21} /></div><div><p className="font-bold tracking-tight">OUR<span className="text-lime-300">GYM</span></p><p className="text-[10px] uppercase tracking-[0.25em] text-white/40">Management portal</p></div></div><button className="lg:hidden" onClick={() => setOpen(false)}><X /></button></div>
        <nav className="space-y-2 text-sm">{["Dashboard", "Members", "Trainers", "Memberships", "Attendance", "Payments", "Reports"].map((item, i) => <a key={item} className={`nav-item ${i === 0 ? "nav-active" : ""}`} href="#"><span>{[Activity, Users, Dumbbell, WalletCards, CalendarDays, WalletCards, TrendingUp][i] && (() => { const Icon = [Activity, Users, Dumbbell, WalletCards, CalendarDays, WalletCards, TrendingUp][i]; return <Icon size={18} /> })()}</span>{item}</a>)}</nav>
        <div className="mt-auto hidden rounded-2xl border border-lime-300/20 bg-lime-300/10 p-4 lg:block"><p className="text-xs font-semibold text-lime-200">Growth tip</p><p className="mt-2 text-xs leading-5 text-white/60">Your retention is up this month. Consider a renewal campaign.</p></div>
      </aside>
      <section className="relative lg:pl-72"><header className="flex h-20 items-center justify-between border-b border-white/10 px-5 sm:px-8"><button className="lg:hidden" onClick={() => setOpen(true)}><Menu /></button><div className="hidden sm:block"><p className="text-sm text-white/50">Monday, 24 November 2026</p><h1 className="text-xl font-semibold">Good morning, Abdullah <span>✦</span></h1></div><div className="flex items-center gap-4"><button className="relative rounded-xl border border-white/10 p-2.5"><Bell size={18} /><span className="notification-dot" /></button><div className="flex items-center gap-3 border-l border-white/10 pl-4"><div className="avatar">AO</div><div className="hidden sm:block"><p className="text-sm font-medium">Abdullah Owner</p><p className="text-xs text-white/40">Owner</p></div><ChevronDown size={16} className="text-white/40" /></div></div></header><div className="p-5 sm:p-8"><div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="mb-2 text-sm font-medium text-lime-300">Overview</p><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Your gym at a glance</h2><p className="mt-2 text-sm text-white/45">Monitor performance, members and daily operations.</p></div><button className="primary-button"><span>+</span> Add new member</button></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, change, icon: Icon }) => <div className="glass-card stat-card" key={label}><div className="mb-6 flex items-start justify-between"><div className="icon-box"><Icon size={19} /></div><span className="trend">{change}</span></div><p className="text-sm text-white/45">{label}</p><p className="mt-1 text-2xl font-bold tracking-tight">{value}</p></div>)}</div><div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]"><div className="glass-card p-6"><div className="mb-6 flex items-center justify-between"><div><h3 className="font-semibold">Revenue overview</h3><p className="mt-1 text-xs text-white/40">Monthly performance · PKR</p></div><select className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70"><option>Last 6 months</option></select></div><div className="chart-area"><div className="chart-line" /><div className="chart-bars">{[35, 52, 45, 70, 62, 88, 76, 94, 81, 100, 91, 108].map((h, i) => <div key={i} className="bar" style={{ height: `${h * 0.68}%` }} />)}</div></div><div className="mt-4 flex justify-between text-xs text-white/30"><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span></div></div><div className="glass-card p-6"><div className="mb-6 flex items-center justify-between"><div><h3 className="font-semibold">Recent activity</h3><p className="mt-1 text-xs text-white/40">Live member updates</p></div><button className="text-xs text-lime-300">View all</button></div><div className="space-y-5">{activity.map(([name, action, time, initials]) => <div className="flex items-center gap-3" key={name}><div className="avatar small">{initials}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{name}</p><p className="truncate text-xs text-white/40">{action}</p></div><span className="whitespace-nowrap text-[10px] text-white/30">{time}</span></div>)}</div></div></div></div></section>
    </main>
  );
}
