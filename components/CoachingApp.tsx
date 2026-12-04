'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Printer,
  Sparkles,
  Pencil,
  Trash2,
  Eye,
  AlertTriangle,
  HelpCircle,
  UserMinus,
  CalendarOff,
  XCircle,
  ClipboardList,
  Menu,
  GraduationCap,
} from 'lucide-react';
import ThreeBackground from './ThreeBackground';

type Role = 'Owner' | 'PlatformOwner' | 'ClientAdmin' | 'Teacher' | 'Student';

interface SessionUser {
  id: string;
  name: string;
  email?: string;
  role: Role;
  workspaceId: string;
  isTrial?: boolean;
  studentId?: string;
  teacherId?: string;
}

const MODULE_OPTIONS: { key: string; label: string }[] = [
  { key: 'alerts', label: 'Alerts' },
  { key: 'students', label: 'Students' },
  { key: 'batches', label: 'Batches' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'syllabus', label: 'Syllabus' },
  { key: 'fees', label: 'Fees' },
  { key: 'exams', label: 'Exams' },
  { key: 'doubts', label: 'Doubts' },
  { key: 'weak', label: 'Weak Students' },
  { key: 'teachers', label: 'Teachers' },
  { key: 'leaves', label: 'Leaves' },
  { key: 'reports', label: 'Reports' },
  { key: 'ai', label: 'AI Assistant' },
];

const ALL_MODULE_KEYS = MODULE_OPTIONS.map((m) => m.key);

export default function CoachingApp() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ownerAccount, setOwnerAccount] = useState<SessionUser | null>(null);
  const [data, setData] = useState<any>(null);
  const [ownerSys, setOwnerSys] = useState<any>(null);
  const [workspacesCount, setWorkspacesCount] = useState<number>(0);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loginTab, setLoginTab] = useState<'client' | 'trial' | 'owner'>('trial');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [trialName, setTrialName] = useState('Demo Coaching Academy');
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<string>('dashboard');

  // Student form & edit state
  const [stuName, setStuName] = useState('');
  const [stuFather, setStuFather] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPass, setStuPass] = useState('123456');
  const [stuBatch, setStuBatch] = useState('10th Science');
  const [stuPhone, setStuPhone] = useState('');

  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [editStuName, setEditStuName] = useState('');
  const [editStuFather, setEditStuFather] = useState('');
  const [editStuBatch, setEditStuBatch] = useState('');
  const [editStuPhone, setEditStuPhone] = useState('');

  // Batch form & edit state
  const [batchName, setBatchName] = useState('');
  const [batchTeacherId, setBatchTeacherId] = useState('');
  const [batchSchedule, setBatchSchedule] = useState('');
  const [batchFee, setBatchFee] = useState('5000');

  const [editingBatch, setEditingBatch] = useState<any>(null);
  const [editBatchName, setEditBatchName] = useState('');
  const [editBatchTeacherId, setEditBatchTeacherId] = useState('');
  const [editBatchSchedule, setEditBatchSchedule] = useState('');
  const [editBatchFee, setEditBatchFee] = useState('5000');

  // Teacher form & edit state
  const [tchName, setTchName] = useState('');
  const [tchSubject, setTchSubject] = useState('');
  const [tchPhone, setTchPhone] = useState('');
  const [tchEmail, setTchEmail] = useState('');
  const [tchPass, setTchPass] = useState('teacher123');
  const [tchSalary, setTchSalary] = useState('35000');

  const [editingTeacher, setEditingTeacher] = useState<any>(null);
  const [editTchName, setEditTchName] = useState('');
  const [editTchSubject, setEditTchSubject] = useState('');
  const [editTchPhone, setEditTchPhone] = useState('');
  const [editTchSalary, setEditTchSalary] = useState('35000');

  // Fee form
  const [feeStudentId, setFeeStudentId] = useState('');
  const [feeMonth, setFeeMonth] = useState('November 2026');
  const [feeAmount, setFeeAmount] = useState('5000');
  const [feeDueDate, setFeeDueDate] = useState('2026-11-10');

  // Exam form
  const [testTitle, setTestTitle] = useState('');
  const [testSubject, setTestSubject] = useState('Physics');
  const [testStudentId, setTestStudentId] = useState('');
  const [obtainedMarks, setObtainedMarks] = useState('85');
  const [totalMarks, setTotalMarks] = useState('100');

  // Syllabus form & edit state
  const [syllabusSubject, setSyllabusSubject] = useState('Mathematics');
  const [syllabusChapter, setSyllabusChapter] = useState('');
  const [syllabusTopic, setSyllabusTopic] = useState('');

  const [editingSyllabus, setEditingSyllabus] = useState<any>(null);
  const [editSylSubject, setEditSylSubject] = useState('');
  const [editSylChapter, setEditSylChapter] = useState('');
  const [editSylTopic, setEditSylTopic] = useState('');

  // Doubt form & edit state
  const [doubtSubject, setDoubtSubject] = useState('Chemistry');
  const [doubtQuestion, setDoubtQuestion] = useState('');
  const [doubtReplyText, setDoubtReplyText] = useState<{ [id: string]: string }>({});

  const [editingDoubt, setEditingDoubt] = useState<any>(null);
  const [editDbtSubject, setEditDbtSubject] = useState('');
  const [editDbtQuestion, setEditDbtQuestion] = useState('');

  // Leave form
  const [leaveTeacherId, setLeaveTeacherId] = useState('');
  const [leaveDate, setLeaveDate] = useState('2026-11-26');
  const [leaveReason, setLeaveReason] = useState('');

  // Plan form
  const [selectedPlan, setSelectedPlan] = useState('Pro Coaching');
  const [selectedLimit, setSelectedLimit] = useState(300);

  // AI Assistant state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Owner forms, modular selection & edit state
  const [newInstName, setNewInstName] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerPass, setNewOwnerPass] = useState('123456');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newPlan, setNewPlan] = useState('Pro Coaching');
  const [newLimit, setNewLimit] = useState(300);
  const [newFee, setNewFee] = useState(15000);
  const [newStatus, setNewStatus] = useState('Active');
  const [newModules, setNewModules] = useState<string[]>([...ALL_MODULE_KEYS]);
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [extraTrialDays, setExtraTrialDays] = useState(2);

  const [editingClient, setEditingClient] = useState<any>(null);
  const [editInstName, setEditInstName] = useState('');
  const [editOwnerEmail, setEditOwnerEmail] = useState('');
  const [editOwnerPass, setEditOwnerPass] = useState('');
  const [editOwnerPhone, setEditOwnerPhone] = useState('');
  const [editPlan, setEditPlan] = useState('Pro Coaching');
  const [editLimit, setEditLimit] = useState(300);
  const [editFee, setEditFee] = useState(15000);
  const [editStatus, setEditStatus] = useState('Active');
  const [editModules, setEditModules] = useState<string[]>([...ALL_MODULE_KEYS]);

  const toggleModuleInList = (
    modKey: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(modKey) ? list.filter((k) => k !== modKey) : [...list, modKey]);
  };

  const checkOwnerRole = (role?: string) =>
    role === 'Owner' || role === 'PlatformOwner' || role === 'PortalManager';

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadOwnerData = async () => {
    try {
      const r = await fetch('/api/owner');
      const j = await r.json();
      const sysObj = j.sys || j.systemState;
      if (j.ok && sysObj) {
        setOwnerSys(sysObj);
        if (typeof j.workspacesCount === 'number') {
          setWorkspacesCount(j.workspacesCount);
        }
      }
    } catch {
      // ignore network error
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/coaching');
        const json = await res.json();
        if (json.ok && json.user) {
          setUser(json.user);
          setData(json.data);
          setAnnouncements(json.announcements || []);
          if (checkOwnerRole(json.user.role)) {
            setOwnerAccount(json.user);
            setActiveNav('owner_clients');
            await loadOwnerData();
          } else {
            setActiveNav('dashboard');
          }
        }
      } catch {
        // stay on login screen
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const hpRef = useRef<HTMLInputElement>(null);
  const tsRef = useRef<number | null>(null);
  useEffect(() => { tsRef.current = Date.now(); }, []);

  const handleLogin = async (e: React.FormEvent, modeOverride?: 'trial') => {
    e.preventDefault();
    setAuthLoading(true);
    setLockedReason(null);
    try {
      const bodyPayload =
        modeOverride === 'trial' || loginTab === 'trial'
          ? {
              username: trialName.trim() || 'Trial Coaching',
              email: 'trial@our-service.pk',
              hp: hpRef.current?.value || '',
              ts: tsRef.current || 0,
            }
          : { email: email.trim(), password, hp: hpRef.current?.value || '', ts: tsRef.current };

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const json = await res.json();

      if (json.locked) {
        setLockedReason(json.reason || 'Access is restricted.');
        setAuthLoading(false);
        return;
      }

      if (!json.ok) {
        notify(json.message || 'Login failed');
        setAuthLoading(false);
        return;
      }

      setUser(json.user);
      setData(json.data);
      setAnnouncements(json.announcements || []);
      setMobileMenuOpen(false);
      if (checkOwnerRole(json.user.role)) {
        setOwnerAccount(json.user);
        setActiveNav('owner_clients');
        await loadOwnerData();
      } else {
        setOwnerAccount(null);
        setActiveNav('dashboard');
      }
      notify(`Welcome, ${json.user.name}!`);
    } catch {
      notify('Network error during login');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    setOwnerAccount(null);
    setData(null);
    setOwnerSys(null);
    setEmail('');
    setPassword('');
    setMobileMenuOpen(false);
    notify('Logged out');
  };

  const handlePreviewClient = async (client: any) => {
    if (!client?.clientId) return;
    if (user && checkOwnerRole(user.role)) {
      setOwnerAccount(user);
    }
    const isClientTrial =
      client.status === 'Trial' || /trial/i.test(String(client.planName || ''));
    const clientMods = Array.isArray(client.enabledModules)
      ? client.enabledModules
      : [...ALL_MODULE_KEYS];

    try {
      const res = await fetch('/api/owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'PREVIEW_CLIENT',
          payload: { clientId: client.clientId },
        }),
      });
      const json = await res.json();
      if (json.ok && json.previewUser) {
        setUser({ ...json.previewUser, isTrial: isClientTrial });
        setData(
          json.previewData || {
            workspaceId: client.clientId,
            instituteName: client.instituteName,
            planName: client.planName,
            studentLimit: client.studentLimit,
            isTrial: isClientTrial,
            enabledModules: clientMods,
          }
        );
        setAnnouncements(json.announcements || []);
        setActiveNav('dashboard');
        setMobileMenuOpen(false);
        notify(`Previewing ${client.instituteName}`);
        return;
      }
    } catch {
      // fallback below
    }

    setUser({
      id: client.clientId,
      name: client.instituteName || client.ownerEmail || 'Client Preview',
      email: client.ownerEmail || '',
      role: 'ClientAdmin',
      workspaceId: client.clientId,
      isTrial: isClientTrial,
    });
    setData({
      workspaceId: client.clientId,
      instituteName: client.instituteName,
      planName: client.planName,
      studentLimit: client.studentLimit,
      isTrial: isClientTrial,
      enabledModules: clientMods,
    });
    setActiveNav('dashboard');
    setMobileMenuOpen(false);
    notify(`Previewing ${client.instituteName}`);
  };

  const handleExitPreviewToOwner = async () => {
    if (!ownerAccount) return;
    if (!password) {
      notify('Enter the owner password to return to the Owner Portal.');
      return;
    }
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: ownerAccount.email,
          password,
        }),
      });
      const json = await res.json();
      if (!json.ok || !checkOwnerRole(json.user?.role)) {
        notify(json.message || 'Could not verify the owner password.');
        return;
      }
      setUser(json.user);
      setOwnerAccount(json.user);
    } catch {
      notify('Network error during login');
      return;
    }
    setActiveNav('owner_clients');
    setMobileMenuOpen(false);
    await loadOwnerData();
    notify('Returned to Owner Portal');
  };

  const sendCoachingAction = async (action: string, payload: any) => {
    const workspaceId = user?.workspaceId || 'trial_demo';
    try {
      const res = await fetch('/api/coaching', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          payload: { ...payload, workspaceId },
        }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        setData(json.data);
        notify('Saved!');
        return json;
      }
      if (!json.ok && json.message) {
        notify(json.message);
        return;
      }
    } catch {
      // fallback to local state below
    }

    setData((prev: any) => {
      const current = prev || {};
      const students = current.students || [];
      const batches = current.batches || [];
      const teachers = current.teachers || [];
      const challans = current.challans || [];
      const tests = current.tests || [];
      const syllabus = current.syllabus || [];
      const doubts = current.doubts || [];
      const leaves = current.leaves || [];

      if (action === 'ADD_STUDENT') {
        return {
          ...current,
          students: [
            ...students,
            { id: 'stu_' + Date.now(), ...payload, absentCount: 0, todayAttendance: 'Present' },
          ],
        };
      }
      if (action === 'EDIT_STUDENT') {
        return {
          ...current,
          students: students.map((s: any) => (s.id === payload.id ? { ...s, ...payload } : s)),
        };
      }
      if (action === 'DELETE_STUDENT') {
        return { ...current, students: students.filter((s: any) => s.id !== payload.id) };
      }
      if (action === 'ADD_BATCH') {
        return { ...current, batches: [...batches, { id: 'bat_' + Date.now(), ...payload }] };
      }
      if (action === 'EDIT_BATCH') {
        return {
          ...current,
          batches: batches.map((b: any) => (b.id === payload.id ? { ...b, ...payload } : b)),
        };
      }
      if (action === 'ADD_TEACHER') {
        return { ...current, teachers: [...teachers, { id: 'tch_' + Date.now(), ...payload }] };
      }
      if (action === 'EDIT_TEACHER') {
        return {
          ...current,
          teachers: teachers.map((t: any) => (t.id === payload.id ? { ...t, ...payload } : t)),
        };
      }
      if (action === 'ADD_CHALLAN') {
        return { ...current, challans: [...challans, { id: 'fee_' + Date.now(), ...payload }] };
      }
      if (action === 'MARK_CHALLAN_PAID') {
        return {
          ...current,
          challans: challans.map((c: any) => (c.id === payload.id ? { ...c, status: 'Paid' } : c)),
        };
      }
      if (action === 'ADD_TEST') {
        const tot = Number(payload.totalMarks || 100);
        const obt = Number(payload.obtainedMarks || 0);
        const pct = tot > 0 ? (obt / tot) * 100 : 0;
        const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'F';
        return { ...current, tests: [...tests, { id: 'tst_' + Date.now(), ...payload, grade }] };
      }
      if (action === 'ADD_SYLLABUS_TOPIC') {
        return { ...current, syllabus: [...syllabus, payload] };
      }
      if (action === 'EDIT_SYLLABUS_TOPIC') {
        return {
          ...current,
          syllabus: syllabus.map((item: any) =>
            item.id === payload.id ? { ...item, ...payload } : item
          ),
        };
      }
      if (action === 'TOGGLE_SYLLABUS_TOPIC') {
        return {
          ...current,
          syllabus: syllabus.map((item: any) =>
            item.id === payload.id ? { ...item, completed: !item.completed } : item
          ),
        };
      }
      if (action === 'ADD_DOUBT') {
        return { ...current, doubts: [...doubts, payload] };
      }
      if (action === 'EDIT_DOUBT') {
        return {
          ...current,
          doubts: doubts.map((db: any) => (db.id === payload.id ? { ...db, ...payload } : db)),
        };
      }
      if (action === 'REPLY_DOUBT') {
        return {
          ...current,
          doubts: doubts.map((db: any) => (db.id === payload.id ? { ...db, reply: payload.reply } : db)),
        };
      }
      if (action === 'REQUEST_TEACHER_LEAVE') {
        return { ...current, leaves: [...leaves, payload] };
      }
      if (action === 'APPROVE_LEAVE') {
        return {
          ...current,
          leaves: leaves.map((lv: any) => (lv.id === payload.id ? { ...lv, status: 'Approved' } : lv)),
        };
      }
      if (action === 'REQUEST_UPGRADE') {
        const nextPlan = payload.planName || current.planName;
        const nextIsTrial = /trial/i.test(String(nextPlan || ''));
        setUser((u: any) => (u ? { ...u, isTrial: nextIsTrial } : u));
        return {
          ...current,
          planName: nextPlan,
          studentLimit: Number(payload.studentLimit || current.studentLimit),
          isTrial: nextIsTrial,
        };
      }
      return current;
    });

    notify('Saved!');
  };

  const sendOwnerAction = async (action: string, payload: any = {}) => {
    try {
      const res = await fetch('/api/owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const json = await res.json();
      const updatedSys = json.sys || json.systemState;
      if (json.ok && updatedSys) {
        setOwnerSys(updatedSys);
        if (typeof json.workspacesCount === 'number') {
          setWorkspacesCount(json.workspacesCount);
        }
        notify('Saved!');
        return;
      }
    } catch {
      // fallback to local state below
    }

    setOwnerSys((prev: any) => {
      const current = prev || {
        clients: [],
        activityLogs: [],
        announcements: [],
        trialIpRegistry: [],
        trialExtraDays: 0,
        trialKilled: false,
      };
      const clients = current.clients || [];

      if (action === 'CREATE_CLIENT') {
        const feeAmt = Number(payload.monthlyFeeAmount || 15000);
        const created = {
          clientId: 'clt_' + Date.now(),
          instituteName: payload.instituteName || 'Coaching Institute',
          ownerEmail: payload.ownerEmail || '',
          ownerPass: payload.ownerPass || '',
          whatsapp: payload.whatsapp || '',
          planName: payload.planName || 'Pro Coaching',
          studentLimit: Number(payload.studentLimit || 300),
          monthlyFee: `PKR ${feeAmt.toLocaleString()}`,
          monthlyFeeAmount: feeAmt,
          status: payload.status || 'Active',
          billingStatus: payload.billingStatus || 'Paid',
          trialDaysLeft: (payload.status || 'Active') === 'Trial' ? 2 : 0,
          enabledModules: Array.isArray(payload.enabledModules)
            ? payload.enabledModules
            : [...ALL_MODULE_KEYS],
        };
        return { ...current, clients: [...clients, created] };
      }
      if (action === 'EDIT_CLIENT') {
        const feeAmt = Number(payload.monthlyFeeAmount || 15000);
        return {
          ...current,
          clients: clients.map((c: any) =>
            c.clientId === payload.clientId
              ? {
                  ...c,
                  instituteName: payload.instituteName,
                  ownerEmail: payload.ownerEmail,
                  ownerPass: payload.ownerPass,
                  whatsapp: payload.whatsapp,
                  planName: payload.planName,
                  studentLimit: Number(payload.studentLimit || 300),
                  monthlyFee: `PKR ${feeAmt.toLocaleString()}`,
                  monthlyFeeAmount: feeAmt,
                  status: payload.status,
                  enabledModules: Array.isArray(payload.enabledModules)
                    ? payload.enabledModules
                    : c.enabledModules || [...ALL_MODULE_KEYS],
                }
              : c
          ),
        };
      }
      if (action === 'DELETE_CLIENT') {
        return {
          ...current,
          clients: clients.filter((c: any) => c.clientId !== payload.clientId),
        };
      }
      if (action === 'SET_CLIENT_STATUS') {
        return {
          ...current,
          clients: clients.map((c: any) =>
            c.clientId === payload.clientId ? { ...c, status: payload.status } : c
          ),
        };
      }
      if (action === 'TOGGLE_BILLING_STATUS') {
        return {
          ...current,
          clients: clients.map((c: any) =>
            c.clientId === payload.clientId
              ? { ...c, billingStatus: c.billingStatus === 'Paid' ? 'Unpaid' : 'Paid' }
              : c
          ),
        };
      }
      if (action === 'EXTEND_GLOBAL_TRIAL') {
        return {
          ...current,
          trialExtraDays: Number(current.trialExtraDays || 0) + Number(payload.days || 2),
        };
      }
      if (action === 'TOGGLE_TRIAL_KILL') {
        return { ...current, trialKilled: !current.trialKilled };
      }
      if (action === 'EXTEND_CLIENT_TRIAL') {
        return {
          ...current,
          clients: clients.map((c: any) =>
            c.clientId === payload.clientId
              ? { ...c, trialDaysLeft: Number(c.trialDaysLeft || 0) + Number(payload.days || 4) }
              : c
          ),
        };
      }
      if (action === 'RESET_TRIAL_IPS') {
        return { ...current, trialIpRegistry: [] };
      }
      if (action === 'SEND_ANNOUNCEMENT') {
        return {
          ...current,
          announcements: [
            {
              id: 'ann_' + Date.now(),
              title: payload.title || 'Notice',
              message: payload.message || '',
              date: new Date().toISOString().slice(0, 10),
            },
            ...(current.announcements || []),
          ],
        };
      }
      return current;
    });

    notify('Saved!');
  };

  const askAiAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: aiPrompt,
          role: user?.role,
          workspaceId: user?.workspaceId || '',
        }),
      });
      const json = await res.json();
      setAiReply(json.reply || json.message || 'No response received.');
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setAiReply('AI Error: Request timed out. Please try again.');
      } else {
        setAiReply('AI Assistant is currently unavailable.');
      }
    } finally {
      clearTimeout(timeoutId);
      setAiLoading(false);
    }
  };

  const exportCsv = (filename: string, rows: string[][]) => {
    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent text-white">
        <ThreeBackground />
        <div className="relative z-10 text-sm tracking-wide animate-pulse">Loading Coaching ERP...</div>
      </div>
    );
  }

  if (lockedReason) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent text-white p-6">
        <ThreeBackground />
        <div className="relative z-10 max-w-md w-full rounded-2xl bg-slate-950/75 border border-red-500/40 p-6 backdrop-blur-md text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
          <h2 className="text-xl font-bold text-red-300">Access Restricted</h2>
          <p className="text-sm text-slate-300">{lockedReason}</p>
          <button
            onClick={() => setLockedReason(null)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent text-white p-4">
        <ThreeBackground />
        <div className="relative z-10 w-full max-w-md rounded-2xl bg-slate-950/75 border border-slate-800/80 p-5 sm:p-6 backdrop-blur-md shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs">
              <Sparkles className="w-3.5 h-3.5" /> Our Coaching™ ERP
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Coaching Management Portal</h1>
            <p className="text-xs text-slate-400">
              Modular Owner, Institute Admin, Teacher & Student Portal
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-[11px] sm:text-xs">
            <button
              type="button"
              onClick={() => setLoginTab('trial')}
              className={`py-2 px-1 rounded-lg font-medium transition truncate ${
                loginTab === 'trial' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              2-Day Trial
            </button>
            <button
              type="button"
              onClick={() => setLoginTab('client')}
              className={`py-2 px-1 rounded-lg font-medium transition truncate ${
                loginTab === 'client' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Institute / Staff / Student
            </button>
            <button
              type="button"
              onClick={() => setLoginTab('owner')}
              className={`py-2 px-1 rounded-lg font-medium transition truncate ${
                loginTab === 'owner' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Platform Owner
            </button>
          </div>

          <form onSubmit={(e) => handleLogin(e)} className="space-y-3.5">
            {/* honeypot bot check: must remain empty */}
            <input ref={hpRef} type="text" name="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", opacity: 0 }} />
            {loginTab === 'trial' ? (
              <div>
                <label className="block text-xs text-slate-400 mb-1">Coaching / Academy Name</label>
                <input
                  type="text"
                  value={trialName}
                  onChange={(e) => setTrialName(e.target.value)}
                  placeholder="e.g. Apex Coaching Center"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/85 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      loginTab === 'owner'
                        ? 'owner@domain.com'
                        : 'admin / teacher / student email'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/85 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/85 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-semibold text-sm transition"
            >
              {authLoading
                ? 'Signing in...'
                : loginTab === 'trial'
                ? 'Start 2-Day Free Trial'
                : 'Sign In'}
            </button>
          </form>

          {toast && (
            <div className="text-xs text-center text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg py-2 px-3">
              {toast}
            </div>
          )}
        </div>
      </div>
    );
  }

  const isOwner = checkOwnerRole(user.role);
  const isPlatformOwner = user.role === 'Owner' || user.role === 'PlatformOwner';
  const isTeacher = user.role === 'Teacher';
  const isStudent = user.role === 'Student';
  const isAdminPortal = !isOwner && !isTeacher && !isStudent;

  const enabledModules: string[] = Array.isArray(data?.enabledModules)
    ? data.enabledModules
    : [...ALL_MODULE_KEYS];
  const hasModule = (modKey: string) => enabledModules.includes(modKey);

  const students = data?.students || [];
  const batches = data?.batches || [];
  const teachers = data?.teachers || [];
  const challans = data?.challans || [];
  const tests = data?.tests || [];
  const syllabus = data?.syllabus || [];
  const doubts = data?.doubts || [];
  const leaves = data?.leaves || [];
  const clients = ownerSys?.clients || [];

  const planLabel = data?.planName || (user.isTrial ? '2-Day Trial' : 'Pro Coaching');
  const isTrialPlan =
    Boolean(user.isTrial) || Boolean(data?.isTrial) || /trial/i.test(String(planLabel));
  const totalTrialDays =
    Number(data?.trialDaysLeft ?? 2) + Number(data?.trialExtraDays ?? 0);

  const navItems = isOwner
    ? [
        { id: 'owner_clients', label: 'All Clients & Status', icon: Users },
        { id: 'owner_trial', label: 'Trial & Kill-Switch', icon: ShieldAlert },
        { id: 'owner_billing', label: 'Billing & Revenue', icon: Wallet },
        { id: 'owner_plans', label: 'Plan & Limits', icon: Award },
        { id: 'owner_health', label: 'Usage & Health', icon: Activity },
        { id: 'owner_logs', label: 'IP & Activity Logs', icon: ClipboardList },
        { id: 'owner_notices', label: 'Notices & Support', icon: Megaphone },
      ]
    : isTeacher
    ? [
        { id: 'dashboard', label: 'Teacher Dashboard', icon: LayoutDashboard },
        ...(hasModule('batches')
          ? [{ id: 'batches', label: 'My Batches & Timetable', icon: CalendarClock }]
          : []),
        ...(hasModule('attendance')
          ? [{ id: 'attendance', label: 'Mark Attendance', icon: QrCode }]
          : []),
        ...(hasModule('syllabus')
          ? [{ id: 'syllabus', label: 'Syllabus Tracker', icon: BookOpen }]
          : []),
        ...(hasModule('exams')
          ? [{ id: 'exams', label: 'Enter Test Marks', icon: Award }]
          : []),
        ...(hasModule('doubts')
          ? [{ id: 'doubts', label: 'Student Doubt Box', icon: HelpCircle }]
          : []),
        ...(hasModule('leaves')
          ? [{ id: 'leaves', label: 'My Leave Requests', icon: CalendarOff }]
          : []),
      ]
    : isStudent
    ? [
        { id: 'dashboard', label: 'Student Portal', icon: GraduationCap },
        ...(hasModule('batches')
          ? [{ id: 'batches', label: 'My Batch & Schedule', icon: CalendarClock }]
          : []),
        ...(hasModule('attendance')
          ? [{ id: 'attendance', label: 'My Attendance', icon: QrCode }]
          : []),
        ...(hasModule('syllabus')
          ? [{ id: 'syllabus', label: 'Syllabus Progress', icon: BookOpen }]
          : []),
        ...(hasModule('exams')
          ? [{ id: 'exams', label: 'My Results & Grades', icon: Award }]
          : []),
        ...(hasModule('fees')
          ? [{ id: 'fees', label: 'My Fee Challans', icon: Wallet }]
          : []),
        ...(hasModule('doubts')
          ? [{ id: 'doubts', label: 'Ask Doubt / Homework', icon: HelpCircle }]
          : []),
      ]
    : [
        { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
        ...(hasModule('alerts') ? [{ id: 'alerts', label: 'ALERT', icon: AlertTriangle }] : []),
        ...(hasModule('students')
          ? [{ id: 'students', label: 'Students & Profiles', icon: Users }]
          : []),
        ...(hasModule('batches')
          ? [{ id: 'batches', label: 'Batches & Timetable', icon: CalendarClock }]
          : []),
        ...(hasModule('attendance')
          ? [{ id: 'attendance', label: 'Attendance (IP Lock)', icon: QrCode }]
          : []),
        ...(hasModule('syllabus')
          ? [{ id: 'syllabus', label: 'Syllabus Tracker', icon: BookOpen }]
          : []),
        ...(hasModule('fees') ? [{ id: 'fees', label: 'Fees & Invoices', icon: Wallet }] : []),
        ...(hasModule('exams')
          ? [{ id: 'exams', label: 'Exams & Test Gen', icon: Award }]
          : []),
        ...(hasModule('doubts')
          ? [{ id: 'doubts', label: 'Homework & Doubt Box', icon: HelpCircle }]
          : []),
        ...(hasModule('weak') ? [{ id: 'weak', label: 'Weak Students', icon: UserMinus }] : []),
        ...(hasModule('teachers')
          ? [{ id: 'teachers', label: 'Teachers & Staff', icon: UserCheck }]
          : []),
        ...(hasModule('leaves')
          ? [{ id: 'leaves', label: 'Teacher Leaves', icon: CalendarOff }]
          : []),
        ...(hasModule('reports')
          ? [{ id: 'reports', label: 'Reports & Export', icon: Download }]
          : []),
        { id: 'plan', label: 'Trial / Plan Status', icon: ShieldCheck },
      ];

  const weakStudents = students.filter(
    (s: any) => Number(s.absentCount || 0) >= 3 || s.todayAttendance === 'Absent'
  );

  const totalCollected = challans
    .filter((c: any) => c.status === 'Paid')
    .reduce((acc: number, c: any) => acc + Number(c.amount || 0), 0);

  const totalPending = challans
    .filter((c: any) => c.status !== 'Paid')
    .reduce((acc: number, c: any) => acc + Number(c.amount || 0), 0);

  const ownerRevenue = clients
    .filter((c: any) => c.billingStatus === 'Paid')
    .reduce((acc: number, c: any) => acc + Number(c.monthlyFeeAmount || 0), 0);

  const myStudentProfile = students[0] || null;
  const completedSyllabusCount = syllabus.filter((item: any) => item.completed).length;

  return (
    <div className="min-h-screen flex bg-transparent text-slate-100 overflow-x-hidden">
      <ThreeBackground />

      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-slate-950/90 border-r border-slate-800/80 backdrop-blur-md flex flex-col justify-between p-4 transition-transform duration-200 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-5 min-h-0 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{user.name}</div>
                <div className="text-[10px] uppercase tracking-wider text-indigo-400 font-semibold truncate">
                  {isOwner
                    ? 'OWNER'
                    : ownerAccount
                    ? 'CLIENT PREVIEW'
                    : isTeacher
                    ? 'TEACHER PORTAL'
                    : isStudent
                    ? 'STUDENT PORTAL'
                    : user.isTrial
                    ? 'TRIAL ADMIN'
                    : user.role.toUpperCase()}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
              aria-label="Close menu"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1 flex-1 overflow-y-auto pr-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-800/80">
          {(isOwner || hasModule('ai')) && (
            <button
              type="button"
              onClick={() => {
                setAiOpen((v) => !v);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold transition whitespace-nowrap"
            >
              <Bot className="w-4 h-4 shrink-0" /> <span>AI Assistant</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900/85 hover:bg-red-500/20 border border-slate-800 hover:border-red-500/40 text-slate-300 hover:text-red-300 text-xs font-medium transition whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" /> <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="relative z-10 flex-1 min-w-0 p-4 md:p-6 overflow-y-auto overflow-x-hidden space-y-5">
        {!isOwner && ownerAccount && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-indigo-950/60 border border-indigo-500/40 px-4 py-2.5 text-xs backdrop-blur-md">
            <div>
              <strong>Owner Preview Mode:</strong> Aap abhi <strong>{user.name}</strong> ({user.workspaceId}) ki portal dekh rahe hain.
            </div>
            <button
              type="button"
              onClick={handleExitPreviewToOwner}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold whitespace-nowrap"
            >
              Back to Owner Portal
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950/75 border border-slate-800/80 px-3.5 sm:px-5 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
              {isAdminPortal && (
                <>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold whitespace-nowrap">
                    {planLabel}
                    {isTrialPlan ? ` (${totalTrialDays} Days)` : ''}
                  </span>
                  <span className="text-slate-300 whitespace-nowrap">
                    Students Usage: <strong>{students.length}</strong> / {data?.studentLimit || 150}
                  </span>
                </>
              )}
              {isTeacher && (
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-semibold">
                  {data?.instituteName || 'Coaching'} • Teacher Workspace
                </span>
              )}
              {isStudent && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                  {data?.instituteName || 'Coaching'} • Student:{' '}
                  <strong>{myStudentProfile?.name || user.name}</strong>
                  {myStudentProfile?.batch ? ` (${myStudentProfile.batch})` : ''}
                </span>
              )}
              {isOwner && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-semibold">
                  Owner • Clients: <strong>{clients.length}</strong> • Workspaces:{' '}
                  <strong>{workspacesCount}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdminPortal && (
              <button
                type="button"
                onClick={() => setActiveNav('plan')}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold transition whitespace-nowrap shrink-0"
              >
                Upgrade / Plan Status
              </button>
            )}
            {toast && (
              <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-medium whitespace-nowrap">
                {toast}
              </div>
            )}
          </div>
        </div>

        {aiOpen && (isOwner || hasModule('ai')) && (
          <div className="rounded-2xl bg-slate-950/85 border border-amber-500/30 p-4 sm:p-5 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                <Bot className="w-4 h-4 shrink-0" /> Coaching ERP AI Assistant
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={askAiAssistant} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={
                  isStudent
                    ? 'Ask study tips, concept explanation, or revision plan...'
                    : isTeacher
                    ? 'Ask for test paper ideas, quiz questions, or lesson notes...'
                    : 'Ask for test paper ideas, fee reminder message, or study plan...'
                }
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0"
              >
                {aiLoading ? 'Thinking...' : 'Ask'}
              </button>
            </form>
            {aiReply && (
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap">
                {aiReply}
              </div>
            )}
          </div>
        )}

        {/* ================= OWNER VIEWS ================= */}
        {isOwner && activeNav === 'owner_clients' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">Platform Owner — All Clients / Tenants List</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newInstName.trim()) return;
                sendOwnerAction('CREATE_CLIENT', {
                  instituteName: newInstName.trim(),
                  ownerEmail: newOwnerEmail.trim(),
                  ownerPass: newOwnerPass,
                  whatsapp: newOwnerPhone.trim(),
                  planName: newPlan,
                  studentLimit: Number(newLimit),
                  monthlyFeeAmount: Number(newFee),
                  status: newStatus,
                  enabledModules: newModules,
                });
                setNewInstName('');
                setNewOwnerEmail('');
                setNewOwnerPhone('');
                setNewModules([...ALL_MODULE_KEYS]);
              }}
              className="space-y-3 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                <input
                  type="text"
                  required
                  value={newInstName}
                  onChange={(e) => setNewInstName(e.target.value)}
                  placeholder="Coaching Name"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="email"
                  value={newOwnerEmail}
                  onChange={(e) => setNewOwnerEmail(e.target.value)}
                  placeholder="Client Email"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={newOwnerPass}
                  onChange={(e) => setNewOwnerPass(e.target.value)}
                  placeholder="Password"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={newOwnerPhone}
                  onChange={(e) => setNewOwnerPhone(e.target.value)}
                  placeholder="WhatsApp"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Trial">Trial</option>
                  <option value="Suspended">Suspended</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap"
                >
                  + Create Client
                </button>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-slate-800/70">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Enabled Modules for Client ({newModules.length} selected):</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNewModules([...ALL_MODULE_KEYS])}
                      className="text-indigo-300 hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewModules([])}
                      className="text-slate-400 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {MODULE_OPTIONS.map((mod) => {
                    const checked = newModules.includes(mod.key);
                    return (
                      <label
                        key={mod.key}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition ${
                          checked
                            ? 'bg-indigo-600/25 border-indigo-500/50 text-indigo-200'
                            : 'bg-slate-900/70 border-slate-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModuleInList(mod.key, newModules, setNewModules)}
                          className="accent-indigo-500"
                        />
                        <span>{mod.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </form>

            {editingClient && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!editInstName.trim()) return;
                  sendOwnerAction('EDIT_CLIENT', {
                    clientId: editingClient.clientId,
                    instituteName: editInstName.trim(),
                    ownerEmail: editOwnerEmail.trim(),
                    ownerPass: editOwnerPass,
                    whatsapp: editOwnerPhone.trim(),
                    planName: editPlan,
                    studentLimit: Number(editLimit),
                    monthlyFeeAmount: Number(editFee),
                    status: editStatus,
                    enabledModules: editModules,
                  });
                  setEditingClient(null);
                }}
                className="space-y-3 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={editInstName}
                    onChange={(e) => setEditInstName(e.target.value)}
                    placeholder="Coaching Name"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="email"
                    value={editOwnerEmail}
                    onChange={(e) => setEditOwnerEmail(e.target.value)}
                    placeholder="Client Email"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="text"
                    value={editOwnerPass}
                    onChange={(e) => setEditOwnerPass(e.target.value)}
                    placeholder="Password"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="text"
                    value={editOwnerPhone}
                    onChange={(e) => setEditOwnerPhone(e.target.value)}
                    placeholder="WhatsApp"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <select
                    value={editPlan}
                    onChange={(e) => setEditPlan(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  >
                    <option value="Starter Coaching">Starter Coaching</option>
                    <option value="Pro Coaching">Pro Coaching</option>
                    <option value="Enterprise Campus">Enterprise Campus</option>
                  </select>
                  <input
                    type="number"
                    value={editLimit}
                    onChange={(e) => setEditLimit(Number(e.target.value))}
                    placeholder="Student Limit"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <input
                    type="number"
                    value={editFee}
                    onChange={(e) => setEditFee(Number(e.target.value))}
                    placeholder="Monthly Fee (PKR)"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                  />
                  <div className="flex gap-2">
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                    >
                      <option value="Active">Active</option>
                      <option value="Trial">Trial</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingClient(null)}
                      className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-indigo-500/20">
                  <div className="text-[11px] text-indigo-200">
                    Client Modules ({editModules.length} enabled):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {MODULE_OPTIONS.map((mod) => {
                      const checked = editModules.includes(mod.key);
                      return (
                        <label
                          key={mod.key}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition ${
                            checked
                              ? 'bg-indigo-600/30 border-indigo-400/50 text-white'
                              : 'bg-slate-900/80 border-slate-800 text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModuleInList(mod.key, editModules, setEditModules)}
                            className="accent-indigo-500"
                          />
                          <span>{mod.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </form>
            )}

            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[660px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5">Institute</th>
                    <th className="p-3.5">Email / Pass</th>
                    <th className="p-3.5">Plan & Modules</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {clients.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-5 text-center text-slate-400">
                        No clients added yet. Use the form above to create a client.
                      </td>
                    </tr>
                  ) : (
                    clients.map((c: any, idx: number) => {
                      const modCount = Array.isArray(c.enabledModules)
                        ? c.enabledModules.length
                        : ALL_MODULE_KEYS.length;
                      return (
                        <tr key={c.clientId || idx}>
                          <td className="p-3.5 font-semibold">{c.instituteName}</td>
                          <td className="p-3.5 text-slate-300">
                            {c.ownerEmail || '-'} {c.ownerPass ? `/ ${c.ownerPass}` : ''}
                          </td>
                          <td className="p-3.5">
                            <div>
                              {c.planName} ({c.studentLimit})
                            </div>
                            <div className="text-[11px] text-indigo-300">
                              {modCount} / {ALL_MODULE_KEYS.length} modules
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 font-medium">
                              {c.status}
                            </span>
                          </td>
                          <td className="p-3.5 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePreviewClient(c)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3" /> Preview Portal
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingClient(c);
                                setEditInstName(c.instituteName || '');
                                setEditOwnerEmail(c.ownerEmail || '');
                                setEditOwnerPass(c.ownerPass || '');
                                setEditOwnerPhone(c.whatsapp || '');
                                setEditPlan(c.planName || 'Pro Coaching');
                                setEditLimit(Number(c.studentLimit || 300));
                                setEditFee(Number(c.monthlyFeeAmount || 15000));
                                setEditStatus(c.status || 'Active');
                                setEditModules(
                                  Array.isArray(c.enabledModules)
                                    ? [...c.enabledModules]
                                    : [...ALL_MODULE_KEYS]
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                sendOwnerAction('SET_CLIENT_STATUS', {
                                  clientId: c.clientId,
                                  status: c.status === 'Active' ? 'Suspended' : 'Active',
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 whitespace-nowrap"
                            >
                              {c.status === 'Active' ? 'Suspend' : 'Activate'}
                            </button>

                            {c.status === 'Trial' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  sendOwnerAction('EXTEND_CLIENT_TRIAL', {
                                    clientId: c.clientId,
                                    days: 4,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
                              >
                                +4 Trial Days
                              </button>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 whitespace-nowrap">
                                Permanent
                              </span>
                            )}

                            {isPlatformOwner && (
                              <button
                                type="button"
                                onClick={() =>
                                  sendOwnerAction('DELETE_CLIENT', { clientId: c.clientId })
                                }
                                className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Trash2 className="w-3 h-3" /> Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_trial' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Trial & Kill-Switch Controls</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-3">
                <div className="text-xs text-slate-400">Global Trial Status</div>
                <div className="text-lg font-bold">
                  {ownerSys?.trialKilled ? 'Trial Disabled (Killed)' : 'Trial Active'}
                </div>
                {isPlatformOwner && (
                  <button
                    type="button"
                    onClick={() => sendOwnerAction('TOGGLE_TRIAL_KILL')}
                    className="px-3.5 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-xs font-semibold whitespace-nowrap"
                  >
                    {ownerSys?.trialKilled ? 'Re-enable Free Trial' : 'Kill Free Trial'}
                  </button>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-3">
                <div className="text-xs text-slate-400">Extend Trial Days</div>
                <div className="text-lg font-bold">Extra Days: +{ownerSys?.trialExtraDays || 0}</div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={extraTrialDays}
                    onChange={(e) => setExtraTrialDays(Number(e.target.value))}
                    className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => sendOwnerAction('EXTEND_GLOBAL_TRIAL', { days: extraTrialDays })}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap"
                  >
                    Add Days
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-3">
                <div className="text-xs text-slate-400">Trial IP Lock Registry</div>
                <div className="text-lg font-bold">
                  {(ownerSys?.trialIpRegistry || []).length} Tracked IPs
                </div>
                {isPlatformOwner && (
                  <button
                    type="button"
                    onClick={() => sendOwnerAction('RESET_TRIAL_IPS')}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold whitespace-nowrap"
                  >
                    Reset Trial IPs
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_billing' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Billing & Revenue</h2>
            <div className="p-5 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
              <div className="text-xs text-slate-400">Paid Monthly Subscriptions</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">
                PKR {ownerRevenue.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[440px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5">Institute</th>
                    <th className="p-3.5">Monthly Fee</th>
                    <th className="p-3.5">Billing Status</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {clients.map((c: any) => (
                    <tr key={c.clientId}>
                      <td className="p-3.5 font-semibold">{c.instituteName}</td>
                      <td className="p-3.5">{c.monthlyFee || 'PKR 15,000'}</td>
                      <td className="p-3.5">{c.billingStatus || 'Paid'}</td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            sendOwnerAction('TOGGLE_BILLING_STATUS', { clientId: c.clientId })
                          }
                          className="px-3 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 whitespace-nowrap"
                        >
                          Toggle Paid/Unpaid
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_plans' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Plan & Student Limits</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: 'Starter Coaching', limit: 150, price: 'PKR 8,000/mo' },
                { name: 'Pro Coaching', limit: 300, price: 'PKR 15,000/mo' },
                { name: 'Enterprise Campus', limit: 1000, price: 'PKR 30,000/mo' },
              ].map((pl) => (
                <div
                  key={pl.name}
                  className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-1"
                >
                  <div className="font-bold text-sm">{pl.name}</div>
                  <div className="text-xs text-indigo-300">{pl.price}</div>
                  <div className="text-xs text-slate-400">Student Cap: {pl.limit}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_health' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
              <div className="text-xs text-slate-400">Active Workspaces</div>
              <div className="text-2xl font-bold mt-1">{workspacesCount}</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
              <div className="text-xs text-slate-400">Registered Clients</div>
              <div className="text-2xl font-bold mt-1">{clients.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
              <div className="text-xs text-slate-400">System Status</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">Healthy</div>
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_logs' && (
          <div className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold">IP & Activity Logs</h2>
            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md p-4 space-y-2 text-xs">
              {(ownerSys?.activityLogs || []).length === 0 ? (
                <div className="text-slate-400">No activity logs recorded yet.</div>
              ) : (
                [...(ownerSys?.activityLogs || [])].reverse().map((log: any, i: number) => (
                  <div
                    key={i}
                    className="flex flex-wrap justify-between gap-2 py-1.5 border-b border-slate-800/60"
                  >
                    <span>
                      <strong>{log.actor}</strong> — {log.action}
                    </span>
                    <span className="text-slate-400">
                      IP: {log.ip || 'N/A'} • {log.time}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {isOwner && activeNav === 'owner_notices' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Platform Announcements</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!annTitle.trim() || !annMsg.trim()) return;
                sendOwnerAction('SEND_ANNOUNCEMENT', { title: annTitle, message: annMsg });
                setAnnTitle('');
                setAnnMsg('');
              }}
              className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-3"
            >
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement Title"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <textarea
                required
                value={annMsg}
                onChange={(e) => setAnnMsg(e.target.value)}
                placeholder="Message to all coaching workspaces..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap"
              >
                Publish Notice
              </button>
            </form>
          </div>
        )}

        {/* ================= TEACHER DASHBOARD OVERVIEW ================= */}
        {isTeacher && activeNav === 'dashboard' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">
              Welcome, {user.name} — Teacher Dashboard
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {hasModule('batches') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Assigned Batches</div>
                  <div className="text-xl sm:text-2xl font-bold mt-1">{batches.length}</div>
                </div>
              )}
              {hasModule('students') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Students in View</div>
                  <div className="text-xl sm:text-2xl font-bold mt-1">{students.length}</div>
                </div>
              )}
              {hasModule('syllabus') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Syllabus Completed</div>
                  <div className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1">
                    {completedSyllabusCount} / {syllabus.length}
                  </div>
                </div>
              )}
              {hasModule('doubts') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Open Doubts</div>
                  <div className="text-xl sm:text-2xl font-bold text-amber-300 mt-1">
                    {doubts.filter((d: any) => !d.reply).length}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= STUDENT DASHBOARD OVERVIEW ================= */}
        {isStudent && activeNav === 'dashboard' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">
              Welcome, {myStudentProfile?.name || user.name} — Student Portal
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {hasModule('batches') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">My Batch</div>
                  <div className="text-base sm:text-lg font-bold mt-1 truncate">
                    {myStudentProfile?.batch || 'Not Assigned'}
                  </div>
                </div>
              )}
              {hasModule('attendance') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Today Attendance</div>
                  <div className="text-lg sm:text-xl font-bold text-emerald-400 mt-1">
                    {myStudentProfile?.todayAttendance || 'Present'}
                  </div>
                </div>
              )}
              {hasModule('exams') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Tests Taken</div>
                  <div className="text-xl sm:text-2xl font-bold mt-1">{tests.length}</div>
                </div>
              )}
              {hasModule('fees') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Pending Fee Dues</div>
                  <div className="text-lg sm:text-2xl font-bold text-amber-300 mt-1">
                    PKR {totalPending.toLocaleString()}
                  </div>
                </div>
              )}
            </div>

            {myStudentProfile && (
              <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs space-y-1.5">
                <div className="font-bold text-sm text-indigo-300">My Student Profile</div>
                <div>
                  Name: <strong>{myStudentProfile.name}</strong>
                </div>
                <div>
                  Father / Guardian: <strong>{myStudentProfile.fatherName || '-'}</strong>
                </div>
                <div>
                  Parent Phone: <strong>{myStudentProfile.phone || '-'}</strong>
                </div>
                {hasModule('attendance') && (
                  <div>
                    Absents Count: <strong>{myStudentProfile.absentCount || 0}</strong>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= ADMIN DASHBOARD OVERVIEW ================= */}
        {isAdminPortal && activeNav === 'dashboard' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">
              {data?.instituteName || user.name} — Dashboard
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {hasModule('students') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Total Students</div>
                  <div className="text-xl sm:text-2xl font-bold mt-1">{students.length}</div>
                </div>
              )}
              {hasModule('batches') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Batches</div>
                  <div className="text-xl sm:text-2xl font-bold mt-1">{batches.length}</div>
                </div>
              )}
              {hasModule('fees') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Fees Collected</div>
                  <div className="text-lg sm:text-2xl font-bold text-emerald-400 mt-1">
                    PKR {totalCollected.toLocaleString()}
                  </div>
                </div>
              )}
              {hasModule('fees') && (
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md">
                  <div className="text-xs text-slate-400">Pending Fees</div>
                  <div className="text-lg sm:text-2xl font-bold text-amber-300 mt-1">
                    PKR {totalPending.toLocaleString()}
                  </div>
                </div>
              )}
            </div>

            {announcements.length > 0 && (
              <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30 space-y-2">
                <div className="text-xs font-bold text-indigo-300">Latest Notices</div>
                {announcements.map((a: any, i: number) => (
                  <div key={a.id || i} className="text-xs text-slate-200">
                    <strong>{a.title}:</strong> {a.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= SHARED / MODULAR / ROLE-FILTERED MODULES ================= */}
        {isAdminPortal && hasModule('alerts') && activeNav === 'alerts' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Alerts & Attendance Warnings</h2>
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs space-y-2">
              {weakStudents.length === 0 ? (
                <div className="text-slate-400">No active alerts right now.</div>
              ) : (
                weakStudents.map((s: any) => (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25"
                  >
                    <strong>{s.name}</strong> ({s.batch}) — Absents: {s.absentCount || 0} • Today:{' '}
                    {s.todayAttendance || 'Present'}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {isAdminPortal && hasModule('students') && activeNav === 'students' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">Student Admissions & Profiles</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!stuName.trim()) return;
                sendCoachingAction('ADD_STUDENT', {
                  name: stuName.trim(),
                  fatherName: stuFather.trim(),
                  email: stuEmail.trim(),
                  password: stuPass,
                  batch: stuBatch,
                  phone: stuPhone.trim(),
                });
                setStuName('');
                setStuFather('');
                setStuEmail('');
                setStuPhone('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
            >
              <input
                type="text"
                required
                value={stuName}
                onChange={(e) => setStuName(e.target.value)}
                placeholder="Student Name"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={stuFather}
                onChange={(e) => setStuFather(e.target.value)}
                placeholder="Father / Guardian"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="email"
                value={stuEmail}
                onChange={(e) => setStuEmail(e.target.value)}
                placeholder="Student Email"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={stuPass}
                onChange={(e) => setStuPass(e.target.value)}
                placeholder="Student Pass"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={stuBatch}
                onChange={(e) => setStuBatch(e.target.value)}
                placeholder="10th Science"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={stuPhone}
                onChange={(e) => setStuPhone(e.target.value)}
                placeholder="Parent Phone"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap"
              >
                + Admit
              </button>
            </form>

            {editingStudent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_STUDENT', {
                    id: editingStudent.id,
                    name: editStuName,
                    fatherName: editStuFather,
                    batch: editStuBatch,
                    phone: editStuPhone,
                  });
                  setEditingStudent(null);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <input
                  type="text"
                  value={editStuName}
                  onChange={(e) => setEditStuName(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editStuFather}
                  onChange={(e) => setEditStuFather(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editStuBatch}
                  onChange={(e) => setEditStuBatch(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editStuPhone}
                  onChange={(e) => setEditStuPhone(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[520px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5">Name</th>
                    <th className="p-3.5">Parent Phone</th>
                    <th className="p-3.5">Batch</th>
                    <th className="p-3.5">Login</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {students.map((s: any) => (
                    <tr key={s.id}>
                      <td className="p-3.5 font-semibold">{s.name}</td>
                      <td className="p-3.5">{s.phone || '-'}</td>
                      <td className="p-3.5">{s.batch || '-'}</td>
                      <td className="p-3.5 text-slate-400">{s.email || '-'}</td>
                      <td className="p-3.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudent(s);
                            setEditStuName(s.name || '');
                            setEditStuFather(s.fatherName || '');
                            setEditStuBatch(s.batch || '');
                            setEditStuPhone(s.phone || '');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => sendCoachingAction('DELETE_STUDENT', { id: s.id })}
                          className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 whitespace-nowrap"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && hasModule('batches') && activeNav === 'batches' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">
              {isStudent ? 'My Batch & Schedule' : isTeacher ? 'My Batches' : 'Batches & Timetable'}
            </h2>

            {isAdminPortal && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!batchName.trim()) return;
                  const chosenTeacher = teachers.find((t: any) => t.id === batchTeacherId);
                  sendCoachingAction('ADD_BATCH', {
                    name: batchName.trim(),
                    teacherId: chosenTeacher?.id || '',
                    teacher: chosenTeacher?.name || '',
                    schedule: batchSchedule.trim(),
                    fee: Number(batchFee || 0),
                  });
                  setBatchName('');
                  setBatchTeacherId('');
                  setBatchSchedule('');
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
              >
                <input
                  type="text"
                  required
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="Batch Name"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <select
                  value={batchTeacherId}
                  onChange={(e) => setBatchTeacherId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.subject ? `(${t.subject})` : ''}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={batchSchedule}
                  onChange={(e) => setBatchSchedule(e.target.value)}
                  placeholder="Mon-Wed-Fri 4PM"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={batchFee}
                  onChange={(e) => setBatchFee(e.target.value)}
                  placeholder="Monthly Fee"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap"
                >
                  + Add Batch
                </button>
              </form>
            )}

            {isAdminPortal && editingBatch && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const chosenTeacher = teachers.find((t: any) => t.id === editBatchTeacherId);
                  sendCoachingAction('EDIT_BATCH', {
                    id: editingBatch.id,
                    name: editBatchName.trim(),
                    teacherId: chosenTeacher?.id || '',
                    teacher: chosenTeacher?.name || '',
                    schedule: editBatchSchedule.trim(),
                    fee: Number(editBatchFee || 0),
                  });
                  setEditingBatch(null);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <input
                  type="text"
                  required
                  value={editBatchName}
                  onChange={(e) => setEditBatchName(e.target.value)}
                  placeholder="Batch Name"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <select
                  value={editBatchTeacherId}
                  onChange={(e) => setEditBatchTeacherId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.subject ? `(${t.subject})` : ''}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={editBatchSchedule}
                  onChange={(e) => setEditBatchSchedule(e.target.value)}
                  placeholder="Schedule"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={editBatchFee}
                  onChange={(e) => setEditBatchFee(e.target.value)}
                  placeholder="Fee"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBatch(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {batches.map((b: any) => {
                const matchedTeacher = teachers.find((t: any) => t.id === b.teacherId);
                return (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-sm">{b.name}</div>
                      {isAdminPortal && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBatch(b);
                            setEditBatchName(b.name || '');
                            setEditBatchTeacherId(matchedTeacher?.id || b.teacherId || '');
                            setEditBatchSchedule(b.schedule || '');
                            setEditBatchFee(String(b.fee ?? 5000));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-slate-300">
                      Teacher: {matchedTeacher?.name || b.teacher || '-'}
                    </div>
                    <div className="text-xs text-slate-400">Schedule: {b.schedule || '-'}</div>
                    {!isStudent && (
                      <div className="text-xs text-emerald-400">
                        Fee: PKR {Number(b.fee || 0).toLocaleString()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!isOwner && hasModule('attendance') && activeNav === 'attendance' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">
              {isStudent ? 'My Attendance Record' : 'Attendance Marking'}
            </h2>
            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[460px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Batch</th>
                    <th className="p-3.5">Today</th>
                    <th className="p-3.5">Absents</th>
                    {!isStudent && <th className="p-3.5">Mark</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {students.map((s: any) => (
                    <tr key={s.id}>
                      <td className="p-3.5 font-semibold">{s.name}</td>
                      <td className="p-3.5">{s.batch || '-'}</td>
                      <td className="p-3.5">{s.todayAttendance || 'Present'}</td>
                      <td className="p-3.5">{s.absentCount || 0}</td>
                      {!isStudent && (
                        <td className="p-3.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              sendCoachingAction('EDIT_STUDENT', {
                                id: s.id,
                                todayAttendance: 'Present',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 whitespace-nowrap"
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              sendCoachingAction('EDIT_STUDENT', {
                                id: s.id,
                                todayAttendance: 'Absent',
                                absentCount: Number(s.absentCount || 0) + 1,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-300 whitespace-nowrap"
                          >
                            Absent
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && hasModule('syllabus') && activeNav === 'syllabus' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">
              {isStudent ? 'Syllabus Progress' : 'Syllabus Tracker'}
            </h2>

            {!isStudent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!syllabusTopic.trim()) return;
                  sendCoachingAction('ADD_SYLLABUS_TOPIC', {
                    id: 'syl_' + Date.now(),
                    subject: syllabusSubject,
                    chapter: syllabusChapter,
                    topic: syllabusTopic.trim(),
                    completed: false,
                  });
                  setSyllabusTopic('');
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
              >
                <input
                  type="text"
                  value={syllabusSubject}
                  onChange={(e) => setSyllabusSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={syllabusChapter}
                  onChange={(e) => setSyllabusChapter(e.target.value)}
                  placeholder="Chapter"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  required
                  value={syllabusTopic}
                  onChange={(e) => setSyllabusTopic(e.target.value)}
                  placeholder="Topic Name"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap"
                >
                  + Add Topic
                </button>
              </form>
            )}

            {!isStudent && editingSyllabus && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_SYLLABUS_TOPIC', {
                    id: editingSyllabus.id,
                    subject: editSylSubject.trim(),
                    chapter: editSylChapter.trim(),
                    topic: editSylTopic.trim(),
                  });
                  setEditingSyllabus(null);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <input
                  type="text"
                  value={editSylSubject}
                  onChange={(e) => setEditSylSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editSylChapter}
                  onChange={(e) => setEditSylChapter(e.target.value)}
                  placeholder="Chapter"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  required
                  value={editSylTopic}
                  onChange={(e) => setEditSylTopic(e.target.value)}
                  placeholder="Topic Name"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSyllabus(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {syllabus.map((item: any) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs"
                >
                  <div className="min-w-0">
                    <strong>{item.topic}</strong> —{' '}
                    <span className="text-slate-400">
                      {item.subject}
                      {item.chapter ? ` • ${item.chapter}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isStudent && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSyllabus(item);
                          setEditSylSubject(item.subject || '');
                          setEditSylChapter(item.chapter || '');
                          setEditSylTopic(item.topic || '');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                    )}
                    {isStudent ? (
                      <span
                        className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap ${
                          item.completed
                            ? 'bg-emerald-600/25 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.completed ? 'Completed' : 'Pending'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendCoachingAction('TOGGLE_SYLLABUS_TOPIC', { id: item.id })}
                        className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap ${
                          item.completed
                            ? 'bg-emerald-600/25 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.completed ? 'Completed' : 'Pending'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(isAdminPortal || isStudent) && hasModule('fees') && activeNav === 'fees' && (
          <div className="space-y-5">
            <h2 className="text-lg sm:text-xl font-bold">
              {isStudent ? 'My Fee Challans' : 'Fees & Challans'}
            </h2>

            {isAdminPortal && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const chosenStudent = students.find((s: any) => s.id === feeStudentId);
                  sendCoachingAction('ADD_CHALLAN', {
                    studentId: chosenStudent?.id || feeStudentId || '',
                    studentName: chosenStudent?.name || 'General Student',
                    month: feeMonth,
                    amount: Number(feeAmount || 0),
                    dueDate: feeDueDate,
                    status: 'Pending',
                  });
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
              >
                <select
                  value={feeStudentId}
                  onChange={(e) => setFeeStudentId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="">Select Student</option>
                  {students.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.batch ? `(${s.batch})` : ''}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={feeMonth}
                  onChange={(e) => setFeeMonth(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="date"
                  value={feeDueDate}
                  onChange={(e) => setFeeDueDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap"
                >
                  + Generate Challan
                </button>
              </form>
            )}

            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[460px]">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Month</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    {isAdminPortal && <th className="p-3.5">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {challans.map((c: any) => {
                    const matchedStudent = students.find((s: any) => s.id === c.studentId);
                    return (
                      <tr key={c.id}>
                        <td className="p-3.5 font-semibold">
                          {matchedStudent?.name || c.studentName || 'Student'}
                        </td>
                        <td className="p-3.5">{c.month}</td>
                        <td className="p-3.5">PKR {Number(c.amount || 0).toLocaleString()}</td>
                        <td className="p-3.5">{c.status}</td>
                        {isAdminPortal && (
                          <td className="p-3.5">
                            {c.status !== 'Paid' && (
                              <button
                                type="button"
                                onClick={() => sendCoachingAction('MARK_CHALLAN_PAID', { id: c.id })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600/25 text-emerald-300 whitespace-nowrap"
                              >
                                Mark Paid
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isOwner && hasModule('exams') && activeNav === 'exams' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">
              {isStudent ? 'My Test Results & Grades' : 'Exams & Test Marks'}
            </h2>

            {!isStudent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!testTitle.trim()) return;
                  const chosenStudent = students.find((s: any) => s.id === testStudentId);
                  sendCoachingAction('ADD_TEST', {
                    title: testTitle.trim(),
                    subject: testSubject,
                    studentId: chosenStudent?.id || testStudentId || '',
                    studentName: chosenStudent?.name || 'Student',
                    obtainedMarks: Number(obtainedMarks || 0),
                    totalMarks: Number(totalMarks || 100),
                  });
                  setTestTitle('');
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
              >
                <select
                  value={testStudentId}
                  onChange={(e) => setTestStudentId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="">Select Student</option>
                  {students.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.batch ? `(${s.batch})` : ''}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Test Title"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={testSubject}
                  onChange={(e) => setTestSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={obtainedMarks}
                  onChange={(e) => setObtainedMarks(e.target.value)}
                  placeholder="Obtained"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  placeholder="Total"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap"
                >
                  + Save Result
                </button>
              </form>
            )}

            <div className="space-y-2">
              {tests.map((t: any) => {
                const matchedStudent = students.find((s: any) => s.id === t.studentId);
                return (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      <strong>{matchedStudent?.name || t.studentName || 'Student'}</strong> —{' '}
                      <strong>{t.title}</strong> ({t.subject}) — {t.obtainedMarks}/{t.totalMarks}
                    </span>
                    <span className="font-bold text-indigo-300 whitespace-nowrap">
                      Grade: {t.grade}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!isOwner && hasModule('doubts') && activeNav === 'doubts' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Homework & Doubt Box</h2>

            {!isTeacher && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!doubtQuestion.trim()) return;
                  sendCoachingAction('ADD_DOUBT', {
                    id: 'dbt_' + Date.now(),
                    subject: doubtSubject,
                    question: doubtQuestion.trim(),
                    reply: '',
                  });
                  setDoubtQuestion('');
                }}
                className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
              >
                <input
                  type="text"
                  value={doubtSubject}
                  onChange={(e) => setDoubtSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  required
                  value={doubtQuestion}
                  onChange={(e) => setDoubtQuestion(e.target.value)}
                  placeholder="Ask a question or post homework..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Post
                </button>
              </form>
            )}

            {!isTeacher && editingDoubt && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_DOUBT', {
                    id: editingDoubt.id,
                    subject: editDbtSubject.trim(),
                    question: editDbtQuestion.trim(),
                  });
                  setEditingDoubt(null);
                }}
                className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <input
                  type="text"
                  value={editDbtSubject}
                  onChange={(e) => setEditDbtSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  required
                  value={editDbtQuestion}
                  onChange={(e) => setEditDbtQuestion(e.target.value)}
                  placeholder="Question"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDoubt(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {doubts.map((db: any) => (
                <div
                  key={db.id}
                  className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong>[{db.subject}]</strong> {db.question}
                    </div>
                    {!isTeacher && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDoubt(db);
                          setEditDbtSubject(db.subject || '');
                          setEditDbtQuestion(db.question || '');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                    )}
                  </div>
                  {db.reply && <div className="text-emerald-300">Reply: {db.reply}</div>}
                  {!isStudent && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={doubtReplyText[db.id] || ''}
                        onChange={(e) =>
                          setDoubtReplyText((prev) => ({ ...prev, [db.id]: e.target.value }))
                        }
                        placeholder="Write reply..."
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-slate-900/85 border border-slate-700 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          sendCoachingAction('REPLY_DOUBT', {
                            id: db.id,
                            reply: doubtReplyText[db.id] || '',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {isAdminPortal && hasModule('weak') && activeNav === 'weak' && (
          <div className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold">Weak / Absent Students</h2>
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs space-y-2">
              {weakStudents.length === 0 ? (
                <div className="text-slate-400">All students have regular attendance.</div>
              ) : (
                weakStudents.map((s: any) => (
                  <div
                    key={s.id}
                    className="py-1.5 border-b border-slate-800/60 flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      <strong>{s.name}</strong> ({s.batch})
                    </span>
                    <span className="text-amber-300 whitespace-nowrap">
                      Absents: {s.absentCount || 0}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {isAdminPortal && hasModule('teachers') && activeNav === 'teachers' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Teachers & Staff</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tchName.trim()) return;
                sendCoachingAction('ADD_TEACHER', {
                  name: tchName.trim(),
                  subject: tchSubject.trim(),
                  phone: tchPhone.trim(),
                  email: tchEmail.trim(),
                  password: tchPass,
                  salary: Number(tchSalary || 0),
                });
                setTchName('');
                setTchSubject('');
                setTchPhone('');
                setTchEmail('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
            >
              <input
                type="text"
                required
                value={tchName}
                onChange={(e) => setTchName(e.target.value)}
                placeholder="Teacher Name"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={tchSubject}
                onChange={(e) => setTchSubject(e.target.value)}
                placeholder="Subject"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={tchPhone}
                onChange={(e) => setTchPhone(e.target.value)}
                placeholder="Phone"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="email"
                value={tchEmail}
                onChange={(e) => setTchEmail(e.target.value)}
                placeholder="Teacher Email"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={tchPass}
                onChange={(e) => setTchPass(e.target.value)}
                placeholder="Teacher Pass"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="number"
                value={tchSalary}
                onChange={(e) => setTchSalary(e.target.value)}
                placeholder="Salary"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap"
              >
                + Add Teacher
              </button>
            </form>

            {editingTeacher && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCoachingAction('EDIT_TEACHER', {
                    id: editingTeacher.id,
                    name: editTchName.trim(),
                    subject: editTchSubject.trim(),
                    phone: editTchPhone.trim(),
                    salary: Number(editTchSalary || 0),
                  });
                  setEditingTeacher(null);
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/40"
              >
                <input
                  type="text"
                  required
                  value={editTchName}
                  onChange={(e) => setEditTchName(e.target.value)}
                  placeholder="Teacher Name"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editTchSubject}
                  onChange={(e) => setEditTchSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={editTchPhone}
                  onChange={(e) => setEditTchPhone(e.target.value)}
                  placeholder="Phone"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <input
                  type="number"
                  value={editTchSalary}
                  onChange={(e) => setEditTchSalary(e.target.value)}
                  placeholder="Salary"
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold whitespace-nowrap"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTeacher(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {teachers.map((t: any) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm">{t.name}</div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTeacher(t);
                        setEditTchName(t.name || '');
                        setEditTchSubject(t.subject || '');
                        setEditTchPhone(t.phone || '');
                        setEditTchSalary(String(t.salary ?? 35000));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                  </div>
                  <div className="text-slate-300">Subject: {t.subject || '-'}</div>
                  <div className="text-slate-400">Phone: {t.phone || '-'}</div>
                  {t.email && <div className="text-slate-400">Login: {t.email}</div>}
                  <div className="text-emerald-400">
                    Salary: PKR {Number(t.salary || 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(isAdminPortal || isTeacher) && hasModule('leaves') && activeNav === 'leaves' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">
              {isTeacher ? 'My Leave Requests' : 'Teacher Leave Requests'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const chosenTeacher = teachers.find((t: any) => t.id === leaveTeacherId);
                sendCoachingAction('REQUEST_TEACHER_LEAVE', {
                  id: 'lv_' + Date.now(),
                  teacherId: chosenTeacher?.id || user.teacherId || leaveTeacherId || '',
                  teacherName: chosenTeacher?.name || user.name || 'Teacher',
                  date: leaveDate,
                  reason: leaveReason.trim(),
                  status: 'Pending',
                });
                setLeaveTeacherId('');
                setLeaveReason('');
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md"
            >
              {isAdminPortal && (
                <select
                  required
                  value={leaveTeacherId}
                  onChange={(e) => setLeaveTeacherId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.subject ? `(${t.subject})` : ''}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="date"
                value={leaveDate}
                onChange={(e) => setLeaveDate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <input
                type="text"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Reason"
                className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold whitespace-nowrap"
              >
                Request Leave
              </button>
            </form>

            <div className="space-y-2">
              {leaves.map((lv: any) => {
                const matchedTeacher = teachers.find((t: any) => t.id === lv.teacherId);
                return (
                  <div
                    key={lv.id}
                    className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 backdrop-blur-md text-xs flex flex-wrap justify-between items-center gap-2"
                  >
                    <div>
                      <strong>{matchedTeacher?.name || lv.teacherName || 'Teacher'}</strong> ({lv.date}) —{' '}
                      {lv.reason} • <span>{lv.status}</span>
                    </div>
                    {isAdminPortal && lv.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => sendCoachingAction('APPROVE_LEAVE', { id: lv.id })}
                        className="px-3 py-1 rounded-lg bg-emerald-600/25 text-emerald-300 whitespace-nowrap shrink-0"
                      >
                        Approve
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isAdminPortal && hasModule('reports') && activeNav === 'reports' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Reports & Export</h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  exportCsv('students-report.csv', [
                    ['Name', 'Batch', 'Phone', 'Today Attendance', 'Absents'],
                    ...students.map((s: any) => [
                      s.name,
                      s.batch || '',
                      s.phone || '',
                      s.todayAttendance || 'Present',
                      String(s.absentCount || 0),
                    ]),
                  ])
                }
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" /> <span>Export Students CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4 shrink-0" /> <span>Print View</span>
              </button>
            </div>
          </div>
        )}

        {isAdminPortal && activeNav === 'plan' && (
          <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold">Trial / Plan Status</h2>
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/75 border border-slate-800 backdrop-blur-md space-y-3 text-xs">
              <div>
                Current Plan: <strong>{planLabel}</strong>
              </div>
              <div>
                Student Limit: <strong>{data?.studentLimit || 150}</strong>
              </div>
              <div>
                Active Modules: <strong>{enabledModules.length}</strong> ({enabledModules.join(', ') || 'None'})
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                >
                  <option value="Starter Coaching">Starter Coaching (150)</option>
                  <option value="Pro Coaching">Pro Coaching (300)</option>
                  <option value="Enterprise Campus">Enterprise Campus (1000)</option>
                </select>
                <input
                  type="number"
                  value={selectedLimit}
                  onChange={(e) => setSelectedLimit(Number(e.target.value))}
                  className="w-28 px-3 py-2 rounded-xl bg-slate-900/85 border border-slate-700 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await sendCoachingAction('REQUEST_UPGRADE', {
                      planName: selectedPlan,
                      studentLimit: selectedLimit,
                    });
                    const wa = res?.whatsapp;
                    if (wa?.url && !wa?.sent) {
                      notify('Plan apply request ready — opening WhatsApp to 03213091550');
                      window.open(wa.url, '_blank', 'noopener,noreferrer');
                    } else if (wa?.sent) {
                      notify('Plan apply request sent to WhatsApp 03213091550');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Apply Plan
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}