'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, Lightbulb, Eye, EyeOff } from 'lucide-react';

type LoginTab = 'client' | 'trial' | 'owner';

interface LampLoginProps {
  loginTab: LoginTab;
  setLoginTab: (t: LoginTab) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  trialName: string;
  setTrialName: (v: string) => void;
  authLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  toast: string | null;
  hpRef: React.RefObject<HTMLInputElement | null>;
}

const spring = { type: 'spring', stiffness: 200, damping: 20 } as const;

export default function LampLogin({
  loginTab,
  setLoginTab,
  email,
  setEmail,
  password,
  setPassword,
  trialName,
  setTrialName,
  authLoading,
  onSubmit,
  toast,
  hpRef,
}: LampLoginProps) {
  const [isOn, setIsOn] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [pulling, setPulling] = useState(false);

  const toggle = () => {
    setPulling(true);
    setIsOn((v) => !v);
    window.setTimeout(() => setPulling(false), 450);
  };

  return (
    <div className="lamp-page relative min-h-screen w-full overflow-hidden bg-black text-white">
      {/* Ambient room light */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        animate={{ opacity: isOn ? 1 : 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{
          background:
            'radial-gradient(900px 620px at 28% 38%, rgba(251,191,36,0.16), transparent 62%), radial-gradient(700px 520px at 78% 70%, rgba(245,158,11,0.08), transparent 60%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(1200px_800px_at_50%_-20%,rgba(255,255,255,0.04),transparent_60%)]" />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:py-12">
        {/* Lamp side */}
        <div className="flex flex-col items-center justify-center">
          <p className="mb-4 text-center text-[11px] uppercase tracking-[0.35em] text-zinc-500 sm:text-xs">
            Pull the string to toggle login
          </p>

          <button
            type="button"
            onClick={toggle}
            aria-pressed={isOn}
            aria-label={isOn ? 'Turn lamp off and hide login form' : 'Turn lamp on and show login form'}
            className="lamp-button group relative block h-[280px] w-[220px] cursor-pointer outline-none sm:h-[360px] sm:w-[280px] lg:h-[440px] lg:w-[340px]"
          >
            {/* Light cone */}
            <motion.div
              aria-hidden="true"
              className="lamp-cone absolute left-1/2 top-[86px] -translate-x-1/2 sm:top-[112px] lg:top-[138px]"
              animate={{ opacity: isOn ? 1 : 0, scaleY: isOn ? 1 : 0.6 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              style={{ transformOrigin: 'top center' }}
            />

            {/* Floor glow */}
            <motion.div
              aria-hidden="true"
              className="absolute bottom-2 left-1/2 h-10 w-56 -translate-x-1/2 rounded-full blur-2xl sm:w-72"
              animate={{ opacity: isOn ? 0.55 : 0, scale: isOn ? 1 : 0.7 }}
              transition={{ duration: 0.6 }}
              style={{ background: 'radial-gradient(closest-side, rgba(251,191,36,0.55), transparent)' }}
            />

            {/* Lamp SVG */}
            <svg viewBox="0 0 220 300" className="absolute inset-0 h-full w-full" fill="none">
              {/* base */}
              <ellipse cx="110" cy="286" rx="58" ry="9" fill={isOn ? '#3f3f46' : '#27272a'} />
              <rect x="106" y="120" width="8" height="164" rx="4" fill={isOn ? '#52525b' : '#3f3f46'} />
              {/* shade */}
              <motion.g animate={{ rotate: isOn ? 0 : -2 }} transition={spring} style={{ originX: '110px', originY: '90px' }}>
                <path
                  d="M62 92 L158 92 L138 58 L82 58 Z"
                  fill={isOn ? '#fbbf24' : '#3f3f46'}
                  stroke={isOn ? '#fde68a' : '#52525b'}
                  strokeWidth="2"
                />
                <path d="M62 92 L158 92 L150 100 L70 100 Z" fill={isOn ? '#f59e0b' : '#27272a'} />
              </motion.g>
              {/* bulb glow */}
              <motion.circle
                cx="110"
                cy="102"
                r="10"
                fill="#fef3c7"
                animate={{ opacity: isOn ? 1 : 0, scale: isOn ? 1 : 0.4 }}
                transition={spring}
              />
              {/* pull string */}
              <motion.g
                animate={{ y: pulling ? 16 : 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 14 }}
              >
                <line x1="142" y1="100" x2="142" y2="150" stroke={isOn ? '#fbbf24' : '#71717a'} strokeWidth="2" />
                <circle cx="142" cy="156" r="6" fill={isOn ? '#fde68a' : '#a1a1aa'} />
              </motion.g>
            </svg>

            <span className="sr-only">Toggle lamp</span>
          </button>

          <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
            <Lightbulb className={`h-4 w-4 ${isOn ? 'text-amber-300' : 'text-zinc-600'}`} />
            <span>{isOn ? 'Lamp is on — form unlocked' : 'Lamp is off — click the lamp or string'}</span>
          </div>
        </div>

        {/* Form side */}
        <div className="flex items-center justify-center">
          <AnimatePresence mode="wait">
            {isOn ? (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={spring}
                className="lamp-card w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 shadow-2xl backdrop-blur-md sm:p-6"
              >
                <div className="mb-5 text-center space-y-1">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300">
                    <GraduationCap className="h-3.5 w-3.5" /> Our Coaching ERP
                  </div>
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Welcome Back</h1>
                  <p className="text-xs text-zinc-400">Sign in to your coaching portal</p>
                </div>

                <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1 text-[11px] sm:text-xs">
                  {(
                    [
                      ['trial', '2-Day Trial'],
                      ['client', 'Institute / Staff / Student'],
                      ['owner', 'Platform Owner'],
                    ] as [LoginTab, string][]
                  ).map(([tab, label]) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setLoginTab(tab)}
                      className={`truncate rounded-lg px-1 py-2 font-medium transition ${
                        loginTab === tab
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <form onSubmit={onSubmit} className="space-y-3.5">
                  {/* honeypot bot check: must remain empty */}
                  <input
                    ref={hpRef}
                    type="text"
                    name="hp"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                  />
                  {loginTab === 'trial' ? (
                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">Coaching / Academy Name</label>
                      <input
                        type="text"
                        value={trialName}
                        onChange={(e) => setTrialName(e.target.value)}
                        placeholder="e.g. Apex Coaching Center"
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-900/85 px-3.5 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Email address</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={loginTab === 'owner' ? 'owner@domain.com' : 'admin / teacher / student email'}
                          className="w-full rounded-xl border border-zinc-700 bg-zinc-900/85 px-3.5 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Password</label>
                        <div className="relative">
                          <input
                            type={showPass ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full rounded-xl border border-zinc-700 bg-zinc-900/85 px-3.5 py-2.5 pr-10 text-sm focus:border-amber-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            aria-label={showPass ? 'Hide password' : 'Show password'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:text-amber-300"
                          >
                            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:from-amber-300 hover:to-amber-400 disabled:opacity-50"
                  >
                    {authLoading ? 'Signing in...' : loginTab === 'trial' ? 'Start 2-Day Free Trial' : 'Sign In'}
                  </button>
                </form>

                {toast && (
                  <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs text-amber-300">
                    {toast}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="hidden max-w-sm text-center text-sm text-zinc-500 lg:block"
              >
                <p className="text-zinc-300">The room is dark.</p>
                <p className="mt-1">Click the lamp or pull its string to reveal the login form.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
