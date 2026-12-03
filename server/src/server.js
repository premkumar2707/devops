import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { Server as SocketIOServer } from 'socket.io';
import { DEMO_USERS, NOTES_LIBRARY, QUESTION_BANK, EXAMS, INITIAL_MASTERY } from './demoData.js';

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'examnexus-dev-secret-2026';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'examnexus-refresh-secret-2026';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Hash demo passwords in memory on boot so plaintext comparison is never used
for (const u of DEMO_USERS) {
  if (!u.passwordHash && u.password) {
    u.passwordHash = bcrypt.hashSync(u.password, 10);
    delete u.password;
  }
}

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// Rate limiting
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40, message: { error: 'Too many login attempts, please try again later.' } });
app.use('/api/v1/', apiLimiter);
app.use('/api/v1/auth/login', authLimiter);

// Zod Request Schemas
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
const autosaveSchema = z.object({
  questionId: z.string().min(1),
  selectedKey: z.string().max(10).optional(),
  isMarkedReview: z.boolean().optional(),
});
const aiGenSchema = z.object({
  subject: z.string().min(2).max(100).default('Distributed Systems'),
  topic: z.string().min(2).max(100).default('Consensus'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium'),
  count: z.coerce.number().int().min(1).max(5).default(2),
});

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: ALLOWED_ORIGINS, credentials: true },
});

// Live in-memory state (real-time synchronized across portals)
const liveAttempts = new Map();
const examResults = [];
const uploadedNotes = [];
const teacherNotes = [];
const SUBJECTS = [
  { id: 'SUB-1', code: 'CS601', name: 'Distributed Systems', department: 'CSE', semester: 6 },
  { id: 'SUB-2', code: 'CS503', name: 'Database Internals', department: 'CSE', semester: 5 },
  { id: 'SUB-3', code: 'CS604', name: 'Machine Learning', department: 'CSE', semester: 6 },
  { id: 'SUB-4', code: 'CS502', name: 'Computer Networks', department: 'CSE', semester: 5 },
  { id: 'SUB-5', code: 'CS401', name: 'Operating Systems', department: 'CSE', semester: 4 },
  { id: 'SUB-6', code: 'CS605', name: 'IoT & Embedded', department: 'CSE', semester: 6 },
];

// Ensure every question has semester, isImportant, and questionType metadata
for (let i = 0; i < QUESTION_BANK.length; i++) {
  const q = QUESTION_BANK[i];
  const matchedSub = SUBJECTS.find((s) => s.name.toLowerCase() === (q.subject || '').toLowerCase());
  if (!q.semester) q.semester = matchedSub?.semester || 6;
  if (q.isImportant === undefined) q.isImportant = i % 2 === 0;
  if (!q.questionType) q.questionType = q.isImportant ? 'FIXED_IMP' : 'TOPIC_WISE';
}
const auditLogs = [
  { id: 'AUD-1', time: new Date().toISOString(), actor: 'SYSTEM', action: 'SERVER_BOOT', detail: 'EXAMNEXUS AI Real-Time Node+Socket.IO Engine initialized' },
];
const telemetryFeed = [];
const activityFeed = [
  { id: 'ACT-1', title: 'New result published', timeAgo: '2 min ago', createdAt: new Date(Date.now() - 120000).toISOString(), type: 'result' },
  { id: 'ACT-2', title: 'Arjun completed a practice test', timeAgo: '3 min ago', createdAt: new Date(Date.now() - 180000).toISOString(), type: 'exam' },
  { id: 'ACT-3', title: 'Study plan updated by AI Engine', timeAgo: '5 min ago', createdAt: new Date(Date.now() - 300000).toISOString(), type: 'plan' },
];

const studyPlanTasks = [
  { id: 'SP-1', topic: 'Revise Transactions & Isolation', block: 'Block A · Library', durationMin: 35, priority: 'HIGH', completed: true },
  { id: 'SP-2', topic: 'Practice Raft Consensus MCQs', block: 'Block B · Research', durationMin: 25, priority: 'MEDIUM', completed: true },
  { id: 'SP-3', topic: 'Take Adaptive Recovery Mock Test', block: 'Block A · Notes', durationMin: 20, priority: 'HIGH', completed: false },
];

const notifications = [
  { id: 'NOTIF-1', title: 'CS601 Mid-Term Assessment is LIVE', body: 'Duration 45 mins · Server-timed examination ready in Exam Arena.', time: '10 mins ago', read: false, type: 'exam' },
  { id: 'NOTIF-2', title: 'Knowledge Gap Detected: Transactions & Isolation', body: 'Accuracy is 38%. AI Study Planner added 35m targeted recovery.', time: '1 hr ago', read: false, type: 'ai' },
  { id: 'NOTIF-3', title: 'New Notes Uploaded: CS503 MVCC & B+ Trees', body: 'Dr. Suma Rao K uploaded 62-page annotated module PDF.', time: '3 hrs ago', read: false, type: 'note' },
];

const performanceTrend = [
  { month: 'Jan', yourScore: 58, classAvg: 54 },
  { month: 'Feb', yourScore: 64, classAvg: 57 },
  { month: 'Mar', yourScore: 71, classAvg: 62 },
  { month: 'Apr', yourScore: 76, classAvg: 65 },
  { month: 'May', yourScore: 84, classAvg: 68 },
  { month: 'Jun', yourScore: 92.5, classAvg: 74 },
];

const achievements = [
  { id: 'ACH-1', title: '14-Day Learning Streak', desc: 'Studied consistently for 14 consecutive days', unlocked: true, progress: 100, icon: 'flame' },
  { id: 'ACH-2', title: 'Consensus Architect', desc: 'Achieved 80%+ in Distributed Systems assessments', unlocked: true, progress: 100, icon: 'trophy' },
  { id: 'ACH-3', title: 'Zero-Gap Recovery', desc: 'Turn a Critical Gap topic into Strong mastery', unlocked: false, progress: 65, icon: 'target' },
  { id: 'ACH-4', title: 'Speed & Precision', desc: 'Complete an exam with >90% accuracy under 25s/question', unlocked: true, progress: 100, icon: 'zap' },
];

function pushActivity(title, type = 'system') {
  const item = { id: `ACT-${Date.now()}`, title, timeAgo: 'Just now', createdAt: new Date().toISOString(), type };
  activityFeed.unshift(item);
  if (activityFeed.length > 20) activityFeed.pop();
  io.emit('platform:activity', item);
}

function buildStudentReport(period = 'daily') {
  const p = period === 'monthly' ? 'monthly' : period === 'weekly' ? 'weekly' : 'daily';
  const completedTasks = studyPlanTasks.filter((t) => t.completed).length;
  const totalTasks = studyPlanTasks.length || 1;
  const avgAccuracy = examResults.length
    ? Math.round(examResults.reduce((a, r) => a + r.percentage, 0) / examResults.length)
    : 92.5;
  const weakTopics = INITIAL_MASTERY.filter((m) => m.status === 'CRITICAL_GAP' || m.status === 'NEEDS_REVISION');
  const strongTopics = INITIAL_MASTERY.filter((m) => m.status === 'STRONG');

  return {
    period: p,
    generatedAt: new Date().toISOString(),
    summary: {
      overallAccuracy: avgAccuracy,
      examsCompleted: p === 'daily' ? Math.max(1, examResults.length) : p === 'weekly' ? 4 + examResults.length : 8 + examResults.length,
      questionsPracticed: p === 'daily' ? 18 + examResults.length * 10 : p === 'weekly' ? 68 + examResults.length * 10 : 145 + examResults.length * 10,
      notesUploaded: uploadedNotes.length,
      studyTasksCompleted: completedTasks,
      studyTasksTotal: totalTasks,
      studyMinutes: p === 'daily' ? 75 + completedTasks * 15 : p === 'weekly' ? 420 + completedTasks * 25 : 1620 + completedTasks * 45,
      streakDays: 14,
    },
    weakTopics: weakTopics.map((w) => ({ topic: w.topic, subject: w.subject, accuracy: w.accuracy, status: w.status })),
    strongTopics: strongTopics.map((s) => ({ topic: s.topic, subject: s.subject, accuracy: s.accuracy })),
    timeline: p === 'daily'
      ? [
          { label: '09:00 AM', accuracy: 82, questions: 6 },
          { label: '12:00 PM', accuracy: 88, questions: 8 },
          { label: '04:00 PM', accuracy: 91, questions: 10 },
          { label: 'Now', accuracy: avgAccuracy, questions: 12 + examResults.length * 5 },
        ]
      : p === 'weekly'
      ? [
          { label: 'Mon', accuracy: 78, questions: 12 },
          { label: 'Wed', accuracy: 84, questions: 18 },
          { label: 'Fri', accuracy: 89, questions: 20 },
          { label: 'Today', accuracy: avgAccuracy, questions: 18 + examResults.length * 5 },
        ]
      : [
          { label: 'Week 1', accuracy: 74, questions: 32 },
          { label: 'Week 2', accuracy: 81, questions: 40 },
          { label: 'Week 3', accuracy: 87, questions: 38 },
          { label: 'Week 4', accuracy: avgAccuracy, questions: 35 + examResults.length * 10 },
        ],
  };
}

function emitReportUpdate() {
  io.emit('student:report-update', {
    daily: buildStudentReport('daily'),
    weekly: buildStudentReport('weekly'),
    monthly: buildStudentReport('monthly'),
  });
}

function logAudit(actor, action, detail) {
  const entry = { id: `AUD-${auditLogs.length + 1}`, time: new Date().toISOString(), actor, action, detail };
  auditLogs.unshift(entry);
  if (auditLogs.length > 100) auditLogs.pop();
  io.emit('admin:audit', entry);
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role permissions' });
    }
    return next();
  };
}

// Health
app.get('/api/v1/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'examnexus-node-backend',
    realtimeClients: io.engine.clientsCount,
    activeAttempts: liveAttempts.size,
    timestamp: new Date().toISOString(),
  });
});

// Auth
app.post('/api/v1/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email and password (min 6 chars) required' });
  }
  const { email, password } = parsed.data;
  const user = DEMO_USERS.find((u) => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid institutional email or password' });
  }
  const { passwordHash: _, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '8h' });
  const refreshToken = jwt.sign({ id: user.id, type: 'refresh' }, REFRESH_SECRET, { expiresIn: '7d' });
  logAudit(user.email, 'LOGIN', `${user.role} signed in`);
  return res.json({ token, refreshToken, user: safeUser });
});

app.post('/api/v1/auth/refresh', (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) return res.status(401).json({ error: 'Refresh token required' });
  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = DEMO_USERS.find((u) => u.id === payload.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '8h' });
    return res.json({ token });
  } catch {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

app.get('/api/v1/auth/me', authMiddleware, (req, res) => {
  const user = DEMO_USERS.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash: _, ...safeUser } = user;
  return res.json({ user: safeUser });
});

app.patch('/api/v1/auth/profile', authMiddleware, (req, res) => {
  const user = DEMO_USERS.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { name, dailyGoalMinutes, phone, username, bio, avatarUrl, newPassword } = req.body || {};
  if (name) user.name = String(name).trim().slice(0, 80);
  if (dailyGoalMinutes) user.dailyGoalMinutes = Math.max(15, Math.min(300, Number(dailyGoalMinutes)));
  if (phone !== undefined) user.phone = String(phone).trim().slice(0, 25);
  if (username !== undefined) user.username = String(username).trim().slice(0, 40);
  if (bio !== undefined) user.bio = String(bio).trim().slice(0, 300);
  if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl).trim().slice(0, 500);
  if (newPassword && String(newPassword).length >= 6) {
    user.passwordHash = bcrypt.hashSync(String(newPassword), 10);
    logAudit(user.email, 'PASSWORD_CHANGE', `${user.name} updated their account password`);
  }
  const { passwordHash: _, ...safeUser } = user;
  logAudit(user.email, 'PROFILE_UPDATE', `Updated profile settings`);
  return res.json({ user: safeUser });
});

// Student Dashboard & Notes
app.get('/api/v1/student/dashboard', authMiddleware, requireRole('STUDENT', 'ADMIN'), (req, res) => {
  res.json({
    exams: EXAMS,
    notes: NOTES_LIBRARY,
    mastery: INITIAL_MASTERY,
    studyPlan: studyPlanTasks,
    recentResults: examResults.filter((r) => !r.studentId || r.studentId === req.user.id),
    attempts: examResults.filter((r) => !r.studentId || r.studentId === req.user.id),
    performanceTrend,
    notifications,
    achievements,
    activityFeed,
  });
});

app.patch('/api/v1/student/study-plan/:taskId', authMiddleware, (req, res) => {
  const task = studyPlanTasks.find((t) => t.id === req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  task.completed = Boolean(req.body?.completed);
  pushActivity(`Study task "${task.topic}" marked ${task.completed ? 'complete' : 'pending'}`, 'plan');
  emitReportUpdate();
  return res.json({ task });
});

app.post('/api/v1/student/study-plan', authMiddleware, (req, res) => {
  const { topic, block = 'Self-Study · AI Recommended', durationMin = 30, priority = 'HIGH' } = req.body || {};
  if (!topic) return res.status(400).json({ error: 'Topic is required' });
  const task = {
    id: `SP-${Date.now()}`,
    topic,
    block,
    durationMin: Number(durationMin) || 30,
    priority,
    completed: false,
  };
  studyPlanTasks.unshift(task);
  pushActivity(`Added "${topic}" to Study Planner`, 'plan');
  emitReportUpdate();
  return res.json({ task });
});

app.patch('/api/v1/notifications/:id/read', authMiddleware, (req, res) => {
  if (req.params.id === 'all') {
    notifications.forEach((n) => { n.read = true; });
    return res.json({ notifications });
  }
  const n = notifications.find((item) => item.id === req.params.id);
  if (n) n.read = true;
  return res.json({ notification: n, notifications });
});

// AI Learning Assistant (Dynamic Real-Time Syllabus & Question-Bank Grounded)
app.post('/api/v1/ai/assistant', authMiddleware, (req, res) => {
  const { prompt = '' } = req.body || {};
  const qLower = prompt.toLowerCase().trim();
  const stop = new Set(['what', 'which', 'when', 'where', 'how', 'explain', 'tell', 'about', 'with', 'from', 'that', 'this', 'your', 'please', 'help', 'mean', 'does']);
  const tokens = qLower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !stop.has(w));

  const weakTopics = INITIAL_MASTERY.filter((m) => m.status === 'CRITICAL_GAP' || m.status === 'NEEDS_REVISION');

  // Score QUESTION_BANK & NOTES_LIBRARY against user's exact query tokens
  const scoredQ = QUESTION_BANK.map((q) => {
    const hay = `${q.subject} ${q.topic} ${q.stem} ${q.explanation}`.toLowerCase();
    const hits = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
    return { q, hits };
  }).filter((x) => x.hits > 0).sort((a, b) => b.hits - a.hits);

  const scoredNote = NOTES_LIBRARY.map((n) => {
    const hay = `${n.code} ${n.subject} ${n.chapter} ${n.summary} ${(n.tags || []).join(' ')}`.toLowerCase();
    const hits = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
    return { n, hits };
  }).filter((x) => x.hits > 0).sort((a, b) => b.hits - a.hits);

  let reply = '';
  let sourceRef = 'EXAMNEXUS Real-Time Academic Engine';

  if (qLower.includes('weak') || qLower.includes('gap') || qLower.includes('focus') || qLower.includes('schedule') || qLower.includes('plan')) {
    reply = `Your current priority gaps are ${weakTopics.map((w) => `${w.topic} (${w.accuracy}%)`).join(', ')}. Suggested plan: 1) Review ${weakTopics[0]?.topic || 'Transactions & Isolation'} notes for 25 mins, 2) Solve 5 Important Practice Questions in Practice Tests, 3) Take a timed 10-question quiz.`;
    sourceRef = 'Adaptive Mastery & Study Planner Engine';
  } else if (qLower.includes('exam') || qLower.includes('upcoming') || qLower.includes('test')) {
    const live = EXAMS.filter((e) => e.status === 'LIVE' || e.status === 'AVAILABLE');
    reply = `You have ${live.length} active exams ready: ${live.map((e) => `${e.title} (${e.durationMinutes} min)`).join(' · ')}. You can start any of them from the Examinations tab or practice topic-wise in Practice Tests.`;
    sourceRef = 'Live Examination Registry';
  } else if (scoredQ.length > 0) {
    const top = scoredQ[0].q;
    const ansOpt = (top.options || []).find((o) => o.key === top.correctKey);
    reply = `Regarding "${prompt}": In ${top.subject} (${top.topic}), ${top.explanation} Key takeaway: ${ansOpt ? ansOpt.text : top.stem}`;
    sourceRef = `${top.subject} · ${top.topic} (${top.sourceRef || top.id})`;
  } else if (scoredNote.length > 0) {
    const topN = scoredNote[0].n;
    reply = `From ${topN.code} — ${topN.subject} (${topN.chapter}): ${topN.summary} You can upload this module or practice its approved questions in Practice Tests.`;
    sourceRef = `${topN.code} · ${topN.chapter}`;
  } else {
    const SUBJECT_KB = {
      physics: 'Physics studies matter, energy, motion, and fundamental forces. Key exam areas: Newton’s Laws (F=ma), Work-Energy Theorem, Thermodynamics (1st & 2nd Laws), Electromagnetism (Maxwell/Faraday), and Wave Optics. Tip: Always check SI units and free-body diagrams.',
      chemistry: 'Chemistry examines atomic structure, chemical bonding, thermodynamics, and reaction kinetics. Key exam areas: Periodic trends, Hybridization & VSEPR, Chemical Equilibrium (Kp/Kc), Electrochemistry (Nernst equation), and Organic reaction mechanisms.',
      calculus: 'Calculus focuses on limits, derivatives (rate of change), and integrals (area/accumulation). Key exam areas: Chain/Product/Quotient rules, Maxima-Minima, Integration by parts, and Fundamental Theorem of Calculus.',
      math: 'Mathematics covers Calculus, Linear Algebra (eigenvalues, matrices), Probability, and Discrete Math (graphs, recurrence relations). Practice step-by-step proofs and boundary conditions.',
      database: 'Database Internals cover ACID properties, MVCC (Multi-Version Concurrency Control), Isolation Levels (Read Committed vs Serializable), and B+ Tree indexing for fast range queries.',
      operating: 'Operating Systems manage CPU scheduling, Virtual Memory (paging/TLB), Deadlocks (Banker’s algorithm), and Concurrency (mutexes, semaphores).',
      network: 'Computer Networks cover TCP/IP, Congestion Control (TCP BBR vs Cubic), Routing (OSPF/BGP), DNS, and HTTP/TLS handshakes.',
    };
    const kbKey = Object.keys(SUBJECT_KB).find((k) => qLower.includes(k));
    if (kbKey) {
      reply = SUBJECT_KB[kbKey];
      sourceRef = `EXAMNEXUS Knowledge Base · ${kbKey.toUpperCase()}`;
    } else {
      const focus = tokens.length ? tokens.slice(0, 4).join(', ') : prompt;
      reply = `On "${prompt}": focus on (1) core definition & governing principles of ${focus}, (2) standard formulas or system invariants, and (3) common exam edge cases. Upload your notes in "Notes & Q-Bank" to auto-generate Very Important questions on ${focus}!`;
      sourceRef = `EXAMNEXUS Dynamic Tutor · ${focus}`;
    }
  }

  return res.json({
    reply,
    sourceRef,
    grounded: true,
    suggestedTopics: weakTopics.map((w) => w.topic),
  });
});

// Start Exam (Server-controlled timing, strips correctKey & explanation)
app.post('/api/v1/attempts/start', authMiddleware, (req, res) => {
  const examId = req.body?.examId || EXAMS[0].id;
  const exam = EXAMS.find((e) => e.id === examId) || EXAMS[0];

  const questions = exam.questionIds
    .map((qid) => QUESTION_BANK.find((q) => q.id === qid))
    .filter(Boolean)
    .map((q, idx) => ({
      index: idx + 1,
      id: q.id,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      bloomLevel: q.bloomLevel,
      marks: q.marks,
      negativeMarks: exam.mode === 'PRACTICE' ? 0 : q.negativeMarks,
      stem: q.stem,
      options: q.options,
    }));

  const attemptId = `ATT-${Date.now()}`;
  const startedAt = Date.now();
  const expiresAt = startedAt + exam.durationMinutes * 60 * 1000;

  const attempt = {
    id: attemptId,
    examId: exam.id,
    examTitle: exam.title,
    studentId: req.user.id,
    studentName: req.user.name,
    status: 'IN_PROGRESS',
    startedAt,
    expiresAt,
    durationSeconds: exam.durationMinutes * 60,
    answers: {},
    markedReview: {},
    events: [],
  };

  liveAttempts.set(attemptId, attempt);
  logAudit(req.user.email, 'EXAM_START', `Started ${exam.title} (${attemptId})`);
  pushActivity(`${req.user.name} started ${exam.title}`, 'exam');
  io.emit('faculty:live-update', { type: 'ATTEMPT_STARTED', attemptId, studentName: req.user.name, examTitle: exam.title });

  res.json({ attempt, exam, questions });
});

// Autosave Answer
app.put('/api/v1/attempts/:attemptId/autosave', authMiddleware, (req, res) => {
  const attempt = liveAttempts.get(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
  if (attempt.studentId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  if (attempt.status !== 'IN_PROGRESS') return res.status(409).json({ error: 'Attempt already submitted' });

  const { questionId, selectedKey, isMarkedReview } = req.body || {};
  if (questionId) {
    if (selectedKey !== undefined) attempt.answers[questionId] = selectedKey;
    if (isMarkedReview !== undefined) attempt.markedReview[questionId] = Boolean(isMarkedReview);
  }
  return res.json({ savedAt: new Date().toISOString(), answeredCount: Object.keys(attempt.answers).length });
});

// Integrity Event Telemetry
app.post('/api/v1/attempts/:attemptId/events', authMiddleware, (req, res) => {
  const attempt = liveAttempts.get(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
  if (attempt.studentId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  const evt = {
    attemptId: attempt.id,
    studentName: attempt.studentName,
    eventType: req.body?.eventType || 'TAB_SWITCH',
    occurredAt: new Date().toISOString(),
  };
  attempt.events.push(evt);
  telemetryFeed.unshift(evt);
  if (telemetryFeed.length > 50) telemetryFeed.pop();
  io.emit('faculty:telemetry', evt);
  return res.json({ recorded: true, totalEvents: attempt.events.length });
});

// Submit Exam (Transaction-safe / Idempotent Server Evaluation)
app.post('/api/v1/attempts/:attemptId/submit', authMiddleware, (req, res) => {
  const attempt = liveAttempts.get(req.params.attemptId);
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
  if (attempt.studentId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  if (attempt.status === 'SUBMITTED') {
    const existing = examResults.find((r) => r.attemptId === attempt.id);
    return res.json({ result: existing, alreadySubmitted: true });
  }

  const exam = EXAMS.find((e) => e.id === attempt.examId) || EXAMS[0];
  let score = 0;
  let maxScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  const topicBreakdown = {};
  const questionReview = [];

  for (const qid of exam.questionIds) {
    const q = QUESTION_BANK.find((item) => item.id === qid);
    if (!q) continue;
    maxScore += q.marks;
    if (!topicBreakdown[q.topic]) topicBreakdown[q.topic] = { topic: q.topic, correct: 0, total: 0 };
    topicBreakdown[q.topic].total += 1;

    const chosen = attempt.answers[qid];
    if (!chosen) {
      skippedCount += 1;
    } else if (chosen === q.correctKey) {
      score += q.marks;
      correctCount += 1;
      topicBreakdown[q.topic].correct += 1;
    } else {
      const penalty = exam.mode === 'PRACTICE' ? 0 : q.negativeMarks;
      score -= penalty;
      wrongCount += 1;
    }

    questionReview.push({
      id: q.id,
      topic: q.topic,
      stem: q.stem,
      options: q.options,
      chosenKey: chosen || null,
      correctKey: q.correctKey,
      isCorrect: chosen === q.correctKey,
      explanation: q.explanation,
      sourceRef: q.sourceRef,
    });
  }

  attempt.status = 'SUBMITTED';
  const percentage = maxScore > 0 ? Math.max(0, Math.round((score / maxScore) * 100)) : 0;
  const weakTopics = Object.values(topicBreakdown).filter((t) => t.correct / t.total < 0.7);

  const result = {
    attemptId: attempt.id,
    examId: exam.id,
    examTitle: exam.title,
    studentId: attempt.studentId,
    studentName: attempt.studentName,
    score: Number(score.toFixed(2)),
    maxScore,
    percentage,
    correctCount,
    wrongCount,
    skippedCount,
    submittedAt: new Date().toISOString(),
    topicBreakdown: Object.values(topicBreakdown),
    weakTopics,
    recoveryRecommendations: weakTopics.map((w) => ({
      topic: w.topic,
      action: `Review syllabus notes and complete 3 adaptive recovery questions on ${w.topic}`,
    })),
    questionReview,
  };

  examResults.unshift(result);
  logAudit(req.user.email, 'EXAM_SUBMIT', `Submitted ${exam.title} — ${percentage}%`);
  pushActivity(`${req.user.name} submitted ${exam.title} (${percentage}%)`, 'result');
  io.emit('faculty:live-update', { type: 'ATTEMPT_SUBMITTED', studentName: req.user.name, percentage });
  emitReportUpdate();

  return res.json({ result });
});

// Student PDF / Notes Upload -> Important Reference Question Bank
app.get('/api/v1/student/notes', authMiddleware, (_req, res) => {
  res.json({ uploadedNotes, libraryNotes: NOTES_LIBRARY });
});

app.post('/api/v1/student/notes/upload', authMiddleware, (req, res) => {
  const { fileName = 'Uploaded_Notes.pdf', title, subject = 'Distributed Systems', content = '' } = req.body || {};
  const cleanTitle = (title || fileName.replace(/\.(pdf|txt|md)$/i, '')).trim() || 'Study Notes';
  const textBlob = `${cleanTitle} ${subject} ${content}`.toLowerCase();

  // Extract meaningful keywords from notes
  const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'about', 'notes', 'pdf', 'chapter', 'module']);
  const tokens = Array.from(new Set(
    textBlob.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !stopWords.has(w))
  )).slice(0, 8);

  // Match related questions from verified Question Bank
  const scoredBank = QUESTION_BANK.filter((q) => q.approvalStatus === 'APPROVED').map((q) => {
    const qText = `${q.subject} ${q.topic} ${q.stem} ${q.explanation}`.toLowerCase();
    let score = q.subject.toLowerCase().includes(subject.toLowerCase()) ? 3 : 0;
    for (const tok of tokens) {
      if (qText.includes(tok)) score += 2;
    }
    return { q, score };
  }).sort((a, b) => b.score - a.score);

  const matchedQuestions = scoredBank.slice(0, 4).map(({ q, score }) => ({
    ...q,
    importance: score >= 3 ? 'VERY_IMPORTANT' : 'HIGH',
    matchReason: `Matched from ${fileName} (${subject})`,
  }));

  // Also synthesize 2 high-yield "Very Important" reference questions grounded in the uploaded notes
  const focusTopic = tokens[0] ? tokens[0].charAt(0).toUpperCase() + tokens[0].slice(1) : subject;
  const synthesizedImportant = [
    {
      id: `REF-IMP-${Date.now()}-1`,
      subject,
      topic: focusTopic,
      difficulty: 'Medium',
      bloomLevel: 'Analyze',
      importance: 'VERY_IMPORTANT',
      sourceRef: `Uploaded Note: ${fileName}`,
      stem: `[Very Important Exam Question] Based on ${cleanTitle}, explain the core mechanism and failure edge-cases of ${focusTopic} in ${subject}.`,
      options: [
        { key: 'A', text: `Invariant preservation, boundary checks, and state consistency in ${focusTopic}` },
        { key: 'B', text: 'Bypassing validation checks for lower latency' },
        { key: 'C', text: 'Unbounded retries without backoff or isolation' },
        { key: 'D', text: 'Static configuration without runtime verification' },
      ],
      correctKey: 'A',
      explanation: `High-priority exam reference extracted from your uploaded notes (${fileName}). Examiners frequently test invariant safety and failure handling in ${focusTopic}.`,
    },
    {
      id: `REF-IMP-${Date.now()}-2`,
      subject,
      topic: cleanTitle,
      difficulty: 'Hard',
      bloomLevel: 'Evaluate',
      importance: 'VERY_IMPORTANT',
      sourceRef: `Uploaded Note: ${fileName}`,
      stem: `[Very Important Long/MCQ Reference] When applying concepts from "${cleanTitle}" in production ${subject} systems, which trade-off is most critical?`,
      options: [
        { key: 'A', text: 'Balancing consistency/accuracy guarantees against latency and resource overhead' },
        { key: 'B', text: 'Eliminating all monitoring and audit logs' },
        { key: 'C', text: 'Ignoring concurrency and isolation levels' },
        { key: 'D', text: 'Hardcoding single-node limits' },
      ],
      correctKey: 'A',
      explanation: `Frequently asked in university assessments for ${subject}. Always state the trade-off and give an example from ${cleanTitle}.`,
    },
  ];

  const referenceQuestions = [...synthesizedImportant, ...matchedQuestions];
  const noteRecord = {
    id: `UPL-${Date.now()}`,
    fileName,
    title: cleanTitle,
    subject,
    uploadedBy: req.user.name,
    uploadedAt: new Date().toISOString(),
    keywords: tokens,
    questionCount: referenceQuestions.length,
    referenceQuestions,
  };

  uploadedNotes.unshift(noteRecord);
  logAudit(req.user.email, 'NOTES_UPLOAD', `Uploaded ${fileName} (${subject}) -> ${referenceQuestions.length} important questions`);
  pushActivity(`${req.user.name} uploaded ${fileName} — ${referenceQuestions.length} important reference questions ready`, 'note');
  emitReportUpdate();

  return res.json({ note: noteRecord, referenceQuestions });
});

// Real-Time Daily, Weekly & Monthly Student Reports
app.get('/api/v1/student/reports', authMiddleware, (req, res) => {
  const period = req.query.period === 'monthly' ? 'monthly' : req.query.period === 'weekly' ? 'weekly' : 'daily';
  return res.json(buildStudentReport(period));
});

// List Students for Teacher/Admin Achievement Awarding
app.get('/api/v1/faculty/students', authMiddleware, requireRole('FACULTY', 'ADMIN'), (_req, res) => {
  const students = DEMO_USERS.filter((u) => u.role === 'STUDENT').map(({ passwordHash: _, ...u }) => u);
  res.json({ students });
});

// Award Achievement to a Particular Student (Teacher or Admin -> Real-Time)
app.post('/api/v1/achievements/award', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const { studentEmail = 'student@snpsu.edu.in', title, desc, milestoneType = 'CUSTOM' } = req.body || {};
  if (!title?.trim()) return res.status(400).json({ error: 'Achievement title is required' });
  const target = DEMO_USERS.find((u) => u.email.toLowerCase() === String(studentEmail).toLowerCase());
  const badge = {
    id: `ACH-${Date.now()}`,
    title: title.trim(),
    desc: desc?.trim() || `Awarded by ${req.user.name} (${req.user.role})`,
    studentEmail: target?.email || studentEmail,
    studentName: target?.name || studentEmail,
    awardedBy: req.user.name,
    milestoneType,
    unlocked: true,
    progress: 100,
    icon: milestoneType === '100_DAYS' ? 'trophy' : milestoneType === '1_MONTH' ? 'target' : 'flame',
    awardedAt: new Date().toISOString(),
  };
  achievements.unshift(badge);
  notifications.unshift({
    id: `NOTIF-${Date.now()}`,
    title: `🏆 New Achievement: ${badge.title}`,
    body: `${req.user.name} awarded you "${badge.title}"!`,
    time: 'Just now',
    read: false,
    type: 'ai',
  });
  logAudit(req.user.email, 'ACHIEVEMENT_AWARD', `Awarded "${badge.title}" to ${badge.studentName}`);
  pushActivity(`🏆 ${req.user.name} awarded "${badge.title}" to ${badge.studentName}`, 'result');
  io.emit('student:achievement-awarded', badge);
  return res.json({ achievement: badge });
});

// Public Platform Stats for Overview Page
app.get('/api/v1/public/stats', (_req, res) => {
  res.json({
    usersCount: DEMO_USERS.length,
    subjectsCount: SUBJECTS.length,
    questionsCount: QUESTION_BANK.length,
    approvedQuestionsCount: QUESTION_BANK.filter((q) => q.approvalStatus === 'APPROVED').length,
    examsCount: EXAMS.length,
    subjects: SUBJECTS.map((s) => ({ code: s.code, name: s.name, semester: s.semester })),
  });
});

// Shared Subjects Endpoint
app.get('/api/v1/subjects', authMiddleware, (_req, res) => {
  res.json({ subjects: SUBJECTS });
});

// Student Approved Practice Question Bank (Filterable by Semester, Subject, Topic, Important Only)
app.get('/api/v1/student/practice-bank', authMiddleware, (req, res) => {
  const { semester, subject, topic, importantOnly } = req.query;
  const approved = QUESTION_BANK.filter((q) => q.approvalStatus === 'APPROVED');
  const filtered = approved.filter((q) => {
    if (semester && semester !== 'ALL' && Number(q.semester) !== Number(semester)) return false;
    if (subject && subject !== 'ALL' && q.subject.toLowerCase() !== String(subject).toLowerCase()) return false;
    if (topic && topic !== 'ALL' && q.topic.toLowerCase() !== String(topic).toLowerCase()) return false;
    if (importantOnly === 'true' && !q.isImportant) return false;
    return true;
  });

  const semesters = Array.from(new Set(SUBJECTS.map((s) => Number(s.semester)))).sort((a, b) => a - b);
  const topics = Array.from(new Set(approved.map((q) => q.topic))).filter(Boolean);

  res.json({
    questions: filtered,
    totalApproved: approved.length,
    semesters,
    subjects: SUBJECTS,
    topics,
    teacherNotes,
  });
});

// Student Practice Quiz Server-Side Submission (Updates Real-Time Reports)
app.post('/api/v1/student/practice/submit', authMiddleware, (req, res) => {
  const { subject = 'Practice Quiz', semester = 6, questionIds = [], answers = {} } = req.body || {};
  const qs = QUESTION_BANK.filter((q) => questionIds.includes(q.id) && q.approvalStatus === 'APPROVED');
  if (qs.length === 0) return res.status(400).json({ error: 'No valid approved questions submitted' });

  let score = 0;
  let totalMarks = 0;
  let correctCount = 0;
  const topicBreakdown = {};

  const questionReview = qs.map((q) => {
    const marks = q.marks || 2;
    totalMarks += marks;
    const selectedKey = answers[q.id] || null;
    const isCorrect = selectedKey === q.correctKey;
    if (isCorrect) {
      score += marks;
      correctCount++;
    }
    if (!topicBreakdown[q.topic]) topicBreakdown[q.topic] = { topic: q.topic, correct: 0, total: 0 };
    topicBreakdown[q.topic].total += 1;
    if (isCorrect) topicBreakdown[q.topic].correct += 1;

    return {
      id: q.id,
      stem: q.stem,
      topic: q.topic,
      subject: q.subject,
      isImportant: q.isImportant,
      options: q.options,
      selectedKey,
      correctKey: q.correctKey,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const percentage = Math.round((score / (totalMarks || 1)) * 100);
  const result = {
    id: `PRAC-${Date.now()}`,
    examId: `PRACTICE-${subject}`,
    examTitle: `Practice Quiz · Sem ${semester} · ${subject}`,
    score,
    totalMarks,
    percentage,
    correctCount,
    totalQuestions: qs.length,
    submittedAt: new Date().toISOString(),
    topicBreakdown: Object.values(topicBreakdown).map((t) => ({
      ...t,
      accuracy: Math.round((t.correct / t.total) * 100),
    })),
    questionReview,
  };

  examResults.unshift(result);
  logAudit(req.user.email, 'PRACTICE_SUBMIT', `Completed ${result.examTitle} — ${percentage}%`);
  pushActivity(`${req.user.name} completed Practice Quiz (${subject}) — ${percentage}%`, 'exam');
  emitReportUpdate();

  return res.json({ result });
});

// Faculty Endpoints
app.get('/api/v1/faculty/overview', authMiddleware, requireRole('FACULTY', 'ADMIN'), (_req, res) => {
  res.json({
    subjects: SUBJECTS,
    teacherNotes,
    questions: QUESTION_BANK,
    exams: EXAMS,
    results: examResults,
    telemetryFeed,
    activeAttemptsCount: Array.from(liveAttempts.values()).filter((a) => a.status === 'IN_PROGRESS').length,
  });
});

app.post('/api/v1/faculty/subjects', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const { code, name, department = 'CSE', semester = 6 } = req.body || {};
  if (!code?.trim() || !name?.trim()) {
    return res.status(400).json({ error: 'Subject code and name are required' });
  }
  const subject = {
    id: `SUB-${Date.now()}`,
    code: code.trim().toUpperCase(),
    name: name.trim(),
    department: department.trim(),
    semester: Number(semester) || 6,
  };
  SUBJECTS.unshift(subject);
  logAudit(req.user.email, 'SUBJECT_CREATE', `Added subject ${subject.code} — ${subject.name}`);
  pushActivity(`New subject added: ${subject.code} ${subject.name}`, 'system');
  io.emit('faculty:live-update', { type: 'SUBJECT_ADDED', subject });
  return res.json({ subject, subjects: SUBJECTS });
});

app.put('/api/v1/faculty/questions/:id', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const q = QUESTION_BANK.find((item) => item.id === req.params.id);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const { stem, subject, topic, difficulty, options, correctKey, explanation, isImportant, approvalStatus } = req.body || {};
  if (stem !== undefined) q.stem = stem;
  if (subject !== undefined) q.subject = subject;
  if (topic !== undefined) q.topic = topic;
  if (difficulty !== undefined) q.difficulty = difficulty;
  if (Array.isArray(options) && options.length >= 2) q.options = options;
  if (correctKey !== undefined) q.correctKey = correctKey;
  if (explanation !== undefined) q.explanation = explanation;
  if (isImportant !== undefined) q.isImportant = Boolean(isImportant);
  if (approvalStatus !== undefined) q.approvalStatus = approvalStatus;

  logAudit(req.user.email, 'QUESTION_EDIT', `Edited ${q.id} (${q.subject})`);
  io.emit('faculty:live-update', { type: 'QUESTION_EDITED', questionId: q.id, subject: q.subject });
  return res.json({ question: q });
});

app.put('/api/v1/faculty/subjects/:id', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const s = SUBJECTS.find((item) => item.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Subject not found' });
  const { code, name, department, semester } = req.body || {};
  if (code !== undefined) s.code = String(code).trim().toUpperCase();
  if (name !== undefined) s.name = String(name).trim();
  if (department !== undefined) s.department = String(department).trim();
  if (semester !== undefined) s.semester = Number(semester) || s.semester;
  logAudit(req.user.email, 'SUBJECT_EDIT', `Updated subject ${s.code} — ${s.name}`);
  return res.json({ subject: s, subjects: SUBJECTS });
});

app.delete('/api/v1/faculty/subjects/:id', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const idx = SUBJECTS.findIndex((item) => item.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Subject not found' });
  const [removed] = SUBJECTS.splice(idx, 1);
  logAudit(req.user.email, 'SUBJECT_DELETE', `Deleted subject ${removed.code} — ${removed.name}`);
  return res.json({ deleted: true, subjects: SUBJECTS });
});

app.delete('/api/v1/faculty/questions/:id', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const idx = QUESTION_BANK.findIndex((item) => item.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Question not found' });
  const [removed] = QUESTION_BANK.splice(idx, 1);
  logAudit(req.user.email, 'QUESTION_DELETE', `Deleted question ${removed.id}`);
  return res.json({ deleted: true });
});

app.delete('/api/v1/faculty/exams/:id', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const idx = EXAMS.findIndex((item) => item.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Exam not found' });
  const [removed] = EXAMS.splice(idx, 1);
  logAudit(req.user.email, 'EXAM_DELETE', `Deleted exam ${removed.title}`);
  return res.json({ deleted: true });
});

app.post('/api/v1/faculty/ai-generate', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const {
    fileName = '',
    semester = 6,
    subject = 'Distributed Systems',
    topic = 'Consensus',
    content = '',
    difficulty = 'Medium',
    count = 20,
    focusMode = 'MIXED',
  } = req.body || {};

  const numQuestions = Math.min(25, Math.max(1, Number(count) || 20));
  const semNum = Number(semester) || 6;
  const noteName = fileName?.trim() || `${subject.replace(/\s+/g, '_')}_Sem${semNum}_Notes.pdf`;

  // Extract keywords from teacher's uploaded PDF / notes text
  const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'about', 'notes', 'pdf', 'chapter', 'unit', 'page', 'semester']);
  const rawTokens = `${topic} ${content} ${noteName}`.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));
  const keywords = Array.from(new Set(rawTokens));
  if (keywords.length === 0) keywords.push(topic.toLowerCase(), subject.toLowerCase());

  const bloomLevels = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate'];
  const templates = [
    (kw, isImp) => ({
      stem: `${isImp ? '[★ Fixed Important] ' : ''}[${noteName}] In ${subject} (Sem ${semNum} · ${topic}), which core principle governs "${kw}"?`,
      correct: `Deterministic validation, fault-tolerant state preservation, and invariant checks for ${kw}`,
      d1: `Unbounded asynchronous mutation without verifying ${kw}`,
      d2: `Skipping protocol ordering and disabling ${kw} checkpoints`,
      d3: `Hardcoding static single-node assumptions for ${kw}`,
    }),
    (kw, isImp) => ({
      stem: `${isImp ? '[★ Fixed Important] ' : ''}[Topic-Wise: ${topic}] Based on ${noteName}, what happens when "${kw}" fails under concurrent load in ${subject}?`,
      correct: `The system isolates or rolls back conflicting state transitions to protect ${topic} guarantees`,
      d1: `All nodes silently overwrite uncommitted state without conflict detection`,
      d2: `Throughput doubles by eliminating synchronization primitives`,
      d3: `Logs are truncated immediately before durability confirmation`,
    }),
    (kw, isImp) => ({
      stem: `${isImp ? '[★ Fixed Important] ' : ''}[${subject} · Sem ${semNum}] Which design trade-off is explicitly emphasized in ${noteName} for "${kw}"?`,
      correct: `Balancing strict consistency/accuracy guarantees against latency and recovery overhead`,
      d1: `Trading correctness for zero memory footprint in all scenarios`,
      d2: `Removing all retry budgets and timeout thresholds`,
      d3: `Replacing modular boundaries with global shared mutable locks`,
    }),
    (kw, isImp) => ({
      stem: `${isImp ? '[★ Fixed Important] ' : ''}[Exam Reference] While implementing ${topic} (${kw}) as covered in ${noteName}, which verification step is mandatory?`,
      correct: `Validating preconditions, boundary invariants, and deterministic recovery paths`,
      d1: `Ignoring edge-case inputs and assuming zero network delay`,
      d2: `Disabling checksums and schema validation in production`,
      d3: `Bypassing authentication and role checks for performance`,
    }),
  ];

  const generated = Array.from({ length: numQuestions }, (_, idx) => {
    const id = `Q-AI-${Date.now()}-${idx + 1}`;
    const kw = keywords[idx % keywords.length];
    const kwLabel = kw.charAt(0).toUpperCase() + kw.slice(1);
    const isImportant = focusMode === 'IMPORTANT_ONLY' ? true : (focusMode === 'TOPIC_WISE' ? idx % 3 === 0 : idx % 2 === 0);
    const tpl = templates[idx % templates.length](kwLabel, isImportant);
    const q = {
      id,
      semester: semNum,
      subject,
      topic: `${topic} · ${kwLabel}`,
      difficulty: idx % 3 === 0 ? 'Hard' : idx % 2 === 0 ? difficulty : 'Easy',
      bloomLevel: bloomLevels[idx % bloomLevels.length],
      marks: 2,
      negativeMarks: 0.5,
      isImportant,
      questionType: isImportant ? 'FIXED_IMP' : 'TOPIC_WISE',
      approvalStatus: 'PENDING',
      sourceRef: `${noteName} (Sem ${semNum} · Chunk #${idx + 1})`,
      qualityScore: Number((0.88 + ((idx % 10) * 0.01)).toFixed(2)),
      stem: tpl.stem,
      options: [
        { key: 'A', text: tpl.correct },
        { key: 'B', text: tpl.d1 },
        { key: 'C', text: tpl.d2 },
        { key: 'D', text: tpl.d3 },
      ],
      correctKey: 'A',
      explanation: `Grounded in teacher-uploaded ${noteName} (Sem ${semNum}, ${subject} · ${topic}). Pending faculty approval before student release.`,
    };
    QUESTION_BANK.unshift(q);
    return q;
  });

  const noteEntry = {
    id: `TNOTE-${Date.now()}`,
    fileName: noteName,
    semester: semNum,
    subject,
    topic,
    uploadedBy: req.user.name,
    uploadedAt: new Date().toISOString(),
    generatedCount: generated.length,
    keywords: keywords.slice(0, 8),
  };
  teacherNotes.unshift(noteEntry);

  logAudit(req.user.email, 'AI_GENERATE', `Uploaded ${noteName} (Sem ${semNum}) -> ${generated.length} pending questions`);
  pushActivity(`${req.user.name} uploaded ${noteName} (Sem ${semNum}) · ${generated.length} Qs queued for approval`, 'note');
  io.emit('faculty:live-update', { type: 'NOTES_AI_GENERATED', note: noteEntry, count: generated.length });
  res.json({ generated, note: noteEntry });
});

app.patch('/api/v1/faculty/questions/bulk-approval', authMiddleware, requireRole('ADMIN'), (req, res) => {
  const { ids = [], status = 'APPROVED' } = req.body || {};
  const targetStatus = status === 'REJECTED' ? 'REJECTED' : 'APPROVED';
  const updated = [];
  for (const q of QUESTION_BANK) {
    if (ids.includes(q.id)) {
      q.approvalStatus = targetStatus;
      updated.push(q);
    }
  }
  logAudit(req.user.email, 'QUESTION_BULK_REVIEW', `${updated.length} questions marked ${targetStatus}`);
  pushActivity(`${updated.length} subject questions ${targetStatus.toLowerCase()} for student practice`, 'system');
  return res.json({ updatedCount: updated.length, questions: updated });
});

app.patch('/api/v1/faculty/questions/:id/approval', authMiddleware, requireRole('ADMIN'), (req, res) => {
  const q = QUESTION_BANK.find((item) => item.id === req.params.id);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  q.approvalStatus = req.body?.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';
  logAudit(req.user.email, 'QUESTION_REVIEW', `${q.id} marked ${q.approvalStatus}`);
  return res.json({ question: q });
});

app.post('/api/v1/faculty/exams', authMiddleware, requireRole('FACULTY', 'ADMIN'), (req, res) => {
  const { title, mode = 'SCHEDULED', durationMinutes = 30, questionIds = [] } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Exam title is required' });
  const approvedIds = questionIds.length > 0
    ? questionIds
    : QUESTION_BANK.filter((q) => q.approvalStatus === 'APPROVED').slice(0, 5).map((q) => q.id);
  const newExam = {
    id: `EXAM-${Date.now()}`,
    title,
    mode,
    durationMinutes: Number(durationMinutes) || 30,
    totalMarks: approvedIds.length * 2,
    negativeMarking: mode === 'PRACTICE' ? 0 : 0.25,
    status: 'LIVE',
    scheduledAt: new Date().toISOString(),
    questionIds: approvedIds,
    description: 'Created in Faculty AI Studio',
    conductedBy: req.user.name,
    department: 'CSE VI Semester',
  };
  EXAMS.unshift(newExam);
  logAudit(req.user.email, 'EXAM_CREATE', `Published ${newExam.title}`);
  pushActivity(`New exam published: ${newExam.title}`, 'exam');
  return res.json({ exam: newExam });
});

// Admin Endpoints
app.get('/api/v1/admin/overview', authMiddleware, requireRole('ADMIN'), (_req, res) => {
  res.json({
    users: DEMO_USERS.map(({ passwordHash: _, ...u }) => u),
    subjects: SUBJECTS,
    questions: QUESTION_BANK,
    exams: EXAMS,
    examsCount: EXAMS.length,
    questionsCount: QUESTION_BANK.length,
    uploadedNotesCount: uploadedNotes.length,
    resultsCount: examResults.length,
    realtimeClients: io.engine.clientsCount,
    auditLogs,
    telemetryFeed,
    aiServiceUrl: AI_SERVICE_URL,
    dailyReport: buildStudentReport('daily'),
    monthlyReport: buildStudentReport('monthly'),
  });
});

app.post('/api/v1/admin/users', authMiddleware, requireRole('ADMIN'), (req, res) => {
  const { name, email, password = 'User@2026', role = 'STUDENT', department = 'CSE' } = req.body || {};
  if (!name?.trim() || !email?.trim()) return res.status(400).json({ error: 'Name and email are required' });
  if (DEMO_USERS.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ error: 'User with this email already exists' });
  }
  const newUser = {
    id: `USR-${Date.now()}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: ['STUDENT', 'FACULTY', 'ADMIN'].includes(role) ? role : 'STUDENT',
    department,
    isActive: true,
    studyStreak: 0,
    dailyGoalMinutes: 60,
  };
  DEMO_USERS.unshift(newUser);
  const { passwordHash: _, ...safeUser } = newUser;
  logAudit(req.user.email, 'USER_CREATE', `Created ${safeUser.role} account ${safeUser.email}`);
  return res.json({ user: safeUser });
});

app.patch('/api/v1/admin/users/:id', authMiddleware, requireRole('ADMIN'), (req, res) => {
  const target = DEMO_USERS.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  const { name, email, role, department, isActive } = req.body || {};
  if (name !== undefined) target.name = String(name).trim();
  if (email !== undefined) target.email = String(email).trim().toLowerCase();
  if (department !== undefined) target.department = String(department).trim();
  if (role && ['STUDENT', 'FACULTY', 'ADMIN'].includes(role)) target.role = role;
  if (isActive !== undefined) target.isActive = Boolean(isActive);
  const { passwordHash: _, ...safeUser } = target;
  logAudit(req.user.email, 'USER_UPDATE', `Updated ${safeUser.email} (role=${safeUser.role}, active=${safeUser.isActive !== false})`);
  return res.json({ user: safeUser });
});

app.delete('/api/v1/admin/users/:id', authMiddleware, requireRole('ADMIN'), (req, res) => {
  const idx = DEMO_USERS.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  const [removed] = DEMO_USERS.splice(idx, 1);
  logAudit(req.user.email, 'USER_DELETE', `Deleted user ${removed.email}`);
  return res.json({ deleted: true });
});

app.post('/api/v1/admin/demo-reset', authMiddleware, requireRole('ADMIN'), (req, res) => {
  liveAttempts.clear();
  examResults.length = 0;
  telemetryFeed.length = 0;
  notifications.forEach((n) => { n.read = false; });
  logAudit(req.user.email, 'DEMO_RESET', 'Reset demo attempts, results, and notifications');
  return res.json({ reset: true, timestamp: new Date().toISOString() });
});

// Socket.IO Real-time Sync
io.on('connection', (socket) => {
  io.emit('platform:clients', { count: io.engine.clientsCount });

  socket.on('exam:join', ({ attemptId }) => {
    socket.join(attemptId);
    const attempt = liveAttempts.get(attemptId);
    if (attempt) {
      const remainingSec = Math.max(0, Math.floor((attempt.expiresAt - Date.now()) / 1000));
      socket.emit('exam:timer-sync', { remainingSec, expiresAt: attempt.expiresAt });
    }
  });

  socket.on('disconnect', () => {
    io.emit('platform:clients', { count: io.engine.clientsCount });
  });
});

// Serve built React frontend from the same single server (http://localhost:4000)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io')) return next();
    return res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`EXAMNEXUS AI Unified Server (Frontend + Backend + Socket.IO) running on http://localhost:${PORT}`);
});
