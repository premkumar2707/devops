/**
 * EXAMNEXUS AI — Realistic Academic Examination API Router (Vercel Node Runtime)
 * Full feature coverage: Student Exam Arena, Faculty Controller, Institutional Admin
 */

const DB = require('./db');

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { path } = req.query;
  const body = req.body || {};

  // 1. SECURE INSTITUTIONAL AUTHENTICATION
  if (path === 'login' && req.method === 'POST') {
    const { email, password } = body;
    
    // Check Student
    const student = DB.students.find(s => s.email === email && s.pass === password);
    if (student) {
      return res.status(200).json({
        role: 'student',
        user: student,
        token: `AUTH-STU-${student.id}-${Date.now()}`
      });
    }

    // Check Faculty
    const faculty = DB.faculty.find(f => f.email === email && f.pass === password);
    if (faculty) {
      return res.status(200).json({
        role: 'faculty',
        user: faculty,
        token: `AUTH-FAC-${faculty.id}-${Date.now()}`
      });
    }

    // Check Admin
    const admin = DB.admins.find(a => a.email === email && a.pass === password);
    if (admin) {
      return res.status(200).json({
        role: 'admin',
        user: admin,
        token: `AUTH-ADM-${admin.id}-${Date.now()}`
      });
    }

    return res.status(401).json({ error: 'Invalid university identification credentials. Please verify your institution ID and password.' });
  }

  // 2. STUDENT: EXAM ENROLLMENT & DASHBOARD DATA
  if (path === 'student-dashboard') {
    const student = DB.students[0];
    return res.status(200).json({
      institution: DB.institution,
      student,
      exams: DB.activeExams,
      mastery: DB.studentMastery,
      recentAttempt: DB.candidateAttempts[student.id] || null
    });
  }

  // 3. STUDENT: START OFFICIAL PROCTORED EXAMINATION
  if (path === 'exam-start' && req.method === 'POST') {
    const examId = body.examId || "EXAM-CS701-FIN26";
    const exam = DB.activeExams.find(e => e.id === examId) || DB.activeExams[0];
    const studentId = body.studentId || "STU-881";

    // Build question list for student (stripping correct answer and explanation to ensure security)
    const questions = exam.questionIds.map((qid, idx) => {
      const q = DB.questionBank.find(item => item.id === qid);
      return {
        index: idx + 1,
        id: q.id,
        unit: q.unit,
        marks: q.marks,
        negativeMarks: q.negativeMarks,
        bloomLevel: q.bloomLevel,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options.map(opt => ({ key: opt.key, text: opt.text }))
      };
    });

    // Initialize or retrieve server candidate session
    if (!DB.candidateAttempts[studentId]) {
      DB.candidateAttempts[studentId] = {
        examId: exam.id,
        studentId,
        startedAt: new Date().toISOString(),
        durationMinutes: exam.durationMinutes,
        answers: {},
        flaggedForReview: {},
        tabSwitchWarnings: 0,
        fullscreenExitCount: 0,
        status: "In Progress"
      };
    }

    const session = DB.candidateAttempts[studentId];

    // Log proctoring audit
    DB.systemAudit.unshift({
      timestamp: new Date().toLocaleString(),
      actor: `Candidate ${studentId}`,
      event: `Started proctored examination ${exam.code} at workstation`
    });

    return res.status(200).json({
      examTitle: exam.title,
      subject: exam.subject,
      examCode: exam.code,
      totalMarks: exam.totalMarks,
      durationMinutes: exam.durationMinutes,
      instructions: exam.instructions,
      questions,
      savedAnswers: session.answers,
      savedFlags: session.flaggedForReview,
      tabSwitchWarnings: session.tabSwitchWarnings
    });
  }

  // 4. STUDENT: REAL-TIME SECURE AUTOSAVE
  if (path === 'exam-autosave' && req.method === 'POST') {
    const { studentId, questionId, selectedOption, isFlagged } = body;
    const session = DB.candidateAttempts[studentId || "STU-881"];
    if (session) {
      if (selectedOption !== undefined) {
        session.answers[questionId] = selectedOption;
      }
      if (isFlagged !== undefined) {
        session.flaggedForReview[questionId] = isFlagged;
      }
      return res.status(200).json({
        status: 'Autosaved to University Server',
        timestamp: new Date().toLocaleTimeString(),
        questionId
      });
    }
    return res.status(404).json({ error: 'No active session' });
  }

  // 5. STUDENT: REAL-TIME PROCTORING TELEMETRY (ANTI-CHEATING)
  if (path === 'proctor-telemetry' && req.method === 'POST') {
    const { studentId, eventType, detail } = body;
    const session = DB.candidateAttempts[studentId || "STU-881"];
    if (session) {
      if (eventType === 'tab_switch') session.tabSwitchWarnings++;
      if (eventType === 'fullscreen_exit') session.fullscreenExitCount++;

      DB.systemAudit.unshift({
        timestamp: new Date().toLocaleString(),
        actor: `Candidate ${studentId}`,
        event: `PROCTOR ALERT [${eventType.toUpperCase()}]: ${detail} (Count: ${session.tabSwitchWarnings})`
      });

      return res.status(200).json({
        status: 'Telemetry Logged',
        warnings: session.tabSwitchWarnings,
        isDisqualified: session.tabSwitchWarnings >= 4
      });
    }
    return res.status(200).json({ status: 'Ignored' });
  }

  // 6. STUDENT: FINAL SUBMISSION & DETERMINISTIC UNIVERSITY EVALUATION
  if (path === 'exam-submit' && req.method === 'POST') {
    const studentId = body.studentId || "STU-881";
    const session = DB.candidateAttempts[studentId] || { answers: body.answers || {} };
    const exam = DB.activeExams[0];

    let marksObtained = 0.0;
    let totalMarks = exam.totalMarks;
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    const unitBreakdown = {};

    exam.questionIds.forEach(qid => {
      const q = DB.questionBank.find(item => item.id === qid);
      const studentChoice = session.answers[q.id];
      const correctOpt = q.options.find(o => o.isCorrect);

      if (!unitBreakdown[q.unit]) {
        unitBreakdown[q.unit] = { unit: q.unit, totalQuestions: 0, correct: 0, marksEarned: 0, totalMarks: 0 };
      }
      unitBreakdown[q.unit].totalQuestions += 1;
      unitBreakdown[q.unit].totalMarks += q.marks;

      if (!studentChoice) {
        unattemptedCount += 1;
      } else if (studentChoice === correctOpt.key) {
        correctCount += 1;
        marksObtained += q.marks;
        unitBreakdown[q.unit].correct += 1;
        unitBreakdown[q.unit].marksEarned += q.marks;
      } else {
        incorrectCount += 1;
        marksObtained -= q.negativeMarks;
        unitBreakdown[q.unit].marksEarned -= q.negativeMarks;
      }
    });

    marksObtained = Math.max(0, marksObtained);
    const percentage = Math.round((marksObtained / totalMarks) * 100);
    const isPassed = marksObtained >= exam.passingMarks;

    const finalReport = {
      examCode: exam.code,
      title: exam.title,
      submittedAt: new Date().toLocaleString(),
      candidateName: "Alex Chen (2026-CS-0881)",
      marksObtained: marksObtained.toFixed(2),
      totalMarks: totalMarks.toFixed(2),
      percentage,
      isPassed,
      grade: percentage >= 85 ? 'O (Outstanding)' : (percentage >= 70 ? 'A+ (Excellent)' : (percentage >= 50 ? 'B (Satisfactory)' : 'F (Re-appear)')),
      correctCount,
      incorrectCount,
      unattemptedCount,
      tabSwitchWarnings: session.tabSwitchWarnings || 0,
      unitBreakdown: Object.values(unitBreakdown),
      questionsReviewed: exam.questionIds.map(qid => {
        const q = DB.questionBank.find(item => item.id === qid);
        const userPick = session.answers[q.id] || "Not Attempted";
        const correct = q.options.find(o => o.isCorrect).key;
        return {
          id: q.id,
          unit: q.unit,
          questionText: q.questionText,
          userChoice: userPick,
          correctChoice: correct,
          isCorrect: userPick === correct,
          explanation: q.explanation,
          syllabusRef: q.syllabusRef
        };
      })
    };

    session.status = "Evaluated & Submitted";
    session.finalReport = finalReport;

    return res.status(200).json(finalReport);
  }

  // 7. FACULTY: COMPLETE EXAMINATION CONTROLLER & QUESTION BANK
  if (path === 'faculty-data') {
    return res.status(200).json({
      faculty: DB.faculty[0],
      subjects: DB.subjects,
      questionBank: DB.questionBank,
      activeExams: DB.activeExams,
      candidateSubmissions: Object.values(DB.candidateAttempts),
      auditLogs: DB.systemAudit
    });
  }

  // 8. FACULTY: ADD / AUTHOR NEW QUESTION TO OFFICIAL BANK
  if (path === 'faculty-add-question' && req.method === 'POST') {
    const { unitId, questionText, difficulty, bloomLevel, marks, negativeMarks, optionA, optionB, optionC, optionD, correctKey, explanation, syllabusRef } = body;
    
    const newId = `Q-${Date.now().toString().slice(-4)}`;
    const unitObj = DB.subjects[0].units.find(u => u.id === unitId) || DB.subjects[0].units[0];

    const newQuestion = {
      id: newId,
      subjectCode: "CS701",
      unit: unitObj.name,
      unitId: unitObj.id,
      type: "mcq",
      difficulty: difficulty || "Medium",
      bloomLevel: bloomLevel || "Apply",
      marks: parseFloat(marks) || 2.0,
      negativeMarks: parseFloat(negativeMarks) || 0.5,
      questionText,
      options: [
        { key: "A", text: optionA, isCorrect: correctKey === "A" },
        { key: "B", text: optionB, isCorrect: correctKey === "B" },
        { key: "C", text: optionC, isCorrect: correctKey === "C" },
        { key: "D", text: optionD, isCorrect: correctKey === "D" }
      ],
      explanation: explanation || "Grounded textbook syllabus explanation.",
      syllabusRef: syllabusRef || "Lecture Notes Unit 2",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    };

    DB.questionBank.unshift(newQuestion);
    DB.activeExams[0].questionIds.push(newId);
    DB.activeExams[0].totalMarks += newQuestion.marks;

    DB.systemAudit.unshift({
      timestamp: new Date().toLocaleString(),
      actor: "Prof. Marcus Sterling",
      event: `Authored new question [${newId}] on ${unitObj.name} and attached to CS701-FIN`
    });

    return res.status(201).json({ status: 'Success', question: newQuestion });
  }

  // 9. RECOVERY ENGINE: PERSONALIZED SYLLABUS RECOVERY DRILL
  if (path === 'generate-recovery' && req.method === 'POST') {
    return res.status(200).json({
      status: 'Generated',
      remedialPlan: [
        { unit: "Unit 2: Leader Election & Consensus", action: "Review Raft Section 5.4 Leader Completeness Proof", recommendedReading: "In Search of Understandable Consensus (Ongaro), pp. 7-10", duration: "45 Mins" },
        { unit: "Unit 2: Consensus", action: "Complete 10-Question Targeted Adaptive Quiz on Split-Vote Quorums", recommendedReading: "ExamNexus Practice Drill Vault", duration: "25 Mins" }
      ]
    });
  }

  // 10. ADMIN: INSTITUTIONAL GOVERNANCE
  if (path === 'admin-data') {
    return res.status(200).json({
      institution: DB.institution,
      studentsCount: DB.students.length,
      facultyCount: DB.faculty.length,
      examsActive: DB.activeExams.length,
      auditLogs: DB.systemAudit,
      questionCount: DB.questionBank.length
    });
  }

  return res.status(200).json({ status: 'EXAMNEXUS Enterprise Examination Server Live' });
};
