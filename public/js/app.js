/**
 * SNPSU NEXUS — Assessment Intelligence & Client App Orchestrator
 * Matches the layout and workflow of Sapthagiri NPS University (snpsunexus.vercel.app)
 */

const STATE = {
  user: JSON.parse(localStorage.getItem('nexus_auth_user') || 'null'),
  role: localStorage.getItem('nexus_auth_role') || 'student',
  currentExam: null,
  activeQIndex: 0,
  timerInterval: null,
  secondsRemaining: 0,
  answers: {},
  flags: {},
  telemetryWarnings: 0
};

const API = {
  async get(endpoint) {
    const res = await fetch(`/api?path=${endpoint}`);
    return await res.json();
  },
  async post(endpoint, data) {
    const res = await fetch(`/api?path=${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  }
};

function init() {
  if (!STATE.user) {
    STATE.user = {
      id: "STU-881",
      name: "Alex Chen",
      email: "student@examnexus.ai",
      rollNo: "2026-CS-0881",
      program: "B.Tech Computer Science & Data Engineering"
    };
    STATE.role = 'student';
  }

  renderHeaderUser();
  loadStudentDashboard();
}

function renderHeaderUser() {
  const lbl = document.getElementById('header-user-label');
  if (lbl) {
    lbl.innerText = `${STATE.user.name} (${STATE.role.toUpperCase()})`;
  }

  // Update tabs active state
  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));
  if (STATE.role === 'student') document.getElementById('nav-student').classList.add('active');
  if (STATE.role === 'faculty') document.getElementById('nav-faculty').classList.add('active');
  if (STATE.role === 'admin') document.getElementById('nav-admin').classList.add('active');
}

// Navigation between Portals
function switchView(viewId) {
  document.getElementById('student-dashboard-view').style.display = 'none';
  document.getElementById('exam-arena-view').style.display = 'none';
  document.getElementById('results-memorandum-view').style.display = 'none';
  document.getElementById('faculty-studio-view').style.display = 'none';
  document.getElementById('admin-governance-view').style.display = 'none';

  const target = document.getElementById(viewId);
  if (target) target.style.display = 'block';

  document.querySelectorAll('.nav-pill').forEach(p => p.classList.remove('active'));
  if (viewId === 'student-dashboard-view') {
    document.getElementById('nav-student').classList.add('active');
    loadStudentDashboard();
  }
  if (viewId === 'faculty-studio-view') {
    document.getElementById('nav-faculty').classList.add('active');
    loadFacultyView();
  }
  if (viewId === 'admin-governance-view') {
    document.getElementById('nav-admin').classList.add('active');
    loadAdminView();
  }
}

// Persona Switcher
function openAuthModal() {
  document.getElementById('auth-modal').classList.add('active');
  fillAuthPresets(STATE.role);
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.remove('active');
}

function fillAuthPresets(role) {
  document.getElementById('auth-role-select').value = role;
  if (role === 'student') {
    document.getElementById('auth-email-input').value = 'student@examnexus.ai';
    document.getElementById('auth-pass-input').value = 'Student@2026';
  } else if (role === 'faculty') {
    document.getElementById('auth-email-input').value = 'faculty@examnexus.ai';
    document.getElementById('auth-pass-input').value = 'Faculty@2026';
  } else {
    document.getElementById('auth-email-input').value = 'admin@examnexus.ai';
    document.getElementById('auth-pass-input').value = 'Admin@2026';
  }
}

async function handleAuthSubmit() {
  const email = document.getElementById('auth-email-input').value;
  const password = document.getElementById('auth-pass-input').value;

  try {
    const res = await API.post('login', { email, password });
    if (res.error) throw new Error(res.error);

    STATE.role = res.role;
    STATE.user = res.user;
    localStorage.setItem('nexus_auth_role', res.role);
    localStorage.setItem('nexus_auth_user', JSON.stringify(res.user));

    closeAuthModal();
    renderHeaderUser();

    if (STATE.role === 'faculty') switchView('faculty-studio-view');
    else if (STATE.role === 'admin') switchView('admin-governance-view');
    else switchView('student-dashboard-view');
  } catch (err) {
    alert(err.message);
  }
}

// --- STUDENT PORTAL DATA ---
async function loadStudentDashboard() {
  const data = await API.get('student-dashboard');

  // Examination Roster
  const tbody = document.getElementById('student-exam-tbody');
  tbody.innerHTML = data.exams.map(ex => `
    <tr>
      <td><span style="font-family:var(--font-mono); font-weight:700; color:var(--accent-cyan);">${ex.code}</span></td>
      <td>
        <div style="font-weight:700; color:var(--text-main); font-size:0.95rem;">${ex.title}</div>
        <div style="font-size:0.75rem; color:var(--text-muted);">${ex.subject}</div>
      </td>
      <td style="color:var(--text-muted);">${ex.facultySupervisor}</td>
      <td>${ex.durationMinutes} Minutes</td>
      <td><b style="color:var(--accent-cyan);">${ex.totalMarks.toFixed(2)}</b></td>
      <td style="color:var(--accent-rose); font-weight:700;">-${(ex.negativeMarkRatio * 100)}%</td>
      <td>
        <button class="btn-nexus btn-primary-nexus" onclick="launchExamSession('${ex.id}')">
          Enter Examination &rarr;
        </button>
      </td>
    </tr>
  `).join('');

  // Mastery Grid
  const grid = document.getElementById('student-mastery-grid');
  grid.innerHTML = data.mastery.map(m => {
    let borderClr = 'var(--primary-blue)';
    if (m.status === 'Mastered') borderClr = 'var(--accent-emerald)';
    if (m.status.includes('Critical')) borderClr = 'var(--accent-rose)';
    if (m.status.includes('Needs')) borderClr = 'var(--accent-amber)';

    return `
      <div style="background:var(--bg-deep); border:1px solid var(--border-slate); border-left:4px solid ${borderClr}; padding:1.25rem; border-radius:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.75rem; font-weight:700; color:${borderClr};">${m.status.toUpperCase()}</span>
          <span style="font-size:1.1rem; font-weight:800; color:${borderClr};">${m.scorePercentage}%</span>
        </div>
        <h4 style="margin: 0.6rem 0 0.3rem; font-size:0.95rem;">${m.unitName}</h4>
        <div style="font-size:0.75rem; color:var(--text-muted);">
          Accuracy: ${m.correct} correct out of ${m.attempts} concept evaluations
        </div>
      </div>
    `;
  }).join('');
}

function launchFirstExam() {
  launchExamSession('EXAM-CS701-FIN26');
}

async function generateDiagnosticRecovery() {
  const res = await API.post('generate-recovery', {});
  alert(`Personalized Remedial Recovery Plan Synthesized:\n\n1. ${res.remedialPlan[0].action} (${res.remedialPlan[0].duration})\n2. ${res.remedialPlan[1].action} (${res.remedialPlan[1].duration})`);
}

// --- REAL-TIME EXAM ARENA ---
async function launchExamSession(examId) {
  if (!confirm("OFFICIAL UNIVERSITY EXAMINATION:\n\nYou are entering a secure, proctored university assessment session. Tab and window activity are tracked.\n\nClick OK to launch your assessment.")) {
    return;
  }

  const examData = await API.post('exam-start', {
    examId,
    studentId: STATE.user.id
  });

  STATE.currentExam = examData;
  STATE.activeQIndex = 0;
  STATE.answers = examData.savedAnswers || {};
  STATE.flags = examData.savedFlags || {};
  STATE.telemetryWarnings = examData.tabSwitchWarnings || 0;
  STATE.secondsRemaining = examData.durationMinutes * 60;

  switchView('exam-arena-view');

  document.getElementById('arena-subject-title').innerText = examData.subject;
  document.getElementById('arena-exam-code').innerText = examData.examCode;

  renderArenaQuestion(0);
  renderArenaPalette();
  startExamTimer();
  setupProctoringTelemetry();
}

function startExamTimer() {
  if (STATE.timerInterval) clearInterval(STATE.timerInterval);
  const timerEl = document.getElementById('arena-timer');

  const update = () => {
    const mins = Math.floor(STATE.secondsRemaining / 60);
    const secs = STATE.secondsRemaining % 60;
    timerEl.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    if (STATE.secondsRemaining <= 0) {
      clearInterval(STATE.timerInterval);
      alert("OFFICIAL TIME EXPIRED: Auto-submitting candidate answers.");
      finalizeSubmit();
    }
    STATE.secondsRemaining--;
  };

  update();
  STATE.timerInterval = setInterval(update, 1000);
}

function renderArenaQuestion(index) {
  STATE.activeQIndex = index;
  const q = STATE.currentExam.questions[index];
  const total = STATE.currentExam.questions.length;

  document.getElementById('arena-q-unit').innerText = `Item ${index + 1} of ${total} • ${q.unit}`;
  document.getElementById('arena-q-marks').innerText = `+${q.marks.toFixed(2)} Marks`;
  document.getElementById('arena-q-negmarks').innerText = `-${q.negativeMarks.toFixed(2)} Penalty`;
  document.getElementById('arena-q-bloom').innerText = `Bloom: ${q.bloomLevel}`;
  document.getElementById('arena-stem-text').innerText = q.questionText;

  const currentPick = STATE.answers[q.id];
  const container = document.getElementById('arena-options-list');

  container.innerHTML = q.options.map(opt => `
    <div class="option-select-card ${currentPick === opt.key ? 'selected' : ''}" onclick="pickAnswer('${q.id}', '${opt.key}')">
      <div class="opt-indicator-bubble">${opt.key}</div>
      <div style="font-size:0.95rem; line-height:1.5;">${opt.text}</div>
    </div>
  `).join('');

  renderArenaPalette();
}

async function pickAnswer(questionId, optionKey) {
  STATE.answers[questionId] = optionKey;
  renderArenaQuestion(STATE.activeQIndex);

  // Background autosave
  await API.post('exam-autosave', {
    studentId: STATE.user.id,
    questionId,
    selectedOption: optionKey
  });
}

function clearOptionResponse() {
  const q = STATE.currentExam.questions[STATE.activeQIndex];
  delete STATE.answers[q.id];
  renderArenaQuestion(STATE.activeQIndex);
}

async function toggleFlagForReview() {
  const q = STATE.currentExam.questions[STATE.activeQIndex];
  STATE.flags[q.id] = !STATE.flags[q.id];
  renderArenaPalette();

  await API.post('exam-autosave', {
    studentId: STATE.user.id,
    questionId: q.id,
    isFlagged: STATE.flags[q.id]
  });
}

function renderArenaPalette() {
  const palette = document.getElementById('arena-palette-grid');
  if (!STATE.currentExam) return;

  palette.innerHTML = STATE.currentExam.questions.map((q, idx) => {
    let cls = 'pal-box';
    if (idx === STATE.activeQIndex) cls += ' active';
    if (STATE.flags[q.id]) cls += ' flagged';
    else if (STATE.answers[q.id]) cls += ' answered';

    return `<div class="${cls}" onclick="renderArenaQuestion(${idx})">${idx + 1}</div>`;
  }).join('');
}

function navigateNext() {
  if (STATE.activeQIndex < STATE.currentExam.questions.length - 1) {
    renderArenaQuestion(STATE.activeQIndex + 1);
  }
}

function navigatePrev() {
  if (STATE.activeQIndex > 0) {
    renderArenaQuestion(STATE.activeQIndex - 1);
  }
}

function setupProctoringTelemetry() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && document.getElementById('exam-arena-view').style.display !== 'none') {
      STATE.telemetryWarnings++;
      const st = document.getElementById('arena-proctor-status');
      st.innerText = `${STATE.telemetryWarnings} Warnings Recorded`;
      st.style.color = 'var(--accent-rose)';

      API.post('proctor-telemetry', {
        studentId: STATE.user.id,
        eventType: 'tab_switch',
        detail: 'Candidate navigated away from proctored examination tab.'
      });
    }
  });
}

function confirmFinalSubmit() {
  const total = STATE.currentExam.questions.length;
  const answered = Object.keys(STATE.answers).length;
  const flagged = Object.values(STATE.flags).filter(Boolean).length;

  if (confirm(`CONFIRM FINAL EXAMINATION SUBMISSION:\n\nTotal Questions: ${total}\nAnswered Items: ${answered}\nUnanswered Items: ${total - answered}\nMarked for Review: ${flagged}\n\nDo you want to finalize and lock your submission? Once submitted, no further changes are permitted.`)) {
    finalizeSubmit();
  }
}

async function finalizeSubmit() {
  if (STATE.timerInterval) clearInterval(STATE.timerInterval);

  const report = await API.post('exam-submit', {
    studentId: STATE.user.id,
    answers: STATE.answers
  });

  switchView('results-memorandum-view');

  document.getElementById('res-score').innerText = `${report.marksObtained} / ${report.totalMarks}`;
  document.getElementById('res-pct').innerText = `${report.percentage}%`;
  document.getElementById('res-grade').innerText = report.grade;

  const st = document.getElementById('res-status');
  st.innerText = report.isPassed ? "PASSED (CLEARED)" : "FAIL (RE-APPEAR)";
  st.style.color = report.isPassed ? "var(--accent-emerald)" : "var(--accent-rose)";

  // Unit breakdown table
  const tbody = document.getElementById('res-unit-tbody');
  tbody.innerHTML = report.unitBreakdown.map(u => `
    <tr>
      <td><b>${u.unit}</b></td>
      <td>${u.totalQuestions}</td>
      <td><span style="color:var(--accent-emerald); font-weight:700;">${u.correct}</span></td>
      <td>${u.marksEarned.toFixed(2)} / ${u.totalMarks.toFixed(2)}</td>
      <td>
        <span class="nexus-badge" style="background:rgba(56,189,248,0.1); border-color:var(--accent-cyan); color:var(--accent-cyan);">
          ${u.correct === u.totalQuestions ? 'Mastered' : 'Developing'}
        </span>
      </td>
    </tr>
  `).join('');

  // Item reviews
  const reviewsDiv = document.getElementById('res-items-container');
  reviewsDiv.innerHTML = report.questionsReviewed.map((q, idx) => `
    <div style="border:1px solid var(--border-slate); border-left:4px solid ${q.isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)'}; padding:1.25rem; margin-bottom:1rem; border-radius:8px; background:rgba(15,23,42,0.5);">
      <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem; font-size:0.8rem;">
        <span style="font-weight:700; color:var(--accent-cyan);">Item #${idx + 1} • ${q.unit}</span>
        <span style="font-weight:800; color:${q.isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">${q.isCorrect ? 'CORRECT (+Full Marks)' : 'INCORRECT (-Negative Penalty)'}</span>
      </div>
      <div style="font-size:1rem; font-weight:700; margin-bottom:0.75rem; color:var(--text-main);">${q.questionText}</div>
      <div style="display:flex; gap:2.5rem; font-size:0.88rem; margin-bottom:0.75rem;">
        <div>Candidate Choice: <b>(${q.userChoice})</b></div>
        <div>Correct Answer Key: <b style="color:var(--accent-emerald);">(${q.correctChoice})</b></div>
      </div>
      <div style="font-size:0.8rem; background:rgba(0,0,0,0.3); padding:0.75rem; border-radius:6px; color:var(--text-muted);">
        📖 <b>Pedagogical Rationale:</b> ${q.explanation}<br>
        <span style="color:var(--text-dim); font-size:0.75rem;">Source Citation: ${q.syllabusRef}</span>
      </div>
    </div>
  `).join('');
}

// --- FACULTY STUDIO DATA & QUESTION AUTHORING ---
async function loadFacultyView() {
  const data = await API.get('faculty-data');
  document.getElementById('fac-q-total').innerText = data.questionBank.length;

  const tbody = document.getElementById('fac-questions-tbody');
  tbody.innerHTML = data.questionBank.map(q => `
    <tr>
      <td><span style="font-family:var(--font-mono); font-weight:700; color:var(--accent-cyan);">${q.id}</span></td>
      <td style="font-size:0.8rem; color:var(--text-muted);">${q.unit}</td>
      <td style="max-width:320px; font-weight:600;">${q.questionText}</td>
      <td><span class="nexus-badge">${q.difficulty}</span></td>
      <td style="color:var(--accent-cyan); font-weight:700;">${q.bloomLevel}</td>
      <td>+${q.marks.toFixed(1)}</td>
      <td style="color:var(--accent-rose); font-weight:700;">-${q.negativeMarks.toFixed(2)}</td>
      <td><span style="color:var(--accent-emerald); font-weight:700; font-size:0.75rem;">${q.status}</span></td>
    </tr>
  `).join('');
}

function openAuthorModal() {
  document.getElementById('author-modal').classList.add('active');
}

function closeAuthorModal() {
  document.getElementById('author-modal').classList.remove('active');
}

async function handleAuthorQuestionSubmit(e) {
  e.preventDefault();
  const unitId = document.getElementById('author-unit').value;
  const questionText = document.getElementById('author-text').value;
  const difficulty = document.getElementById('author-diff').value;
  const bloomLevel = document.getElementById('author-bloom').value;
  const marks = document.getElementById('author-marks').value;
  const optionA = document.getElementById('author-optA').value;
  const optionB = document.getElementById('author-optB').value;
  const optionC = document.getElementById('author-optC').value;
  const optionD = document.getElementById('author-optD').value;
  const correctKey = document.getElementById('author-correctKey').value;
  const explanation = document.getElementById('author-exp').value;

  const res = await API.post('faculty-add-question', {
    unitId,
    questionText,
    difficulty,
    bloomLevel,
    marks,
    negativeMarks: parseFloat(marks) * 0.25,
    optionA,
    optionB,
    optionC,
    optionD,
    correctKey,
    explanation,
    syllabusRef: "Faculty Lecture Notes"
  });

  if (res.status === 'Success') {
    alert(`Question [${res.question.id}] published to syllabus bank and attached to examination.`);
    closeAuthorModal();
    loadFacultyView();
  }
}

// --- ADMIN GOVERNANCE DATA ---
async function loadAdminView() {
  const data = await API.get('admin-data');
  const tbody = document.getElementById('admin-audit-tbody');

  tbody.innerHTML = data.auditLogs.map(log => `
    <tr>
      <td style="font-family:var(--font-mono); font-size:0.8rem; color:var(--text-muted);">${log.timestamp}</td>
      <td><b>${log.actor}</b></td>
      <td style="font-family:var(--font-mono); font-size:0.85rem; color:var(--accent-cyan);">${log.event}</td>
    </tr>
  `).join('');
}

document.addEventListener('DOMContentLoaded', init);
