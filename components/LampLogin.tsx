'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';

// ── Particle live wallpaper ─────────────────────────────────────────────
const ParticleCanvas: React.FC = () => {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type P = { x: number; y: number; vx: number; vy: number; r: number; o: number };
    let particles: P[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;

    const resize = () => {
      canvas.width = canvas.parentElement!.clientWidth;
      canvas.height = canvas.parentElement!.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#0a0a1e');
    grad.addColorStop(0.5, '#1a1a3e');
    grad.addColorStop(1, '#0f0f23');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 2000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.max(1, Math.random() * 2),
      o: Math.random() * 0.5 + 0.1,
    }));

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(150,100,200,${0.3 * (1 - dist / 120)})`;
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180,120,250,${p.o})`;
        ctx.fill();
      }

      timer = setTimeout(animate, 33);
    };

    animate();
    return () => {
      window.removeEventListener('resize', resize);
      if (timer) clearTimeout(timer);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
};

// ── Glass input ──────────────────────────────────────────────────────────
const GlassInput: React.FC<{
  label: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
  required?: boolean;
}> = ({ label, type = 'text', placeholder, value, onChange, required }) => (
  <div className="mb-4">
    <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
    <div className="relative group">
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full rounded-xl border-2 border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition-all duration-200 backdrop-blur-md placeholder-slate-500 focus:border-purple-500/60 focus:bg-white/10"
      />
      {required && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 opacity-50">
          Required
        </span>
      )}
    </div>
  </div>
);

// ── Glass button ─────────────────────────────────────────────────────────
const GlassButton: React.FC<{
  children: React.ReactNode;
  disabled: boolean;
}> = ({ children, disabled }) => (
  <button
    type="submit"
    disabled={disabled}
    className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 py-3 text-sm font-semibold text-white shadow-2xl shadow-purple-400/25 transition-all duration-200 hover:from-purple-500 hover:to-pink-400 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {children}
  </button>
);

// ── Tab button ────────────────────────────────────────────────────────────
const TabButton: React.FC<{
  active: boolean;
  label: string;
  onClick: () => void;
}> = ({ active, label, onClick }) => {
  const base = 'rounded-xl px-3 py-1.5 font-medium transition text-xs sm:text-sm';
  const on = 'bg-gradient-to-r from-purple-500 to-pink-400 text-white shadow-md shadow-purple-400/25';
  const off = 'text-slate-300 hover:text-purple-400';
  return (
    <button type="button" onClick={onClick} className={active ? `${base} ${on}` : `${base} ${off}`}>
      {label}
    </button>
  );
};

// ── Props ────────────────────────────────────────────────────────────────
export interface LampLoginProps {
  loginTab: 'client' | 'trial' | 'owner';
  setLoginTab: (t: 'client' | 'trial' | 'owner') => void;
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

// ── Main component ───────────────────────────────────────────────────────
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
  const [showPassword, setShowPassword] = useState(false);
  const [isLampOn, setIsLampOn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(e);
  };

  return (
    <div className="lamp-page min-h-screen w-full overflow-hidden relative">
      {/* ── Background ── */}
      <div className="absolute inset-0">
        <div
          className="absolute top-0 left-0 w-full h-full"
          style={{ background: 'linear-gradient(180deg, #0d0d20 0%, #0a0a1e 50%, #050510 100%)' }}
        />
        <ParticleCanvas />
        <div
          className="absolute -inset-4 rounded-2xl opacity-5"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(150,50,200,0.08) 0%, transparent 50%), ' +
              'radial-gradient(circle at 80% 80%, rgba(50,150,255,0.05) 0%, transparent 50%)',
          }}
        />
      </div>

      {/* ── Floating accent orbs ── */}
      <div
        className="absolute top-1/2 -translate-y-1/2 left-2 w-96 h-96 rounded-full opacity-5 bg-purple-500 blur-xl"
        style={{ animation: 'float 20s ease-in-out infinite' }}
      />
      <div
        className="absolute bottom-1/2 -translate-x-1/2 right-2 w-64 h-64 rounded-full opacity-5 bg-pink-500 blur-xl"
        style={{ animation: 'float 25s ease-in-out infinite' }}
      />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:py-12">
        {/* ── Glass card ── */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className="lamp-card w-full max-w-md sm:max-w-md lg:max-w-lg rounded-2xl border border-white/20 bg-white/20 backdrop-blur-3xl shadow-3xl shadow-black/20 overflow-hidden"
        >
          {/* Header */}
          <div className="h-16 bg-gradient-to-r from-purple-600 to-pink-500 flex items-center justify-center">
            <h1 className="text-xl font-bold text-white tracking-tight">Our Coaching ERP</h1>
          </div>

          {/* Body */}
          <div className="p-6 space-y-5">
            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1">
              <TabButton
                active={loginTab === 'trial'}
                label="2-Day Trial"
                onClick={() => setLoginTab('trial')}
              />
              <TabButton
                active={loginTab === 'client'}
                label="Institute / Staff / Student"
                onClick={() => setLoginTab('client')}
              />
              <TabButton
                active={loginTab === 'owner'}
                label="Platform Owner"
                onClick={() => setLoginTab('owner')}
              />
            </div>

            {/* Honeypot */}
            <input
              ref={hpRef}
              type="text"
              name="hp"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
            />

            {/* Form fields */}
            {loginTab === 'trial' ? (
              <GlassInput
                label="Coaching / Academy Name"
                type="text"
                placeholder="e.g. Apex Coaching Center"
                value={trialName}
                onChange={(e) => setTrialName(e.target.value)}
                required
              />
            ) : (
              <>
                <GlassInput
                  label="Email address"
                  type="email"
                  placeholder={loginTab === 'owner' ? 'owner@domain.com' : 'admin / teacher / student email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <GlassInput
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <label className="form-checkbox flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPassword}
                      onChange={() => setShowPassword((v) => !v)}
                      className="sr-only"
                    />
                    <span className="relative inline-flex items-center rounded w-4 h-4 border-2 border-white/30 bg-white/5">
                      <span
                        className={`absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-purple-500 transition-transform duration-200 ${showPassword ? 'scale-100' : 'scale-0'}`}
                      />
                    </span>
                    <span className="text-slate-300">Show password</span>
                  </label>
                  <a href="mailto:support@our-service.pk" className="hover:text-purple-400 transition-colors">
                    Forgot password?
                  </a>
                </div>
              </>
            )}

            {/* Submit */}
            <form onSubmit={handleSubmit}>
              <GlassButton disabled={authLoading}>
                {authLoading
                  ? 'Signing in...'
                  : loginTab === 'trial'
                  ? 'Start 2-Day Free Trial'
                  : 'Sign In'}
              </GlassButton>
            </form>

            {/* Toast */}
            {toast && (
              <div className="mt-3 rounded-xl border border-purple-200/70 bg-purple-100/50 px-3 py-2 text-center text-xs text-purple-700 backdrop-blur-md">
                {toast}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-white/10 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Our Coaching ERP. All rights reserved.
          </div>
        </motion.div>

        {/* Lamp toggle */}
        {loginTab !== 'trial' && (
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="absolute bottom-6 left-6 rounded-full border-4 border-white/20 bg-white/5 backdrop-blur-md cursor-pointer"
            onClick={() => setIsLampOn((v) => !v)}
            aria-label={isLampOn ? 'Turn lamp off' : 'Turn lamp on'}
          >
            <Lightbulb className={`h-8 w-8 transition-colors ${isLampOn ? 'text-purple-400' : 'text-slate-500'}`} />
          </motion.div>
        )}
      </div>

      {/* Lamp glow when on */}
      {isLampOn && (
        <motion.div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-80 bg-gradient-to-t from-purple-400 to-pink-300 rounded-3xl opacity-80 blur-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          exit={{ opacity: 0 }}
        />
      )}
    </div>
  );
}
