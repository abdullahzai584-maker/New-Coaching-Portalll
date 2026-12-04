'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, Lightbulb, Eye, EyeOff } from 'lucide-react';
import Lamp3D from './Lamp3D';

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
const fade = { duration: 0.9, ease: 'easeInOut' } as const;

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

  return (
    <div className="lamp-page relative min-h-screen w-full overflow-hidden">
      {/* Dark room layer (lamp OFF) */}
      <motion.div
        aria-hidden="true"
        className="lamp-bg-dark pointer-events-none absolute inset-0"
        animate={{ opacity: isOn ? 0 : 1 }}
        transition={fade}
      />
      {/* Light glass room layer (lamp ON) */}
      <motion.div
        aria-hidden="true"
        className="lamp-bg-light pointer-events-none absolute inset-0"
        animate={{ opacity: isOn ? 1 : 0 }}
        transition={fade}
      />
      {/* Warm glow that blooms when the lamp turns on */}
      <motion.div
        aria-hidden="true"
        className="lamp-glow pointer-events-none absolute inset-0"
        animate={{ opacity: isOn ? 1 : 0 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:py-12">
        {/* 3D lamp — floats directly on the page, no box */}
        <div className="flex flex-col items-center justify-center">
          <p
            className={`mb-4 text-center text-[11px] uppercase tracking-[0.35em] transition-colors duration-700 sm:text-xs ${
              isOn ? 'text-purple-500' : 'text-purple-300/80'
            }`}
          >
            Pull the string to toggle login
          </p>

          <button
            type="button"
            onClick={() => setIsOn((v) => !v)}
            aria-pressed={isOn}
            aria-label={isOn ? 'Turn lamp off and hide login form' : 'Turn lamp on and show login form'}
            className="lamp-stage group relative block h-[320px] w-full max-w-[360px] cursor-pointer outline-none sm:h-[420px] sm:max-w-[440px] lg:h-[520px] lg:max-w-[520px]"
          >
            <Lamp3D isOn={isOn} />
            <span className="sr-only">Toggle lamp</span>
          </button>

          <div
            className={`mt-4 flex items-center gap-2 text-xs transition-colors duration-700 ${
              isOn ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            <Lightbulb className={`h-4 w-4 ${isOn ? 'text-purple-600' : 'text-purple-300'}`} />
            <span>{isOn ? 'Lamp is on — form unlocked' : 'Lamp is off — click the lamp or string'}</span>
          </div>
        </div>

        {/* Glass form side */}
        <div className="flex items-center justify-center">
          <AnimatePresence mode="wait">
            {isOn ? (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={spring}
                className="lamp-card w-full max-w-md rounded-3xl border border-white/70 bg-white/55 p-5 shadow-xl backdrop-blur-2xl sm:p-6"
              >
                <div className="mb-5 text-center space-y-1">
                  <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/70 bg-purple-100/50 px-3 py-1 text-xs font-medium text-purple-700 backdrop-blur-md">
                    <GraduationCap className="h-3.5 w-3.5" /> Our Coaching ERP
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Welcome Back</h1>
                  <p className="text-xs text-slate-500">Sign in to your coaching portal</p>
                </div>

                <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/60 bg-white/40 p-1 text-[11px] backdrop-blur-md sm:text-xs">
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
                      className={`truncate rounded-xl px-1 py-2 font-medium transition ${
                        loginTab === tab
                          ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-500/25'
                          : 'text-slate-500 hover:text-purple-700'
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
                      <label className="mb-1 block text-xs font-medium text-slate-600">Coaching / Academy Name</label>
                      <input
                        type="text"
                        value={trialName}
                        onChange={(e) => setTrialName(e.target.value)}
                        placeholder="e.g. Apex Coaching Center"
                        className="w-full rounded-xl border border-purple-200/70 bg-white/60 px-3.5 py-2.5 text-sm text-slate-800 backdrop-blur-md focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-300/50"
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Email address</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={loginTab === 'owner' ? 'owner@domain.com' : 'admin / teacher / student email'}
                          className="w-full rounded-xl border border-purple-200/70 bg-white/60 px-3.5 py-2.5 text-sm text-slate-800 backdrop-blur-md focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-300/50"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">Password</label>
                        <div className="relative">
                          <input
                            type={showPass ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full rounded-xl border border-purple-200/70 bg-white/60 px-3.5 py-2.5 pr-10 text-sm text-slate-800 backdrop-blur-md focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-300/50"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            aria-label={showPass ? 'Hide password' : 'Show password'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-purple-600"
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
                    className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/30 transition hover:from-purple-500 hover:to-fuchsia-400 disabled:opacity-50"
                  >
                    {authLoading ? 'Signing in...' : loginTab === 'trial' ? 'Start 2-Day Free Trial' : 'Sign In'}
                  </button>
                </form>

                {toast && (
                  <div className="mt-3 rounded-xl border border-purple-200/70 bg-purple-100/50 px-3 py-2 text-center text-xs text-purple-700 backdrop-blur-md">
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
                className="hidden max-w-sm rounded-3xl border border-white/10 bg-white/5 p-6 text-center text-sm text-slate-300 backdrop-blur-xl lg:block"
              >
                <p className="font-semibold text-slate-100">The room is dark.</p>
                <p className="mt-1 text-slate-400">Click the lamp or pull its string to light up the room and reveal the login form.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
