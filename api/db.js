/**
 * EXAMNEXUS AI — Realistic Academic Examination, Faculty Authoring & Assessment Intelligence DB
 * Designed for real university examination workflows (like TCS iON, Pearson VUE, Blackboard & Canvas)
 */

const ACADEMIC_DB = {
  institution: {
    name: "Nexus Institute of Technology & Advanced Computing",
    accreditation: "NAAC A++ / ABET Accredited Tier-1 University",
    examCycle: "Autumn End-Semester Proctored Assessments 2026",
    systemStatus: "PROCTORING SERVER CLUSTER ACTIVE • LOW LATENCY NODE 4"
  },

  // Faculty & Authors
  faculty: [
    {
      id: "FAC-101",
      name: "Prof. Marcus Sterling, Ph.D.",
      designation: "Chair of Computing & Chief University Examiner",
      email: "faculty@examnexus.ai",
      pass: "Faculty@2026",
      department: "Computer Science & Artificial Intelligence",
      authorizedExams: ["CS701-FIN", "CS702-FIN"]
    }
  ],

  // Registered Students
  students: [
    {
      id: "STU-881",
      rollNo: "2026-CS-0881",
      name: "Alex Chen",
      email: "student@examnexus.ai",
      pass: "Student@2026",
      program: "B.Tech Computer Science & Data Engineering",
      semester: "Semester VII",
      batch: "2023-2027",
      cgpa: 8.74,
      attendance: "94.2%",
      seatNumber: "EXAM-HALL-B2-SEAT-42"
    }
  ],

  // Admin
  admins: [
    {
      id: "ADM-001",
      name: "Dr. Eleanor Vance",
      email: "admin@examnexus.ai",
      pass: "Admin@2026",
      role: "Dean of Academic Affairs & Examinations"
    }
  ],

  // Subjects & Syllabus Units
  subjects: [
    {
      code: "CS701",
      name: "Distributed Systems, Consensus Protocols & Cloud Architecture",
      credits: 4,
      units: [
        { id: "U1", name: "Unit 1: Distributed Foundations & Brewer's CAP Theorem", weightage: "25%" },
        { id: "U2", name: "Unit 2: Leader Election & State Machine Replication (Raft/Paxos)", weightage: "35%" },
        { id: "U3", name: "Unit 3: Logical Time, Lamport Clocks & Vector Timestamps", weightage: "20%" },
        { id: "U4", name: "Unit 4: Byzantine Fault Tolerance & Quorum Systems", weightage: "20%" }
      ]
    }
  ],

  // Official Verified University Question Bank
  questionBank: [
    {
      id: "Q-101",
      subjectCode: "CS701",
      unit: "Unit 1: Distributed Foundations & Brewer's CAP Theorem",
      unitId: "U1",
      type: "mcq",
      difficulty: "Medium",
      bloomLevel: "Analyze",
      marks: 2.0,
      negativeMarks: 0.5,
      questionText: "Under network partitioning (P) in Brewer's CAP Theorem, an asynchronous distributed database must fundamentally choose between Availability and Consistency. Which of the following statements rigorously describes this constraint?",
      options: [
        { key: "A", text: "If the system chooses Availability, every non-failing node returns a response, but the data is not guaranteed to reflect the most recent write across partitions.", isCorrect: true },
        { key: "B", text: "If the system chooses Consistency, it can guarantee sub-millisecond response latency without blocking any client writes.", isCorrect: false },
        { key: "C", text: "Network partitions can be eliminated entirely by replacing TCP with UDP multicast protocols.", isCorrect: false },
        { key: "D", text: "Availability implies that ACID transactions automatically achieve strict serializability across disconnected sub-clusters.", isCorrect: false }
      ],
      explanation: "Brewer's CAP Theorem proves that when network partitions (P) occur, providing availability means returning responses without waiting for disconnected partitions to sync, thereby sacrificing atomic consistency.",
      syllabusRef: "Tanenbaum: Distributed Systems, Chapter 4, Page 142",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    },
    {
      id: "Q-102",
      subjectCode: "CS701",
      unit: "Unit 2: Leader Election & State Machine Replication (Raft/Paxos)",
      unitId: "U2",
      type: "mcq",
      difficulty: "Hard",
      bloomLevel: "Evaluate",
      marks: 3.0,
      negativeMarks: 0.75,
      questionText: "In the Raft distributed consensus protocol, how does the Election Safety invariant prevent two distinct leaders from being elected simultaneously for the exact same election term?",
      options: [
        { key: "A", text: "Each server votes for at most one candidate in a given term on a first-come-first-served basis, and a candidate requires votes from a strict quorum (majority: ⌊N/2⌋ + 1) of cluster nodes.", isCorrect: true },
        { key: "B", text: "The candidate with the lowest hardware MAC address is always acknowledged as the term leader by kernel interrupt.", isCorrect: false },
        { key: "C", text: "Nodes calculate mutual SHA-256 hashes of client TCP handshakes before acknowledging term transitions.", isCorrect: false },
        { key: "D", text: "A candidate broadcast is executed with two-phase commit over an auxiliary Paxos coordinator node.", isCorrect: false }
      ],
      explanation: "Raft Election Safety relies on the mathematical quorum intersection: because two majorities of the same cluster must share at least one server, and each server votes only once per term, at most one candidate can win a majority.",
      syllabusRef: "Ongaro & Ousterhout: In Search of an Understandable Consensus Algorithm, Section 5.2",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    },
    {
      id: "Q-103",
      subjectCode: "CS701",
      unit: "Unit 2: Leader Election & State Machine Replication (Raft/Paxos)",
      unitId: "U2",
      type: "mcq",
      difficulty: "Hard",
      bloomLevel: "Analyze",
      marks: 3.0,
      negativeMarks: 0.75,
      questionText: "What condition in Raft's RequestVote RPC ensures that a newly elected leader will always possess all previously committed log entries (Leader Completeness Property)?",
      options: [
        { key: "A", text: "A voter denies its vote if its own log is more up-to-date (higher term, or longer log for identical term) than the candidate's log.", isCorrect: true },
        { key: "B", text: "The cluster leader downloads missing committed entries from arbitrary client local caches upon booting.", isCorrect: false },
        { key: "C", text: "All follower nodes replay uncommitted transactions in backwards reverse order until a match occurs.", isCorrect: false },
        { key: "D", text: "Snapshots from minority nodes automatically overwrite candidate logs prior to election acceptance.", isCorrect: false }
      ],
      explanation: "Raft achieves Leader Completeness without log transfers from followers by restricting election: voters reject candidates whose log is less up-to-date than their own.",
      syllabusRef: "Raft Specification, Section 5.4.1 (Election Restriction)",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    },
    {
      id: "Q-104",
      subjectCode: "CS701",
      unit: "Unit 3: Logical Time, Lamport Clocks & Vector Timestamps",
      unitId: "U3",
      type: "mcq",
      difficulty: "Medium",
      bloomLevel: "Understand",
      marks: 2.0,
      negativeMarks: 0.5,
      questionText: "Why is the partial ordering provided by Vector Clocks strictly more powerful than Lamport's scalar logical clock timestamps in distributed debugging?",
      options: [
        { key: "A", text: "Vector Clocks allow an observer to determine whether two events are causally related (a → b) or truly concurrent (a || b), whereas Lamport scalar clocks cannot determine concurrency.", isCorrect: true },
        { key: "B", text: "Lamport scalar clocks consume more network bandwidth than vector arrays of size N.", isCorrect: false },
        { key: "C", text: "Vector Clocks require continuous synchronizing pulses from international atomic clock beacons (UTC).", isCorrect: false },
        { key: "D", text: "Lamport clocks fail completely when communication channels are FIFO-ordered.", isCorrect: false }
      ],
      explanation: "With Lamport clocks, if a → b then L(a) < L(b), but L(a) < L(b) does not guarantee a → b. Vector clocks satisfy: V(a) < V(b) if and only if a → b, making concurrency detection possible.",
      syllabusRef: "Leslie Lamport: Time, Clocks, and the Ordering of Events, CACM 1978",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    },
    {
      id: "Q-105",
      subjectCode: "CS701",
      unit: "Unit 4: Byzantine Fault Tolerance & Quorum Systems",
      unitId: "U4",
      type: "mcq",
      difficulty: "Hard",
      bloomLevel: "Evaluate",
      marks: 2.0,
      negativeMarks: 0.5,
      questionText: "In a classical Byzantine Agreement system with N total nodes subjected to malicious or arbitrary faulty nodes (f), what is the minimum total number of nodes N required to guarantee consensus?",
      options: [
        { key: "A", text: "N ≥ 3f + 1 nodes (e.g. at least 4 nodes to tolerate 1 Byzantine node).", isCorrect: true },
        { key: "B", text: "N ≥ 2f + 1 nodes (same as crash-fault tolerance).", isCorrect: false },
        { key: "C", text: "N ≥ f + 1 nodes as long as digital signatures are disabled.", isCorrect: false },
        { key: "D", text: "N must be an exact power of 2 regardless of f.", isCorrect: false }
      ],
      explanation: "To survive f Byzantine (maliciously lying) nodes in unauthenticated consensus, there must be at least 3f + 1 total nodes so that non-faulty nodes (2f + 1) form a strict majority over both the faulty nodes and any confused nodes.",
      syllabusRef: "Castro & Liskov: Practical Byzantine Fault Tolerance (PBFT), OSDI 1999",
      approvedBy: "Prof. Marcus Sterling",
      status: "Verified & Exam Ready"
    }
  ],

  // Scheduled Formal Examinations
  activeExams: [
    {
      id: "EXAM-CS701-FIN26",
      code: "CS701-FIN",
      subject: "CS701 — Distributed Systems & Cloud Architecture",
      title: "University End-Semester Examination (Autumn 2026)",
      facultySupervisor: "Prof. Marcus Sterling",
      durationMinutes: 25,
      totalMarks: 12.0,
      passingMarks: 6.0,
      negativeMarkRatio: 0.25,
      questionIds: ["Q-101", "Q-102", "Q-103", "Q-104", "Q-105"],
      instructions: [
        "1. This is a computer-administered proctored university examination. All interactions are time-stamped.",
        "2. Answering format: Multiple-Choice Questions (MCQ) with negative marking for incorrect answers (25% deduction of item mark).",
        "3. Real-time autosave is enabled: selecting an option immediately commits your choice to the central server.",
        "4. You can use 'Mark for Review' to revisit uncertain questions via the real-time Question Palette.",
        "5. Fullscreen navigation and tab integrity are tracked. Exiting fullscreen or navigating away registers proctor telemetry warnings.",
        "6. Examination will auto-submit when the official countdown timer reaches 00:00:00."
      ],
      examStatus: "In Progress / Open for Candidates"
    }
  ],

  // Real-Time Active Candidate Attempts
  candidateAttempts: {},

  // Diagnostic Mastery Tracker for Student
  studentMastery: [
    { unitId: "U1", unitName: "Unit 1: CAP Theorem & Consistency", scorePercentage: 88, status: "Mastered", attempts: 5, correct: 4 },
    { unitId: "U2", unitName: "Unit 2: Consensus (Raft/Paxos)", scorePercentage: 35, status: "Critical Knowledge Gap", attempts: 4, correct: 1 },
    { unitId: "U3", unitName: "Unit 3: Logical Time & Clocks", scorePercentage: 72, status: "Developing Competence", attempts: 3, correct: 2 },
    { unitId: "U4", unitName: "Unit 4: Byzantine Fault Tolerance", scorePercentage: 50, status: "Needs Revision", attempts: 2, correct: 1 }
  ],

  // Real-Time System Audit Logs
  systemAudit: [
    { timestamp: "2026-11-29 13:00:00", actor: "System Proctor", event: "Biometric & token validation enabled for Exam CS701-FIN" },
    { timestamp: "2026-11-29 13:15:22", actor: "Prof. Marcus Sterling", event: "Approved 5 syllabus-grounded questions for CS701 Final Examination" }
  ]
};

module.exports = ACADEMIC_DB;
