'use client';
import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  LayoutDashboard,
  Users,
  CalendarClock,
  QrCode,
  Wallet,
  Award,
  BookOpen,
  UserCheck,
  Download,
  Megaphone,
  Activity,
  Bot,
  LogOut,
  Lock,
  Unlock,
  Printer,
  Sparkles,
  Pencil,
  AlertTriangle,
  MessageSquareShare,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  UserMinus,
  CalendarOff,
} from 'lucide-react';
import ThreeBackground from './ThreeBackground';

const OWNER_WHATSAPP_DISPLAY = '03213091550';

function normalizePKPhone(phone: string) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0')) return '92' + digits.slice(1);
  return '92' + digits;
}

export default function CoachingApp() {
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [ownerSys, setOwnerSys] = useState<any>(null);
  const [workspacesCount, setWorkspacesCount] = useState(0);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [lockScreen, setLockScreen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Login Form States
  const [loginMode, setLoginMode] = useState<'portal' | 'trial'>('portal');
  const [email, setEmail] = useState('abdullah.owner@ourcoaching.pk');
  const [password, setPassword] = useState('');
  const [trialUser, setTrialUser] = useState('');
  const [loading, setLoading] = useState(false);

  // AI Widget
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiMsgs, setAiMsgs] = useState<{ from: 'ai' | 'me'; text: string }[]>([
    {
      from: 'ai',
      text: '👋 Salam! Main Our Coaching™ AI hoon. ALERT, syllabus, test generator, doubts, weak students, leaves ya fees ke liye poochein!',
    },
  ]);

  // Client / Teacher Add & Edit States
  const [stuForm, setStuForm] = useState({
    name: '',
    guardian: '',
    email: '',
    password: '',
    batch: '10th Science',
    phone: '',
    monthlyFee: 3500,
    feeStatus: 'Pending',
  });
  const [editingStudent, setEditingStudent] = useState<any>(null);

  const [batchForm, setBatchForm] = useState({
    name: '',
    className: '10th Grade',
    timing: '04:00 PM - 06:00 PM',
    days: 'Mon - Sat',
    teacher: '',
    fee: 3500,
  });
  const [editingBatch, setEditingBatch] = useState<any>(null);

  const [testForm, setTestForm] = useState({
    title: '',
    studentName: '',
    batch: '10th Science',
    obtainedMarks: 85,
    totalMarks: 100,
  });
  const [editingTest, setEditingTest] = useState<any>(null);

  // 1-Click Test Generator State
  const [genChapter, setGenChapter] = useState('Chapter 1 - Quadratic Equations');
  const [genBatch, setGenBatch] = useState('10th Science');
  const [genQuestions, setGenQuestions] = useState<string[]>([]);

  const [noteForm, setNoteForm] = useState({
    title: '',
    type: 'Homework',
    batch: '10th Science',
    fileUrl: '',
    dueDate: '2026-11-30',
  });

  // Syllabus Tracker State
  const [syllabusForm, setSyllabusForm] = useState({
    batch: '10th Science',
    subject: 'Mathematics',
    topic: '',
  });

  // Doubt Box State
  const [doubtForm, setDoubtForm] = useState({
    studentName: '',
    batch: '10th Science',
    question: '',
  });
  const [doubtReplies, setDoubtReplies] = useState<Record<string, string>>({});

  // Teacher Leave State
  const [leaveForm, setLeaveForm] = useState({
    teacherName: '',
    batch: '10th Science',
    date: '2026-11-25',
    reason: '',
  });

  const [tchForm, setTchForm] = useState({
    name: '',
    email: '',
    password: '',
    subject: '',
    schedule: '04:00 PM - 07:00 PM',
    salary: 45000,
  });
  const [editingTeacher, setEditingTeacher] = useState<any>(null);

  const [challanForm, setChallanForm] = useState({
    studentName: '',
    batch: '10th Science',
    amount: 3500,
    status: 'Pending',
    method: 'JazzCash / Cash',
  });
  const [editingChallan, setEditingChallan] = useState<any>(null);

  // Owner Forms
  const [cltForm, setCltForm] = useState({
    instituteName: '',
    ownerEmail: '',
    ownerPass: '',
    whatsapp: '',
    planName: 'Pro Coaching',
    studentLimit: 300,
    monthlyFeeAmount: 15000,
    status: 'Active',
    billingStatus: 'Paid',
  });
  const [annForm, setAnnForm] = useState({ title: '', message: '' });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3800);
  };

  const setTheme = (t: string) => {
    document.documentElement.setAttribute('data-theme', t);
  };

  const loadWorkspace = async () => {
    try {
      const res = await fetch('/api/coaching');
      const json = await res.json();
      if (json.locked) {
        setLockScreen(json.reason);
        return;
      }
      if (json.ok && json.user) {
        setUser(json.user);
        setData(json.data || {});
        setAnnouncements(json.announcements || []);
        if (json.user.role === 'Owner') {
          const oRes = await fetch('/api/owner');
          const oJson = await oRes.json();
          if (oJson.ok) {
            setOwnerSys(oJson.sys);
            setWorkspacesCount(oJson.workspacesCount || 0);
          }
          setActiveTab('owner_clients');
        } else {
          setActiveTab('dashboard');
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload =
        loginMode === 'trial'
          ? { email: email || 'trail@ourcoaching.pk', password, username: trialUser }
          : { email, password };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setLoading(false);

      if (json.locked) {
        setLockScreen(json.reason);
        return;
      }
      if (!json.ok) {
        notify(json.message || 'Login failed');
        return;
      }

      setPassword('');
      const loggedUser = json.user || {
        name: trialUser || 'Muhammad Abdullah',
        email,
        role: email.toLowerCase().includes('owner') ? 'Owner' : 'ClientAdmin',
        isTrial: loginMode === 'trial',
      };
      setUser(loggedUser);
      setData(json.data || {});
      setActiveTab(loggedUser.role === 'Owner' ? 'owner_clients' : 'dashboard');
      notify(`Welcome ${loggedUser.name}!`);
      loadWorkspace();
    } catch {
      setLoading(false);
      notify('Login error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setData(null);
    setOwnerSys(null);
    setLockScreen(null);
    setLoginMode('portal');
    setEmail('abdullah.owner@ourcoaching.pk');
    setPassword('');
  };

  const sendCoachingAction = async (action: string, payload: any) => {
    const res = await fetch('/api/coaching', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json();
    if (!json.ok) {
      notify(json.message || 'Action failed');
      return;
    }
    setData(json.data);
    notify('Saved to database!');
  };

  const sendAttendanceAction = async (payload: any) => {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.ok) {
      notify(json.message || 'Attendance error');
      return;
    }
    if (json.message) notify(json.message);
    if (json.data) setData(json.data);
  };

  const sendParentAbsentMsg = (student: any) => {
    const pkPhone = normalizePKPhone(student.phone);
    const text = `Assalam-o-Alaikum ${student.guardian || 'Parent'}, aapke bache/bachi ${student.name} (Batch: ${student.batch}) ki aaj coaching se Absent mark hui hai. Meharbani farma kar rabta karein.`;
    if (!pkPhone) {
      notify(`Parent phone number missing for ${student.name}. Edit student to add phone.`);
      return;
    }
    window.open(`https://wa.me/${pkPhone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    notify(`1-Click message opened for ${student.name}'s parent (${student.phone})`);
  };

  const generateQuickTest = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = [
      `Q1 (MCQ): ${genChapter} mein key formula ya rule kaunsa hai? (A) Option 1  (B) Option 2  (C) Option 3  (D) Option 4`,
      `Q2 (MCQ): ${genChapter} ka practical application kis case mein hota hai?`,
      `Q3 (Short): ${genChapter} ki main definition example ke sath likhein. (3 Marks)`,
      `Q4 (Short): ${genChapter} mein common mistake kya hoti hai aur us se kaise bachein? (3 Marks)`,
      `Q5 (Long): ${genChapter} ka complete step-by-step problem solve karein. (6 Marks)`,
    ];
    setGenQuestions(qs);
    notify('1-Click Test Sheet generated!');
  };

  const sendOwnerAction = async (action: string, payload: any = {}) => {
    const res = await fetch('/api/owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json();
    if (json.ok) {
      setOwnerSys(json.sys);
      setWorkspacesCount(json.workspacesCount || 0);
      notify('Owner action updated!');
    }
  };

  const exportStudentsCSV = () => {
    const rows = [['ID', 'Name', 'Batch', 'Phone', 'Absents', 'Monthly Fee', 'Fee Status', 'Attendance']];
    (data?.students || []).forEach((s: any) => {
      rows.push([s.id, s.name, s.batch, s.phone, s.absentCount || 0, s.monthlyFee, s.feeStatus, s.todayAttendance]);
    });
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'coaching_report.csv';
    a.click();
    notify('CSV report downloaded!');
  };

  const askAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const q = aiInput;
    setAiMsgs((p) => [...p, { from: 'me', text: q }]);
    setAiInput('');

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: q,
        role: user?.role || 'Visitor',
        stats: {
          students: data?.students?.length || 0,
          pendingFees: data?.challans?.filter((c: any) => c.status === 'Pending').length || 0,
        },
      }),
    });
    const json = await res.json();
    setAiMsgs((p) => [...p, { from: 'ai', text: json.reply }]);
  };

  if (lockScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5 relative">
        <ThreeBackground />
        <div className="glass-card max-w-lg w-full rounded-3xl p-8 border-2 border-rose-500/60 text-center space-y-4">
          <ShieldAlert className="w-14 h-14 text-rose-500 mx-auto animate-pulse" />
          <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 text-xs font-extrabold">PORTAL LOCKED</span>
          <h1 className="text-2xl font-black">Access Suspended by Our Coaching™</h1>
          <p className="text-sm text-slate-300 leading-relaxed">{lockScreen}</p>
          <p className="text-xs text-slate-400">
            WhatsApp Support: <strong>{OWNER_WHATSAPP_DISPLAY}</strong> • Email: <strong>abdullah.owner@ourcoaching.pk</strong>
          </p>
          <button type="button" onClick={handleLogout} className="px-6 py-3 rounded-xl bg-rose-600 text-xs font-bold">
            ← Return to Login
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col justify-between p-4 sm:p-8 relative">
        <ThreeBackground />
        {toast && <div className="fixed top-5 right-5 z-50 glass-card px-4 py-3 rounded-2xl border-l-4 border-indigo-500 text-xs font-bold">{toast}</div>}

        <header className="max-w-6xl w-full mx-auto flex items-center justify-between glass-card px-5 py-3 rounded-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-theme-gradient flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-black text-base sm:text-lg">Our Coaching™</h1>
              <p className="text-[10px] text-slate-400">3D Coaching Management ERP</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {['blue', 'emerald', 'rose', 'amber', 'pink'].map((c) => (
              <button key={c} type="button" onClick={() => setTheme(c)} className={`w-4 h-4 rounded-full bg-${c === 'blue' ? 'indigo' : c}-500`} />
            ))}
          </div>
        </header>

        <main className="max-w-5xl w-full mx-auto grid lg:grid-cols-12 gap-8 items-center my-10">
          <div className="lg:col-span-6 space-y-4">
            <span className="px-3 py-1 rounded-full glass-card text-xs font-bold text-indigo-400">3D Live Wallpaper &amp; Mouse Tracking</span>
            <h2 className="text-3xl sm:text-5xl font-black leading-tight">
              Smart Coaching ERP <br />
              <span
                style={{
                  backgroundImage: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Built for Results.
              </span>
            </h2>
            <p className="text-sm text-slate-300">
              Complete coaching suite for <strong>Owner</strong>, <strong>Coaching Admin</strong>, <strong>Teachers</strong>, and <strong>Students</strong> with IP attendance lock, ALERTs, syllabus tracker, test generator, doubt box, weak student spotter, leaves, fees &amp; AI guide.
            </p>
          </div>

          <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-900/90 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('portal');
                  setEmail('abdullah.owner@ourcoaching.pk');
                  setPassword('');
                }}
                className={`py-2.5 rounded-xl transition ${loginMode === 'portal' ? 'bg-theme-gradient text-white' : 'text-slate-400'}`}
              >
                👑 Owner / Staff / Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('trial');
                  setEmail('trail@ourcoaching.pk');
                  setPassword('');
                }}
                className={`py-2.5 rounded-xl transition ${loginMode === 'trial' ? 'bg-amber-500 text-white' : 'text-slate-400'}`}
              >
                ⏳ 4-Day Free Trial
              </button>
            </div>

            <form onSubmit={handleLogin} autoComplete="off" className="space-y-4 text-xs">
              {loginMode === 'trial' && (
                <div>
                  <label className="font-bold block mb-1 text-amber-400">Your Name / Coaching Name (4-Day IP Tally)</label>
                  <input required autoComplete="off" value={trialUser} onChange={(e) => setTrialUser(e.target.value)} placeholder="e.g. Sir Bilal Coaching" className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 outline-none" />
                </div>
              )}

              <div>
                <label className="font-bold block mb-1">Email Address</label>
                <input type="email" name="oc_email_field" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="abdullah.owner@ourcoaching.pk" className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 outline-none" />
              </div>

              <div>
                <label className="font-bold block mb-1">Password</label>
                <input type="password" name="oc_pass_field" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 outline-none" />
              </div>

              <button disabled={loading} type="submit" className="w-full py-3.5 rounded-xl bg-theme-gradient font-extrabold text-sm shadow-lg">
                {loading ? 'Signing In...' : loginMode === 'trial' ? 'Start 4-Day Trial' : 'Sign In to Portal'}
              </button>
            </form>
          </div>
        </main>

        <footer className="text-center text-xs text-slate-500">© 2026 Our Coaching™ Enterprise Portal</footer>
      </div>
    );
  }

  const isOwner = user.role === 'Owner';
  const highAbsentStudents = (data?.students || []).filter(
    (s: any) => Number(s.absentCount || 0) >= 3 || s.todayAttendance === 'Absent'
  );

  const weakStudents = (data?.tests || []).filter((t: any) => {
    const tot = Number(t.totalMarks || 100);
    const obt = Number(t.obtainedMarks || 0);
    return tot > 0 && (obt / tot) * 100 < 50;
  });

  const syllabusList = data?.syllabus || [];
  const completedSyllabusCount = syllabusList.filter((item: any) => item.completed).length;
  const syllabusPercent = syllabusList.length > 0 ? Math.round((completedSyllabusCount / syllabusList.length) * 100) : 0;

  const doubtsList = data?.doubts || [];
  const leavesList = data?.leaves || [];

  const navItems = isOwner
    ? [
        { id: 'owner_clients', label: 'All Clients & Status', icon: Users },
        { id: 'owner_control', label: 'Trial & Kill-Switch', icon: ShieldAlert },
        { id: 'owner_billing', label: 'Billing & Revenue', icon: Wallet },
        { id: 'owner_plans', label: 'Plan & Limits', icon: Sparkles },
        { id: 'owner_health', label: 'Usage & Health', icon: Activity },
        { id: 'owner_logs', label: 'IP & Activity Logs', icon: QrCode },
        { id: 'owner_support', label: 'Notices & Support', icon: Megaphone },
      ]
    : [
        { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
        { id: 'alert', label: 'ALERT', icon: AlertTriangle },
        { id: 'students', label: 'Students & Profiles', icon: Users },
        { id: 'batches', label: 'Batches & Timetable', icon: CalendarClock },
        { id: 'attendance', label: 'Attendance (IP Lock)', icon: QrCode },
        { id: 'syllabus', label: 'Syllabus Tracker', icon: ClipboardList },
        { id: 'fees', label: 'Fees & Invoices', icon: Wallet },
        { id: 'exams', label: 'Exams & Test Gen', icon: Award },
        { id: 'notes', label: 'Homework & Doubt Box', icon: BookOpen },
        { id: 'weak_students', label: 'Weak Students', icon: UserMinus },
        { id: 'teachers', label: 'Teachers & Staff', icon: UserCheck },
        { id: 'leaves', label: 'Teacher Leaves', icon: CalendarOff },
        { id: 'reports', label: 'Reports & Export', icon: Download },
        { id: 'plan', label: 'Trial / Plan Status', icon: Sparkles },
      ];

  const paidRevenue = (ownerSys?.clients || [])
    .filter((c: any) => c.billingStatus === 'Paid')
    .reduce((sum: number, c: any) => sum + Number(c.monthlyFeeAmount || 0), 0);
  const unpaidRevenue = (ownerSys?.clients || [])
    .filter((c: any) => c.billingStatus !== 'Paid')
    .reduce((sum: number, c: any) => sum + Number(c.monthlyFeeAmount || 0), 0);

  const totalSalaries = (data?.teachers || []).reduce((sum: number, t: any) => sum + Number(t.salary || 0), 0);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative">
      <ThreeBackground />
      {toast && <div className="fixed top-5 right-5 z-50 glass-card px-4 py-3 rounded-2xl border-l-4 border-emerald-500 text-xs font-bold">{toast}</div>}

      <aside className="lg:w-64 glass-card border-r border-slate-800 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-theme-gradient flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-sm truncate">{user.name}</h2>
              <span className="text-[10px] font-extrabold uppercase text-amber-400">{user.role}</span>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto text-xs font-bold">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition ${
                    activeTab === item.id ? 'bg-theme-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center gap-2">
          <button type="button" onClick={() => setAiOpen(!aiOpen)} className="flex-1 py-2.5 rounded-xl bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center gap-1.5">
            <Bot className="w-4 h-4" /> AI Assistant
          </button>
          <button type="button" onClick={handleLogout} className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
        {!isOwner && (
          <div className="glass-card rounded-2xl p-4 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-black text-amber-400">
                {user.isTrial
                  ? `⏳ Trial Active (4 Days + ${data?.trialExtraDays || 0} Extra Days)`
                  : `💎 Plan: ${data?.planName || 'Starter Coaching'}`}
              </span>
              <span className="text-slate-400 ml-3">
                Students Usage: <strong>{data?.students?.length || 0} / {data?.studentLimit || 150}</strong>
              </span>
            </div>
            <button type="button" onClick={() => setActiveTab('plan')} className="px-3.5 py-1.5 rounded-xl bg-theme-gradient font-bold">
              Upgrade / Plan Status
            </button>
          </div>
        )}

        {!isOwner && announcements.length > 0 && (
          <div className="glass-card rounded-2xl p-3.5 border-l-4 border-indigo-500 text-xs">
            <p className="font-extrabold text-indigo-400">📢 {announcements[0].title}</p>
            <p className="text-slate-300 mt-0.5">{announcements[0].message}</p>
          </div>
        )}

        {isOwner && activeTab === 'owner_clients' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">All Clients / Tenants List</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOwnerAction('CREATE_CLIENT', cltForm);
                setCltForm({
                  instituteName: '',
                  ownerEmail: '',
                  ownerPass: '',
                  whatsapp: '',
                  planName: 'Pro Coaching',
                  studentLimit: 300,
                  monthlyFeeAmount: 15000,
                  status: 'Active',
                  billingStatus: 'Paid',
                });
              }}
              className="glass-card rounded-3xl p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs"
            >
              <input required placeholder="Coaching Name" value={cltForm.instituteName} onChange={(e) => setCltForm({ ...cltForm, instituteName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required type="email" placeholder="Client Email" value={cltForm.ownerEmail} onChange={(e) => setCltForm({ ...cltForm, ownerEmail: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Password" value={cltForm.ownerPass} onChange={(e) => setCltForm({ ...cltForm, ownerPass: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="WhatsApp" value={cltForm.whatsapp} onChange={(e) => setCltForm({ ...cltForm, whatsapp: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <select value={cltForm.status} onChange={(e) => setCltForm({ ...cltForm, status: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700">
                <option value="Active">Active</option>
                <option value="Trial">Trial</option>
                <option value="Expired">Expired</option>
                <option value="Suspended">Suspended</option>
              </select>
              <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Create Client</button>
            </form>

            <div className="glass-card rounded-3xl p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2">Institute</th>
                    <th className="py-2">Email / Pass</th>
                    <th className="py-2">Plan &amp; Limit</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Change Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(ownerSys?.clients || []).map((c: any) => (
                    <tr key={c.clientId}>
                      <td className="py-3 font-bold">{c.instituteName}</td>
                      <td className="py-3 font-mono">{c.ownerEmail} / {c.ownerPass}</td>
                      <td className="py-3">{c.planName} ({c.studentLimit} stu)</td>
                      <td className="py-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${c.status === 'Active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-600 text-white'}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1">
                        {['Active', 'Trial', 'Expired', 'Suspended'].map((st) => (
                          <button key={st} type="button" onClick={() => sendOwnerAction('SET_CLIENT_STATUS', { clientId: c.clientId, status: st })} className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-[10px] font-bold">
                            {st}
                          </button>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isOwner && activeTab === 'owner_control' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Trial &amp; Subscription Control (Kill-Switch)</h2>
            <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-sm">Global 4-Day Trial Demo</h3>
                <p className="text-xs text-slate-400">Extra Days Granted: +{ownerSys?.trialExtraDays || 0} • Status: {ownerSys?.trialKilled ? 'Locked' : 'Open'}</p>
              </div>
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={() => sendOwnerAction('EXTEND_GLOBAL_TRIAL', { days: 2 })} className="px-3.5 py-2 rounded-xl bg-indigo-600 font-bold">+ Extend 2 Days</button>
                <button type="button" onClick={() => sendOwnerAction('TOGGLE_TRIAL_KILL')} className="px-3.5 py-2 rounded-xl bg-rose-600 font-bold">{ownerSys?.trialKilled ? 'Unlock Trial' : 'Kill Trial'}</button>
              </div>
            </div>

            <div className="glass-card rounded-3xl p-5 space-y-3 text-xs">
              {(ownerSys?.clients || []).map((c: any) => (
                <div key={c.clientId} className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">{c.instituteName} <span className="text-amber-400">({c.status})</span></p>
                    <p className="text-slate-400">Trial Days Left: {c.trialDaysLeft || 0}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => sendOwnerAction('EXTEND_CLIENT_TRIAL', { clientId: c.clientId, days: 4 })} className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-400 font-bold">+4d Trial</button>
                    <button type="button" onClick={() => sendOwnerAction('SET_CLIENT_STATUS', { clientId: c.clientId, status: c.status === 'Killed' ? 'Active' : 'Killed' })} className={`px-3.5 py-1.5 rounded-xl font-extrabold ${c.status === 'Killed' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                      {c.status === 'Killed' ? 'Unlock Account' : '⚡ Lock / Kill Account'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isOwner && activeTab === 'owner_billing' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Billing &amp; Revenue Overview</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Paid Recurring Revenue</p><h3 className="text-2xl font-black text-emerald-400 mt-1">PKR {paidRevenue.toLocaleString()}</h3></div>
              <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Unpaid / Pending Dues</p><h3 className="text-2xl font-black text-rose-400 mt-1">PKR {unpaidRevenue.toLocaleString()}</h3></div>
              <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Total Clients</p><h3 className="text-2xl font-black mt-1">{ownerSys?.clients?.length || 0}</h3></div>
            </div>
            <div className="glass-card rounded-3xl p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b border-slate-800 text-slate-400"><th className="py-2">Client</th><th className="py-2">Monthly Fee</th><th className="py-2">Invoice Status</th><th className="py-2 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(ownerSys?.clients || []).map((c: any) => (
                    <tr key={c.clientId}>
                      <td className="py-3 font-bold">{c.instituteName}</td>
                      <td className="py-3">{c.monthlyFee}</td>
                      <td className="py-3"><span className={`px-2 py-1 rounded-full text-[10px] font-bold ${c.billingStatus === 'Paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>{c.billingStatus}</span></td>
                      <td className="py-3 text-right"><button type="button" onClick={() => sendOwnerAction('TOGGLE_BILLING_STATUS', { clientId: c.clientId })} className="px-3 py-1 rounded-lg bg-indigo-600 font-bold">Toggle Paid/Unpaid</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isOwner && activeTab === 'owner_plans' && (
          <div className="glass-card rounded-3xl p-5 space-y-4 text-xs">
            <h2 className="text-xl font-black">Plan &amp; Feature Limits</h2>
            {(ownerSys?.clients || []).map((c: any) => (
              <div key={c.clientId} className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-bold text-sm">{c.instituteName}</p><p className="text-slate-400">Current: {c.planName} • Max Students: {c.studentLimit}</p></div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => sendOwnerAction('UPDATE_PLAN_LIMIT', { clientId: c.clientId, planName: 'Starter', studentLimit: 100 })} className="px-3 py-1.5 rounded-xl bg-slate-800 font-bold">Starter (100)</button>
                  <button type="button" onClick={() => sendOwnerAction('UPDATE_PLAN_LIMIT', { clientId: c.clientId, planName: 'Pro', studentLimit: 500 })} className="px-3 py-1.5 rounded-xl bg-indigo-600 font-bold">Pro (500)</button>
                  <button type="button" onClick={() => sendOwnerAction('UPDATE_PLAN_LIMIT', { clientId: c.clientId, planName: 'Enterprise', studentLimit: 2000 })} className="px-3 py-1.5 rounded-xl bg-emerald-600 font-bold">Enterprise (2000)</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {isOwner && activeTab === 'owner_health' && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-2xl p-5"><p className="text-xs text-slate-400">Database &amp; API Health</p><h3 className="text-xl font-black text-emerald-400 mt-1">100% Online</h3></div>
            <div className="glass-card rounded-2xl p-5"><p className="text-xs text-slate-400">Active Workspaces</p><h3 className="text-2xl font-black mt-1">{workspacesCount}</h3></div>
            <div className="glass-card rounded-2xl p-5"><p className="text-xs text-slate-400">Tracked Trial IPs</p><h3 className="text-2xl font-black text-amber-400 mt-1">{ownerSys?.trialIpRegistry?.length || 0}</h3></div>
          </div>
        )}

        {isOwner && activeTab === 'owner_logs' && (
          <div className="glass-card rounded-3xl p-5 overflow-x-auto text-xs space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black">IP / Access &amp; Activity Logs</h2>
              <button type="button" onClick={() => sendOwnerAction('RESET_TRIAL_IPS')} className="px-3 py-1.5 rounded-xl bg-slate-800 font-bold">Reset Trial IPs</button>
            </div>
            <table className="w-full text-left">
              <thead><tr className="border-b border-slate-800 text-slate-400"><th className="py-2">Time</th><th className="py-2">User</th><th className="py-2">Action</th><th className="py-2">IP</th></tr></thead>
              <tbody className="divide-y divide-slate-800/60">
                {(ownerSys?.activityLogs || []).slice().reverse().map((l: any, idx: number) => (
                  <tr key={idx}><td className="py-2.5 text-slate-400">{l.time}</td><td className="py-2.5 font-bold">{l.actor}</td><td className="py-2.5">{l.action}</td><td className="py-2.5 font-mono text-indigo-400">{l.ip}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isOwner && activeTab === 'owner_support' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Support / Announcements to Clients</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOwnerAction('SEND_ANNOUNCEMENT', annForm);
                setAnnForm({ title: '', message: '' });
              }}
              className="glass-card rounded-3xl p-5 space-y-3 text-xs"
            >
              <input required placeholder="Notice Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700" />
              <textarea required placeholder="Message for all coaching portals..." value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700" />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-theme-gradient font-extrabold">Broadcast Notice</button>
            </form>
          </div>
        )}

        {!isOwner && activeTab === 'dashboard' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Students</p><h3 className="text-2xl font-black mt-1">{data?.students?.length || 0}</h3></div>
            <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">ALERT</p><h3 className="text-2xl font-black text-rose-400 mt-1">{highAbsentStudents.length}</h3></div>
            <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Syllabus Done</p><h3 className="text-2xl font-black text-indigo-400 mt-1">{syllabusPercent}%</h3></div>
            <div className="glass-card rounded-2xl p-4"><p className="text-xs text-slate-400">Weak Tests</p><h3 className="text-2xl font-black text-amber-400 mt-1">{weakStudents.length}</h3></div>
          </div>
        )}

        {!isOwner && activeTab === 'alert' && (
          <div className="space-y-4">
            <div className="glass-card rounded-3xl p-5 border border-rose-500/40">
              <h2 className="text-xl font-black text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> ALERT
              </h2>
            </div>

            {highAbsentStudents.length === 0 ? (
              <div className="glass-card rounded-3xl p-6 text-xs text-slate-400">
                No alerts right now.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                {highAbsentStudents.map((s: any) => (
                  <div key={s.id} className="glass-card rounded-2xl p-4 border border-rose-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-black text-sm text-white">{s.name}</p>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold">
                        Absents: {s.absentCount || 1}
                      </span>
                    </div>
                    <p className="text-slate-400">
                      Batch: {s.batch} • Guardian: {s.guardian || '-'} • Phone: <span className="font-mono">{s.phone || 'Not Set'}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => sendParentAbsentMsg(s)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <MessageSquareShare className="w-4 h-4" /> Send Msg to Parents
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!isOwner && activeTab === 'syllabus' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-xl font-black">Syllabus &amp; Lesson Planner</h2>
              <span className="px-3.5 py-1.5 rounded-xl glass-card text-xs font-extrabold text-indigo-400">
                Completion: {completedSyllabusCount} / {syllabusList.length} ({syllabusPercent}%)
              </span>
            </div>

            {user.role !== 'Student' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('ADD_SYLLABUS_TOPIC', {
                    id: 'syl_' + Date.now(),
                    ...syllabusForm,
                    completed: false,
                  });
                  setSyllabusForm({ ...syllabusForm, topic: '' });
                }}
                className="glass-card rounded-3xl p-4 grid sm:grid-cols-4 gap-2.5 text-xs"
              >
                <input required placeholder="Batch" value={syllabusForm.batch} onChange={(e) => setSyllabusForm({ ...syllabusForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Subject" value={syllabusForm.subject} onChange={(e) => setSyllabusForm({ ...syllabusForm, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Chapter / Topic Name" value={syllabusForm.topic} onChange={(e) => setSyllabusForm({ ...syllabusForm, topic: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Add Topic</button>
              </form>
            )}

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              {syllabusList.map((item: any) => (
                <div key={item.id} className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">{item.topic}</p>
                    <p className="text-slate-400">{item.subject} • {item.batch}</p>
                  </div>
                  {user.role !== 'Student' ? (
                    <button
                      type="button"
                      onClick={() => sendCoachingAction('TOGGLE_SYLLABUS_TOPIC', { id: item.id })}
                      className={`px-3 py-1.5 rounded-xl font-extrabold inline-flex items-center gap-1 ${
                        item.completed ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {item.completed ? 'Taught' : 'Mark Taught'}
                    </button>
                  ) : (
                    <span className={`px-2.5 py-1 rounded-full font-bold ${item.completed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {item.completed ? 'Completed' : 'Pending'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'weak_students' && (
          <div className="space-y-4">
            <h2 className="text-xl font-black text-amber-400">Weak Students Spotter (Below 50% Marks)</h2>
            {weakStudents.length === 0 ? (
              <div className="glass-card rounded-3xl p-6 text-xs text-slate-400">
                Koi student abhi 50% se kam marks mein flag nahi hua.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                {weakStudents.map((t: any) => {
                  const pct = Math.round((Number(t.obtainedMarks || 0) / Number(t.totalMarks || 100)) * 100);
                  return (
                    <div key={t.id} className="glass-card rounded-2xl p-4 border border-amber-500/30 space-y-1.5">
                      <div className="flex justify-between items-center">
                        <p className="font-black text-sm">{t.studentName || 'Student'}</p>
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold">{pct}%</span>
                      </div>
                      <p className="text-slate-300">Test: {t.title} ({t.obtainedMarks}/{t.totalMarks})</p>
                      <p className="text-amber-400 font-semibold">Action: Extra revision / remedial help recommended</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!isOwner && activeTab === 'leaves' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Teacher Leave &amp; Backup Requests</h2>
            {user.role !== 'Student' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('REQUEST_TEACHER_LEAVE', {
                    id: 'lv_' + Date.now(),
                    ...leaveForm,
                    status: 'Pending',
                  });
                  setLeaveForm({ ...leaveForm, reason: '' });
                }}
                className="glass-card rounded-3xl p-4 grid sm:grid-cols-5 gap-2.5 text-xs"
              >
                <input required placeholder="Teacher Name" value={leaveForm.teacherName} onChange={(e) => setLeaveForm({ ...leaveForm, teacherName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Batch" value={leaveForm.batch} onChange={(e) => setLeaveForm({ ...leaveForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="date" value={leaveForm.date} onChange={(e) => setLeaveForm({ ...leaveForm, date: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Request Leave</button>
              </form>
            )}

            <div className="space-y-2.5 text-xs">
              {leavesList.map((lv: any) => (
                <div key={lv.id} className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">{lv.teacherName} • <span className="text-indigo-400">{lv.batch}</span> ({lv.date})</p>
                    <p className="text-slate-400">Reason: {lv.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full font-bold ${lv.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {lv.status}
                    </span>
                    {user.role === 'ClientAdmin' && lv.status === 'Pending' && (
                      <button type="button" onClick={() => sendCoachingAction('APPROVE_LEAVE', { id: lv.id })} className="px-3 py-1 rounded-lg bg-emerald-600 font-bold">
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'students' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Student Admissions &amp; Profiles</h2>

            {editingStudent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_STUDENT', editingStudent);
                  setEditingStudent(null);
                }}
                className="glass-card rounded-3xl p-5 border border-amber-500/40 space-y-3 text-xs"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-amber-400">✏️ Edit Student: {editingStudent.name}</h3>
                  <button type="button" onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-white">Cancel</button>
                </div>
                <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <input required placeholder="Name" value={editingStudent.name} onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input placeholder="Guardian" value={editingStudent.guardian || ''} onChange={(e) => setEditingStudent({ ...editingStudent, guardian: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required type="email" placeholder="Email" value={editingStudent.email} onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required placeholder="Password" value={editingStudent.password} onChange={(e) => setEditingStudent({ ...editingStudent, password: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required placeholder="Batch" value={editingStudent.batch} onChange={(e) => setEditingStudent({ ...editingStudent, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required placeholder="Parent Phone" value={editingStudent.phone} onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                </div>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save Changes</button>
              </form>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendCoachingAction('ADD_STUDENT', stuForm);
                setStuForm({ name: '', guardian: '', email: '', password: '', batch: '10th Science', phone: '', monthlyFee: 3500, feeStatus: 'Pending' });
              }}
              className="glass-card rounded-3xl p-5 grid sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs"
            >
              <input required placeholder="Student Name" value={stuForm.name} onChange={(e) => setStuForm({ ...stuForm, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input placeholder="Father / Guardian" value={stuForm.guardian} onChange={(e) => setStuForm({ ...stuForm, guardian: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required type="email" placeholder="Student Email" value={stuForm.email} onChange={(e) => setStuForm({ ...stuForm, email: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Student Pass" value={stuForm.password} onChange={(e) => setStuForm({ ...stuForm, password: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Batch" value={stuForm.batch} onChange={(e) => setStuForm({ ...stuForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Parent Phone" value={stuForm.phone} onChange={(e) => setStuForm({ ...stuForm, phone: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Admit</button>
            </form>

            <div className="glass-card rounded-3xl p-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2">Name</th>
                    <th className="py-2">Parent Phone</th>
                    <th className="py-2">Batch</th>
                    <th className="py-2">Login</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(data?.students || []).map((s: any) => (
                    <tr key={s.id}>
                      <td className="py-3 font-bold">{s.name}</td>
                      <td className="py-3 font-mono text-slate-300">{s.phone || '-'}</td>
                      <td className="py-3">{s.batch}</td>
                      <td className="py-3 font-mono">{s.email} / {s.password}</td>
                      <td className="py-3 text-right space-x-2">
                        <button type="button" onClick={() => setEditingStudent({ ...s })} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1">
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button type="button" onClick={() => sendCoachingAction('DELETE_STUDENT', { id: s.id })} className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 font-bold">
                          Del
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'batches' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Batches, Classes &amp; Timetables</h2>

            {editingBatch && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_BATCH', editingBatch);
                  setEditingBatch(null);
                }}
                className="glass-card rounded-3xl p-5 border border-amber-500/40 space-y-3 text-xs"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-amber-400">✏️ Edit Batch: {editingBatch.name}</h3>
                  <button type="button" onClick={() => setEditingBatch(null)} className="text-slate-400">Cancel</button>
                </div>
                <div className="grid sm:grid-cols-5 gap-2.5">
                  <input required value={editingBatch.name} onChange={(e) => setEditingBatch({ ...editingBatch, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingBatch.className} onChange={(e) => setEditingBatch({ ...editingBatch, className: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingBatch.timing} onChange={(e) => setEditingBatch({ ...editingBatch, timing: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingBatch.days} onChange={(e) => setEditingBatch({ ...editingBatch, days: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingBatch.teacher} onChange={(e) => setEditingBatch({ ...editingBatch, teacher: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                </div>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Update Batch</button>
              </form>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendCoachingAction('ADD_BATCH', batchForm);
                setBatchForm({ name: '', className: '10th Grade', timing: '04:00 PM - 06:00 PM', days: 'Mon - Sat', teacher: '', fee: 3500 });
              }}
              className="glass-card rounded-3xl p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs"
            >
              <input required placeholder="Batch Name" value={batchForm.name} onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Class / Grade" value={batchForm.className} onChange={(e) => setBatchForm({ ...batchForm, className: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Timing" value={batchForm.timing} onChange={(e) => setBatchForm({ ...batchForm, timing: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Days" value={batchForm.days} onChange={(e) => setBatchForm({ ...batchForm, days: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Teacher" value={batchForm.teacher} onChange={(e) => setBatchForm({ ...batchForm, teacher: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Add Batch</button>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {(data?.batches || []).map((b: any) => (
                <div key={b.id} className="glass-card rounded-2xl p-4 space-y-2">
                  <p className="font-black text-sm">{b.name}</p>
                  <p className="text-indigo-400 font-bold">{b.className} • {b.days}</p>
                  <p className="text-slate-400">🕒 {b.timing} • 👨‍🏫 {b.teacher}</p>
                  <button type="button" onClick={() => setEditingBatch({ ...b })} className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1">
                    <Pencil className="w-3 h-3" /> Edit Batch
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'attendance' && (
          <div className="space-y-5">
            <div className="glass-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black">Attendance Management (IP Safety)</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {data?.ipAttendanceLock?.enabled ? `🔒 Locked to Coaching IP: ${data.ipAttendanceLock.allowedCoachingIp}` : '🔓 IP Lock OFF'}
                </p>
              </div>
              {(user.role === 'Teacher' || user.role === 'ClientAdmin') && (
                <button type="button" onClick={() => sendAttendanceAction({ action: 'TOGGLE_IP_LOCK' })} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-xs font-extrabold flex items-center gap-2">
                  {data?.ipAttendanceLock?.enabled ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  {data?.ipAttendanceLock?.enabled ? 'Turn OFF IP Lock' : 'Turn ON IP Lock'}
                </button>
              )}
            </div>

            {user.role === 'Student' ? (
              <div className="glass-card rounded-3xl p-6 text-center max-w-md mx-auto space-y-3">
                <p className="text-xs text-slate-400">Agar aapki aaj by mistake Absent lag gayi hai aur aap coaching mein hain:</p>
                <button type="button" onClick={() => sendAttendanceAction({ action: 'STUDENT_SELF_PRESENT' })} className="w-full py-3 rounded-xl bg-theme-gradient text-xs font-extrabold">
                  ✅ Mark My Present
                </button>
              </div>
            ) : (
              <div className="glass-card rounded-3xl p-5 overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2">Student</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Absents</th>
                      <th className="py-2 text-right">Mark &amp; Parent Msg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {(data?.students || []).map((s: any) => (
                      <tr key={s.id}>
                        <td className="py-3 font-bold">{s.name}</td>
                        <td className="py-3">{s.todayAttendance}</td>
                        <td className="py-3 font-mono text-rose-400">{s.absentCount || 0}</td>
                        <td className="py-3 text-right space-x-2">
                          <button type="button" onClick={() => sendAttendanceAction({ action: 'TEACHER_MARK', studentId: s.id, status: 'Present' })} className="px-3 py-1 rounded-lg bg-emerald-600 font-bold">
                            Present
                          </button>
                          <button type="button" onClick={() => sendAttendanceAction({ action: 'TEACHER_MARK', studentId: s.id, status: 'Absent' })} className="px-3 py-1 rounded-lg bg-rose-600 font-bold">
                            Absent
                          </button>
                          {s.todayAttendance === 'Absent' && (
                            <button
                              type="button"
                              onClick={() => sendParentAbsentMsg(s)}
                              className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold inline-flex items-center gap-1"
                            >
                              <MessageSquareShare className="w-3.5 h-3.5" /> Msg Parent
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {!isOwner && activeTab === 'fees' && (
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black">Fee Management &amp; Invoicing</h2>
              <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl glass-card text-xs font-bold flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> Print Receipt
              </button>
            </div>

            {editingChallan && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_CHALLAN', editingChallan);
                  setEditingChallan(null);
                }}
                className="glass-card rounded-3xl p-4 border border-amber-500/40 grid sm:grid-cols-5 gap-2.5 text-xs"
              >
                <input required value={editingChallan.studentName} onChange={(e) => setEditingChallan({ ...editingChallan, studentName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required value={editingChallan.batch} onChange={(e) => setEditingChallan({ ...editingChallan, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" value={editingChallan.amount} onChange={(e) => setEditingChallan({ ...editingChallan, amount: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <select value={editingChallan.status} onChange={(e) => setEditingChallan({ ...editingChallan, status: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700">
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
                <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save Fee</button>
              </form>
            )}

            {(user.role === 'Teacher' || user.role === 'ClientAdmin') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('ADD_CHALLAN', { ...challanForm, status: 'Pending' });
                  setChallanForm({ studentName: '', batch: '10th Science', amount: 3500, status: 'Pending', method: 'JazzCash / Cash' });
                }}
                className="glass-card rounded-3xl p-4 grid sm:grid-cols-4 gap-2.5 text-xs"
              >
                <input required placeholder="Student Name" value={challanForm.studentName} onChange={(e) => setChallanForm({ ...challanForm, studentName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Batch" value={challanForm.batch} onChange={(e) => setChallanForm({ ...challanForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" placeholder="Fee Amount" value={challanForm.amount} onChange={(e) => setChallanForm({ ...challanForm, amount: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Create Challan</button>
              </form>
            )}

            <div className="glass-card rounded-3xl p-5 overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead><tr className="border-b border-slate-800 text-slate-400"><th className="py-2">Student</th><th className="py-2">Amount</th><th className="py-2">Status</th><th className="py-2 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(data?.challans || []).map((c: any) => (
                    <tr key={c.id}>
                      <td className="py-3 font-bold">{c.studentName}</td>
                      <td className="py-3">PKR {c.amount}</td>
                      <td className="py-3">{c.status}</td>
                      <td className="py-3 text-right space-x-2">
                        {user.role !== 'Student' && (
                          <button type="button" onClick={() => setEditingChallan({ ...c })} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1">
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                        )}
                        {c.status === 'Pending' && user.role !== 'Student' && (
                          <button type="button" onClick={() => sendCoachingAction('MARK_CHALLAN_PAID', { id: c.id })} className="px-3 py-1 rounded-lg bg-emerald-600 font-bold">Mark Paid</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'exams' && (
          <div className="space-y-5">
            <h2 className="text-xl font-black">Exams, 1-Click Test Generator &amp; Grading</h2>

            {user.role !== 'Student' && (
              <div className="glass-card rounded-3xl p-5 border border-indigo-500/30 space-y-3 text-xs">
                <h3 className="font-extrabold text-indigo-400">⚡ 1-Click Test / Paper Generator</h3>
                <form onSubmit={generateQuickTest} className="grid sm:grid-cols-3 gap-2.5">
                  <input required placeholder="Chapter / Topic" value={genChapter} onChange={(e) => setGenChapter(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required placeholder="Batch" value={genBatch} onChange={(e) => setGenBatch(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <button type="submit" className="py-2 rounded-xl bg-indigo-600 font-extrabold">Generate Test Sheet</button>
                </form>
                {genQuestions.length > 0 && (
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                    <p className="font-black text-amber-400">{genBatch} — {genChapter}</p>
                    {genQuestions.map((q, idx) => (
                      <p key={idx} className="text-slate-200">{q}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {editingTest && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_TEST', editingTest);
                  setEditingTest(null);
                }}
                className="glass-card rounded-3xl p-4 border border-amber-500/40 grid sm:grid-cols-5 gap-2.5 text-xs"
              >
                <input required value={editingTest.title} onChange={(e) => setEditingTest({ ...editingTest, title: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required value={editingTest.studentName || ''} onChange={(e) => setEditingTest({ ...editingTest, studentName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" value={editingTest.obtainedMarks ?? 0} onChange={(e) => setEditingTest({ ...editingTest, obtainedMarks: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" value={editingTest.totalMarks ?? 100} onChange={(e) => setEditingTest({ ...editingTest, totalMarks: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Update Marks</button>
              </form>
            )}

            {(user.role === 'Teacher' || user.role === 'ClientAdmin') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('ADD_TEST', testForm);
                  setTestForm({ title: '', studentName: '', batch: '10th Science', obtainedMarks: 85, totalMarks: 100 });
                }}
                className="glass-card rounded-3xl p-4 grid sm:grid-cols-5 gap-2.5 text-xs"
              >
                <input required placeholder="Test Title" value={testForm.title} onChange={(e) => setTestForm({ ...testForm, title: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Student Name" value={testForm.studentName} onChange={(e) => setTestForm({ ...testForm, studentName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" placeholder="Obtained" value={testForm.obtainedMarks} onChange={(e) => setTestForm({ ...testForm, obtainedMarks: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required type="number" placeholder="Total" value={testForm.totalMarks} onChange={(e) => setTestForm({ ...testForm, totalMarks: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Add Marks</button>
              </form>
            )}

            <div className="glass-card rounded-3xl p-5 overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead><tr className="border-b border-slate-800 text-slate-400"><th className="py-2">Test</th><th className="py-2">Student</th><th className="py-2">Marks</th><th className="py-2">Grade</th><th className="py-2 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-800/60">
                  {(data?.tests || []).map((t: any) => (
                    <tr key={t.id}>
                      <td className="py-3 font-bold">{t.title}</td>
                      <td className="py-3">{t.studentName || '-'}</td>
                      <td className="py-3">{t.obtainedMarks ?? '-'} / {t.totalMarks}</td>
                      <td className="py-3 font-black text-emerald-400">{t.grade || 'A'}</td>
                      <td className="py-3 text-right">
                        {user.role !== 'Student' && (
                          <button type="button" onClick={() => setEditingTest({ ...t })} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1">
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'notes' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-xl font-black">Homework &amp; Study Material</h2>
              {(user.role === 'Teacher' || user.role === 'ClientAdmin') && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendCoachingAction('ADD_NOTE', noteForm);
                    setNoteForm({ title: '', type: 'Homework', batch: '10th Science', fileUrl: '', dueDate: '2026-11-30' });
                  }}
                  className="glass-card rounded-3xl p-4 grid sm:grid-cols-5 gap-2.5 text-xs"
                >
                  <input required placeholder="Title" value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <select value={noteForm.type} onChange={(e) => setNoteForm({ ...noteForm, type: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700">
                    <option value="Homework">Homework</option>
                    <option value="Study Material">Study Material</option>
                  </select>
                  <input required placeholder="Batch" value={noteForm.batch} onChange={(e) => setNoteForm({ ...noteForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input placeholder="Notes / Drive Link" value={noteForm.fileUrl} onChange={(e) => setNoteForm({ ...noteForm, fileUrl: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Share</button>
                </form>
              )}
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                {(data?.notes || []).map((n: any) => (
                  <div key={n.id} className="glass-card rounded-2xl p-4 space-y-1">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 text-[10px] font-bold">{n.type}</span>
                    <p className="font-bold text-sm">{n.title}</p>
                    <p className="text-slate-400">Batch: {n.batch} • {n.date}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-black flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400" /> Doubt Box
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('ADD_DOUBT', {
                    id: 'db_' + Date.now(),
                    ...doubtForm,
                    reply: '',
                  });
                  setDoubtForm({ ...doubtForm, question: '' });
                }}
                className="glass-card rounded-3xl p-4 grid sm:grid-cols-4 gap-2.5 text-xs"
              >
                <input required placeholder="Student Name" value={doubtForm.studentName} onChange={(e) => setDoubtForm({ ...doubtForm, studentName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Batch" value={doubtForm.batch} onChange={(e) => setDoubtForm({ ...doubtForm, batch: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <input required placeholder="Ask topic doubt..." value={doubtForm.question} onChange={(e) => setDoubtForm({ ...doubtForm, question: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                <button type="submit" className="py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Ask Doubt</button>
              </form>

              <div className="space-y-3 text-xs">
                {doubtsList.map((db: any) => (
                  <div key={db.id} className="glass-card rounded-2xl p-4 space-y-2">
                    <p className="font-bold text-sm">{db.studentName} <span className="text-indigo-400 text-xs">({db.batch})</span></p>
                    <p className="text-slate-200">Q: {db.question}</p>
                    {db.reply && <p className="text-emerald-400 font-semibold">Answer: {db.reply}</p>}
                    {user.role !== 'Student' && (
                      <div className="flex gap-2 pt-1">
                        <input
                          placeholder="Write teacher reply..."
                          value={doubtReplies[db.id] || ''}
                          onChange={(e) => setDoubtReplies({ ...doubtReplies, [db.id]: e.target.value })}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() => sendCoachingAction('REPLY_DOUBT', { id: db.id, reply: doubtReplies[db.id] || '' })}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 font-bold"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'teachers' && (
          <div className="space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-xl font-black">Staff &amp; Teacher Management</h2>
              <span className="px-3 py-1.5 rounded-xl glass-card text-xs font-extrabold text-amber-400">
                Total Monthly Salaries: PKR {totalSalaries.toLocaleString()}
              </span>
            </div>

            {editingTeacher && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_TEACHER', editingTeacher);
                  setEditingTeacher(null);
                }}
                className="glass-card rounded-3xl p-4 border border-amber-500/40 space-y-3 text-xs"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-amber-400">✏️ Edit Teacher &amp; Salary: {editingTeacher.name}</h3>
                  <button type="button" onClick={() => setEditingTeacher(null)} className="text-slate-400">Cancel</button>
                </div>
                <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <input required value={editingTeacher.name} onChange={(e) => setEditingTeacher({ ...editingTeacher, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required type="email" value={editingTeacher.email} onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingTeacher.password} onChange={(e) => setEditingTeacher({ ...editingTeacher, password: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingTeacher.subject} onChange={(e) => setEditingTeacher({ ...editingTeacher, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required value={editingTeacher.schedule || ''} onChange={(e) => setEditingTeacher({ ...editingTeacher, schedule: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                  <input required type="number" placeholder="Salary (PKR)" value={editingTeacher.salary ?? 0} onChange={(e) => setEditingTeacher({ ...editingTeacher, salary: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
                </div>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">Save Teacher</button>
              </form>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendCoachingAction('ADD_TEACHER', tchForm);
                setTchForm({ name: '', email: '', password: '', subject: '', schedule: '04:00 PM - 07:00 PM', salary: 45000 });
              }}
              className="glass-card rounded-3xl p-4 grid sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs"
            >
              <input required placeholder="Teacher Name" value={tchForm.name} onChange={(e) => setTchForm({ ...tchForm, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required type="email" placeholder="Teacher Email" value={tchForm.email} onChange={(e) => setTchForm({ ...tchForm, email: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Password" value={tchForm.password} onChange={(e) => setTchForm({ ...tchForm, password: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Subject" value={tchForm.subject} onChange={(e) => setTchForm({ ...tchForm, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required placeholder="Schedule" value={tchForm.schedule} onChange={(e) => setTchForm({ ...tchForm, schedule: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <input required type="number" placeholder="Salary" value={tchForm.salary} onChange={(e) => setTchForm({ ...tchForm, salary: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700" />
              <button type="submit" className="py-2 rounded-xl bg-theme-gradient font-extrabold">+ Add Staff</button>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {(data?.teachers || []).map((t: any) => (
                <div key={t.id} className="glass-card rounded-2xl p-4 space-y-1.5">
                  <p className="font-black text-sm">{t.name}</p>
                  <p className="text-indigo-400 font-bold">{t.subject}</p>
                  <p className="text-emerald-400 font-bold">Salary: PKR {Number(t.salary || 0).toLocaleString()}</p>
                  <p className="text-slate-400 font-mono">{t.email} / {t.password}</p>
                  <button type="button" onClick={() => setEditingTeacher({ ...t })} className="mt-1 px-3 py-1 rounded-lg bg-amber-500/20 text-amber-400 font-bold inline-flex items-center gap-1">
                    <Pencil className="w-3 h-3" /> Edit Teacher
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isOwner && activeTab === 'reports' && (
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-black">Reports &amp; CSV Export</h2>
            <p className="text-xs text-slate-400">Download student attendance, absents, and fee records in CSV format.</p>
            <button type="button" onClick={exportStudentsCSV} className="px-5 py-3 rounded-xl bg-theme-gradient text-xs font-extrabold flex items-center gap-2">
              <Download className="w-4 h-4" /> Export CSV Report
            </button>
          </div>
        )}

        {!isOwner && activeTab === 'plan' && (
          <div className="glass-card rounded-3xl p-6 space-y-4 text-xs">
            <h2 className="text-xl font-black">Trial &amp; Plan Status</h2>
            <p>Current Plan: <strong>{data?.planName || 'Starter Coaching'}</strong> • Max Students: <strong>{data?.studentLimit || 150}</strong></p>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => sendCoachingAction('REQUEST_UPGRADE', { planName: 'Pro Coaching', studentLimit: 500 })} className="px-4 py-2.5 rounded-xl bg-theme-gradient font-extrabold">
                Request Upgrade to Pro (500 Students)
              </button>
              <button type="button" onClick={() => sendCoachingAction('REQUEST_UPGRADE', { planName: 'Enterprise Coaching', studentLimit: 2000 })} className="px-4 py-2.5 rounded-xl bg-indigo-600 font-extrabold">
                Request Enterprise (2000 Students)
              </button>
            </div>
          </div>
        )}
      </main>

      {aiOpen && (
        <div className="fixed bottom-5 right-5 z-50 w-80 sm:w-96 glass-card rounded-3xl border border-indigo-500/40 shadow-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-theme-gradient flex items-center justify-between text-xs font-extrabold">
            <span>🤖 Our Coaching™ AI</span>
            <button type="button" onClick={() => setAiOpen(false)}><XCircle className="w-4 h-4" /></button>
          </div>
          <div className="p-3.5 h-64 overflow-y-auto space-y-2.5 text-xs">
            {aiMsgs.map((m, i) => (
              <div key={i} className={`p-2.5 rounded-2xl max-w-[85%] ${m.from === 'me' ? 'bg-indigo-600 ml-auto' : 'bg-slate-800/90'}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={askAI} className="p-2.5 border-t border-slate-800 flex gap-2">
            <input value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Ask anything..." className="flex-1 px-3 py-2 rounded-xl bg-slate-900 text-xs outline-none" />
            <button type="submit" className="px-3 py-2 rounded-xl bg-theme-gradient text-xs font-bold">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}