/**
 * SRM Academic Calculator 2.0 — Core Data & Pure Calculation Engine
 * Regulation: 2021 (Preserved baseline course credits and grade-point mappings)
 * Zero DOM dependencies — safe for both browser and automated Node testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SRMCore = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const REGULATION = '2021';

  const DEPARTMENTS = [
    { id: 'CSE', label: 'Computer Science Engineering (CSE)', shortLabel: 'CSE' },
    { id: 'Cybersecurity', label: 'Cyber Security (CS)', shortLabel: 'Cybersecurity' },
    { id: 'AI-ML', label: 'Artificial Intelligence & Machine Learning (AI-ML)', shortLabel: 'AI-ML' },
    { id: 'Big Data Analytics', label: 'Big Data Analytics (BDA)', shortLabel: 'Big Data' },
    { id: 'IT', label: 'Information Technology (IT)', shortLabel: 'IT' },
    { id: 'ECE', label: 'Electronics & Communication Engineering (ECE)', shortLabel: 'ECE' },
    { id: 'Biotechnology', label: 'Biotechnology', shortLabel: 'Biotech' },
    { id: 'EEE', label: 'Electrical & Electronics Engineering (EEE)', shortLabel: 'EEE' }
  ];

  // Preserved SRM 2021 Regulation baseline grade-point mapping (including legacy RA=0)
  const GRADE_POINTS = Object.freeze({
    'O': 10,
    'A+': 9,
    'A': 8,
    'B+': 7,
    'B': 6,
    'C': 5,
    'W': 0,
    '*': 0,
    'Ab': 0,
    'I': 0,
    'F': 0,
    'RA': 0
  });

  const GRADE_ORDER = Object.freeze([
    'O', 'A+', 'A', 'B+', 'B', 'C', 'W', '*', 'Ab', 'I', 'F', 'RA'
  ]);

  const GRADE_DESCRIPTIONS = Object.freeze({
    'O': 'Outstanding',
    'A+': 'Excellent',
    'A': 'Very Good',
    'B+': 'Good',
    'B': 'Above Average',
    'C': 'Average',
    'W': 'Withdrawn',
    '*': 'Incomplete / Special',
    'Ab': 'Absent',
    'I': 'Incomplete',
    'F': 'Fail',
    'RA': 'Re-appear'
  });

  // Existing application configured grade thresholds (Internal max 60 + External max 40)
  const GRADE_THRESHOLDS = Object.freeze([
    { grade: 'O', minTotal: 91, label: 'O (91+)' },
    { grade: 'A+', minTotal: 81, label: 'A+ (81+)' },
    { grade: 'A', minTotal: 71, label: 'A (71+)' },
    { grade: 'B+', minTotal: 61, label: 'B+ (61+)' },
    { grade: 'B', minTotal: 56, label: 'B (56+)' },
    { grade: 'C', minTotal: 50, label: 'C (50+)' },
    { grade: 'P', minTotal: 40, label: 'P (40+)' }
  ]);

  // Complete preserved course database for 2021 regulation
  const COURSE_DATA = Object.freeze({
    'CSE': {
      '1': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Calculus and Linear Algebra', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Introduction to Computational Biology', credits: 2 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Basic Civil & Mechanical Workshop', credits: 2 }
      ],
      '2': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Semiconductor Physics', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 },
        { name: 'Object Oriented Design and Programming', credits: 3 }
      ],
      '3': [
        { name: 'Transforms & Boundary Value Problems', credits: 4 },
        { name: 'Design Thinking & Methodology', credits: 3 },
        { name: 'Computer Organization & Architecture', credits: 4 },
        { name: 'Data Structures & Algorithms', credits: 4 },
        { name: 'Operating Systems', credits: 4 },
        { name: 'Advanced Programming Practice', credits: 4 }
      ],
      '4': [
        { name: 'Probability & Queueing Theory', credits: 4 },
        { name: 'Design & Analysis of Algorithms', credits: 4 },
        { name: 'Database Management Systems', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Formal Language & Automata', credits: 3 },
        { name: 'Computer Networks', credits: 4 },
        { name: 'Machine Learning', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Software Engineering & Project Management', credits: 3 },
        { name: 'Compiler Design', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Professional Elective-VII', credits: 3 },
        { name: 'Professional Elective-VIII', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'AI-ML': {
      '1': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Semiconductor Physics', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 },
        { name: 'Programming for Problem Solving', credits: 4 }
      ],
      '2': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Introduction to Computational Biology', credits: 2 },
        { name: 'Object Oriented Programming', credits: 3 },
        { name: 'Workshop', credits: 2 }
      ],
      '3': [
        { name: 'Transforms & Boundary Value Problems', credits: 4 },
        { name: 'Design Thinking & Methodology', credits: 3 },
        { name: 'Computer Organization & Architecture', credits: 4 },
        { name: 'Data Structures & Algorithms', credits: 4 },
        { name: 'Operating Systems', credits: 4 },
        { name: 'Advanced Programming Practice', credits: 4 }
      ],
      '4': [
        { name: 'Probability & Queueing Theory', credits: 4 },
        { name: 'Design & Analysis of Algorithms', credits: 4 },
        { name: 'Database Management Systems', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Formal Language & Automata', credits: 3 },
        { name: 'Computer Networks', credits: 4 },
        { name: 'Machine Learning', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Software Engineering & Project Management', credits: 3 },
        { name: 'Compiler Design', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Deep Learning Techniques', credits: 4 },
        { name: 'Report Writing', credits: 2 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'Big Data Analytics': {
      '1': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Introduction to Computational Biology', credits: 2 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Workshop', credits: 2 }
      ],
      '2': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Semiconductor Physics', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 },
        { name: 'Object Oriented Programming', credits: 3 }
      ],
      '3': [
        { name: 'Transforms & Boundary Value Problems', credits: 4 },
        { name: 'Design Thinking & Methodology', credits: 3 },
        { name: 'Fundamentals of Data Science', credits: 5 },
        { name: 'Data Structures & Algorithms', credits: 4 },
        { name: 'Operating Systems', credits: 4 },
        { name: 'Advanced OOP', credits: 3 }
      ],
      '4': [
        { name: 'Probability & Statistics', credits: 4 },
        { name: 'Design & Analysis of Algorithms', credits: 4 },
        { name: 'Database Management Systems', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Formal Language & Automata', credits: 3 },
        { name: 'Computer Networks', credits: 4 },
        { name: 'Machine Learning for Data Analytics', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Full Stack Development', credits: 2 },
        { name: 'Software Engineering & Project Management', credits: 3 },
        { name: 'Compiler Design', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Professional Elective-VII', credits: 3 },
        { name: 'Professional Elective-VIII', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'Cybersecurity': {
      '1': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Introduction to Computational Biology', credits: 2 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Workshop', credits: 2 }
      ],
      '2': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Semiconductor Physics', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 },
        { name: 'Object Oriented Programming', credits: 3 }
      ],
      '3': [
        { name: 'Numerical Methods & Analysis', credits: 4 },
        { name: 'Design Thinking & Methodology', credits: 3 },
        { name: 'Computer Organization & Architecture', credits: 4 },
        { name: 'Data Structures & Algorithms', credits: 4 },
        { name: 'Operating Systems', credits: 4 },
        { name: 'Advanced Programming Practice', credits: 4 }
      ],
      '4': [
        { name: 'Probability & Queueing Theory', credits: 4 },
        { name: 'Design & Analysis of Algorithms', credits: 4 },
        { name: 'Database Management Systems', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Formal Language & Automata', credits: 3 },
        { name: 'Computer Networks', credits: 4 },
        { name: 'Security Risk Management Principles', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Software Engineering & Project Management', credits: 3 },
        { name: 'Malware Analysis', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Professional Elective-VII', credits: 3 },
        { name: 'Professional Elective-VIII', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'IT': {
      '1': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Introduction to Computational Biology', credits: 2 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Workshop', credits: 2 }
      ],
      '2': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Semiconductor Physics', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 },
        { name: 'Object Oriented Programming', credits: 3 }
      ],
      '3': [
        { name: 'Numerical Methods & Analysis', credits: 4 },
        { name: 'Design Thinking & Methodology', credits: 3 },
        { name: 'Computer Organization & Architecture', credits: 4 },
        { name: 'Data Structures & Algorithms', credits: 4 },
        { name: 'Operating Systems', credits: 4 },
        { name: 'Advanced Programming Practice', credits: 4 }
      ],
      '4': [
        { name: 'Probability & Queueing Theory', credits: 4 },
        { name: 'Design & Analysis of Algorithms', credits: 4 },
        { name: 'Database Management Systems', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Formal Language & Automata', credits: 3 },
        { name: 'Computer Networks', credits: 4 },
        { name: 'Big Data Essentials', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Software Engineering Perspectives', credits: 3 },
        { name: 'Information Retrieval Techniques', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Professional Elective-VII', credits: 3 },
        { name: 'Professional Elective-VIII', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'ECE': {
      '1': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Physics (EM Theory)', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 }
      ],
      '2': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Electronic System & PCB Design', credits: 3 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Biology', credits: 2 },
        { name: 'Workshop', credits: 2 }
      ],
      '3': [
        { name: 'Transforms & Boundary Value Problems', credits: 4 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Computer Organization & Architecture', credits: 4 },
        { name: 'Solid State Devices', credits: 3 },
        { name: 'Digital Logic Design', credits: 3 },
        { name: 'EM Theory & Interference', credits: 3 },
        { name: 'Devices & Digital IC Lab', credits: 2 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '4': [
        { name: 'Probability & Stochastic Process', credits: 4 },
        { name: 'Analog & Linear Electronic Circuits', credits: 3 },
        { name: 'Signal Processing', credits: 3 },
        { name: 'Analog Circuits Lab', credits: 2 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Design Thinking & Methodology', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Microprocessor & Interfacing', credits: 4 },
        { name: 'VLSI Design', credits: 3 },
        { name: 'VLSI Design Lab', credits: 2 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Analog & Digital Communication', credits: 3 },
        { name: 'Microwave & Optical Comm', credits: 3 },
        { name: 'Communication Lab', credits: 2 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Wireless Comm & Antenna Systems', credits: 3 },
        { name: 'Computer Comm & Network Security', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'Biotechnology': {
      '1': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Physics (EM Theory)', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 }
      ],
      '2': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Cell Biology', credits: 2 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Biochemistry', credits: 3 },
        { name: 'Workshop', credits: 2 }
      ],
      '3': [
        { name: 'Basic Chemical Engineering', credits: 3 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Biochemistry Lab', credits: 2 },
        { name: 'Microbiology', credits: 3 },
        { name: 'Microbiology Lab', credits: 2 },
        { name: 'Bioprocess Principles', credits: 3 },
        { name: 'Bioprocess Principles Lab', credits: 2 },
        { name: 'Genetics & Cytogenetics', credits: 3 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '4': [
        { name: 'Chemical Engg Principles', credits: 4 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Molecular Biology', credits: 3 },
        { name: 'Molecular Biology Lab', credits: 2 },
        { name: 'Bioprocess Engineering', credits: 3 },
        { name: 'Bioprocess Engg Lab', credits: 2 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Design Thinking & Methodology', credits: 3 }
      ],
      '5': [
        { name: 'Bio-Statistics', credits: 4 },
        { name: 'Gene Manipulation & Genomics', credits: 4 },
        { name: 'Immunology', credits: 4 },
        { name: 'Protein Engineering', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Animal Biotechnology', credits: 3 },
        { name: 'Animal Biotech Lab', credits: 2 },
        { name: 'Plant Biotechnology', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Plant Biotech Lab', credits: 2 },
        { name: 'Bio Separation Technology', credits: 4 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Open Elective-III', credits: 3 },
        { name: 'Behavioral Psychology', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    },
    'EEE': {
      '1': [
        { name: 'Communicative English', credits: 3 },
        { name: 'Calculus & Linear Algebra', credits: 4 },
        { name: 'Physics (EM Theory)', credits: 5 },
        { name: 'Engineering Graphics & Design', credits: 2 },
        { name: 'Electrical & Electronics Engg', credits: 4 }
      ],
      '2': [
        { name: 'Foreign Language', credits: 3 },
        { name: 'Philosophy of Engineering', credits: 2 },
        { name: 'Advanced Calculus & Complex Analysis', credits: 4 },
        { name: 'Chemistry', credits: 5 },
        { name: 'Electric Circuits', credits: 3 },
        { name: 'Programming for Problem Solving', credits: 4 },
        { name: 'Biology', credits: 2 },
        { name: 'Workshop', credits: 2 }
      ],
      '3': [
        { name: 'Transforms & Computational Techniques', credits: 4 },
        { name: 'Social Engineering', credits: 2 },
        { name: 'Applied Engg Mechanics', credits: 3 },
        { name: 'Analog Electronics', credits: 4 },
        { name: 'EM Theory', credits: 3 },
        { name: 'Electrical Machines-I', credits: 3 },
        { name: 'Universal Human Values', credits: 3 }
      ],
      '4': [
        { name: 'Probability & Statistics', credits: 4 },
        { name: 'Digital System Design', credits: 4 },
        { name: 'Electrical Machines-II', credits: 3 },
        { name: 'Artificial Intelligence', credits: 3 },
        { name: 'Control Systems', credits: 3 },
        { name: 'Sensors & Instruments', credits: 3 },
        { name: 'Design Thinking & Methodology', credits: 3 }
      ],
      '5': [
        { name: 'Discrete Mathematics', credits: 4 },
        { name: 'Power Electronics', credits: 4 },
        { name: 'Digital Signal Processing', credits: 3 },
        { name: 'Power System-I', credits: 3 },
        { name: 'Professional Elective-I', credits: 3 },
        { name: 'Open Elective-I', credits: 3 },
        { name: 'Community Connect', credits: 1 }
      ],
      '6': [
        { name: 'Data Science', credits: 2 },
        { name: 'Power System-II', credits: 4 },
        { name: 'Microcontroller', credits: 3 },
        { name: 'Professional Elective-II', credits: 3 },
        { name: 'Professional Elective-III', credits: 3 },
        { name: 'Open Elective-II', credits: 3 },
        { name: 'Project/MOOC', credits: 3 }
      ],
      '7': [
        { name: 'Behavioral Psychology', credits: 3 },
        { name: 'Professional Elective-IV', credits: 3 },
        { name: 'Professional Elective-V', credits: 3 },
        { name: 'Professional Elective-VI', credits: 3 },
        { name: 'Professional Elective-VII', credits: 3 },
        { name: 'Open Elective-III', credits: 3 }
      ],
      '8': [
        { name: 'Major Project/Internship', credits: 15 }
      ]
    }
  });

  function getSemestersForDepartment(department) {
    if (!department || !COURSE_DATA[department]) return [];
    return Object.keys(COURSE_DATA[department]).sort((a, b) => Number(a) - Number(b));
  }

  function getSubjects(department, semester) {
    if (!department || !semester || !COURSE_DATA[department]) return [];
    const list = COURSE_DATA[department][String(semester)];
    return Array.isArray(list) ? list : [];
  }

  function getDepartmentSemesterCredits(department, semester) {
    const subjects = getSubjects(department, semester);
    return subjects.reduce((sum, subj) => sum + Number(subj.credits || 0), 0);
  }

  function getDepartmentTotalCredits(department) {
    return getSemestersForDepartment(department).reduce(
      (sum, sem) => sum + getDepartmentSemesterCredits(department, sem),
      0
    );
  }

  function calculateGpa(entries) {
    const distribution = {};
    GRADE_ORDER.forEach(g => { distribution[g] = 0; });

    let totalSubjectCount = 0;
    let selectedCount = 0;
    let totalPossibleCredits = 0;
    let selectedCredits = 0;
    let totalWeightedPoints = 0;
    let zeroPointCount = 0;

    if (!Array.isArray(entries)) {
      return {
        totalSubjectCount: 0,
        selectedCount: 0,
        unselectedCount: 0,
        totalPossibleCredits: 0,
        selectedCredits: 0,
        totalWeightedPoints: 0,
        gpa: null,
        isComplete: false,
        hasSelections: false,
        distribution,
        zeroPointCount: 0
      };
    }

    entries.forEach(entry => {
      const credits = Number(entry.credits);
      if (!Number.isFinite(credits) || credits <= 0) return;
      totalSubjectCount += 1;
      totalPossibleCredits += credits;

      const grade = entry.grade;
      if (grade && Object.prototype.hasOwnProperty.call(GRADE_POINTS, grade)) {
        const points = GRADE_POINTS[grade];
        selectedCount += 1;
        selectedCredits += credits;
        totalWeightedPoints += points * credits;
        distribution[grade] = (distribution[grade] || 0) + 1;
        if (points === 0) zeroPointCount += 1;
      }
    });

    const unselectedCount = totalSubjectCount - selectedCount;
    const hasSelections = selectedCount > 0 && selectedCredits > 0;
    const gpa = hasSelections ? totalWeightedPoints / selectedCredits : null;

    return {
      totalSubjectCount,
      selectedCount,
      unselectedCount,
      totalPossibleCredits,
      selectedCredits,
      totalWeightedPoints,
      gpa,
      isComplete: hasSelections && unselectedCount === 0,
      hasSelections,
      distribution,
      zeroPointCount
    };
  }

  function parseStrictNumber(val) {
    if (val === null || val === undefined) return { empty: true, value: NaN };
    const str = String(val).trim();
    if (str === '') return { empty: true, value: NaN };
    const num = Number(str);
    return { empty: false, value: num };
  }

  function calculateCgpa(semesterEntries) {
    const validEntries = [];
    const invalidEntries = [];
    let pendingCount = 0;
    let totalCredits = 0;
    let allListedCredits = 0;
    let totalWeightedPoints = 0;

    if (!Array.isArray(semesterEntries)) {
      return {
        totalRows: 0,
        validCount: 0,
        pendingCount: 0,
        invalidCount: 0,
        totalCredits: 0,
        allListedCredits: 0,
        totalWeightedPoints: 0,
        cgpa: null,
        hasAnyInvalid: false,
        isComplete: false,
        validEntries: [],
        invalidEntries: []
      };
    }

    semesterEntries.forEach(entry => {
      const semNum = Number(entry.semester);
      const parsedCredits = parseStrictNumber(entry.credits);
      const parsedGpa = parseStrictNumber(entry.gpa);

      const creditsValid = !parsedCredits.empty && Number.isFinite(parsedCredits.value) && parsedCredits.value > 0 && parsedCredits.value <= 60;
      if (creditsValid) {
        allListedCredits += parsedCredits.value;
      }

      if (parsedGpa.empty) {
        if (!creditsValid) {
          invalidEntries.push({ semester: semNum, reason: 'Invalid credits' });
        } else {
          pendingCount += 1;
        }
        return;
      }

      const gpaValid = Number.isFinite(parsedGpa.value) && parsedGpa.value >= 0 && parsedGpa.value <= 10;
      if (!gpaValid || !creditsValid) {
        invalidEntries.push({
          semester: semNum,
          reason: !gpaValid ? 'GPA must be between 0.00 and 10.00' : 'Credits must be greater than 0'
        });
        return;
      }

      const weighted = parsedGpa.value * parsedCredits.value;
      totalCredits += parsedCredits.value;
      totalWeightedPoints += weighted;
      validEntries.push({
        semester: semNum,
        gpa: parsedGpa.value,
        credits: parsedCredits.value,
        weightedPoints: weighted,
        isOverridden: Boolean(entry.isOverridden)
      });
    });

    const cgpa = validEntries.length > 0 && totalCredits > 0
      ? totalWeightedPoints / totalCredits
      : null;

    return {
      totalRows: semesterEntries.length,
      validCount: validEntries.length,
      pendingCount,
      invalidCount: invalidEntries.length,
      totalCredits,
      allListedCredits,
      totalWeightedPoints,
      cgpa,
      hasAnyInvalid: invalidEntries.length > 0,
      isComplete: validEntries.length > 0 && pendingCount === 0 && invalidEntries.length === 0,
      validEntries,
      invalidEntries
    };
  }

  function calculateTargetPlan(params) {
    const {
      currentCgpa: rawCurrent,
      completedCredits: rawCompleted,
      targetCgpa: rawTarget,
      remainingCredits: rawRemainingCredits,
      remainingSemesters = []
    } = params || {};

    const pCurrent = parseStrictNumber(rawCurrent);
    const pCompleted = parseStrictNumber(rawCompleted);
    const pTarget = parseStrictNumber(rawTarget);

    const errors = [];
    if (pCurrent.empty || !Number.isFinite(pCurrent.value) || pCurrent.value < 0 || pCurrent.value > 10) {
      errors.push('Current CGPA must be between 0.00 and 10.00.');
    }
    if (pCompleted.empty || !Number.isFinite(pCompleted.value) || pCompleted.value < 0 || pCompleted.value > 300) {
      errors.push('Completed credits must be 0 or greater.');
    }
    if (pTarget.empty || !Number.isFinite(pTarget.value) || pTarget.value < 0 || pTarget.value > 10) {
      errors.push('Desired target CGPA must be between 0.00 and 10.00.');
    }

    let remainingCredits = 0;
    let invalidRemainingCredits = false;
    let simulatedCredits = 0;
    let simulatedPoints = 0;
    let simulatedCount = 0;
    let invalidSimGpa = false;

    if (rawRemainingCredits !== undefined && rawRemainingCredits !== null) {
      const pRem = parseStrictNumber(rawRemainingCredits);
      if (pRem.empty || !Number.isFinite(pRem.value) || pRem.value < 0 || pRem.value > 300) {
        invalidRemainingCredits = true;
      } else {
        remainingCredits = pRem.value;
      }
    } else {
      remainingSemesters.forEach(item => {
        const pCred = parseStrictNumber(item.credits);
        if (pCred.empty || !Number.isFinite(pCred.value) || pCred.value <= 0 || pCred.value > 60) {
          invalidRemainingCredits = true;
          return;
        }
        remainingCredits += pCred.value;

        const pExp = parseStrictNumber(item.expectedGpa);
        if (!pExp.empty) {
          if (!Number.isFinite(pExp.value) || pExp.value < 0 || pExp.value > 10) {
            invalidSimGpa = true;
          } else {
            simulatedCount += 1;
            simulatedCredits += pCred.value;
            simulatedPoints += pExp.value * pCred.value;
          }
        }
      });
    }

    if (invalidRemainingCredits) {
      errors.push('Remaining credits must be a valid number between 0 and 300.');
    }
    if (invalidSimGpa) {
      errors.push('Expected semester GPAs in the simulator must be between 0.00 and 10.00.');
    }

    if (errors.length > 0) {
      return { valid: false, errors };
    }

    const currentCgpa = pCurrent.value;
    const completedCredits = pCompleted.value;
    const targetCgpa = pTarget.value;
    const totalGraduationCredits = completedCredits + remainingCredits;

    if (remainingCredits <= 0) {
      return {
        valid: true,
        errors: [],
        status: 'no_remaining_credits',
        currentCgpa,
        completedCredits,
        targetCgpa,
        remainingCredits: 0,
        totalGraduationCredits,
        requiredGpa: null,
        progressRatio: targetCgpa > 0 ? Math.min(1, currentCgpa / targetCgpa) : 1,
        simulation: {
          hasSimulation: false,
          isFullSimulation: false,
          simulatedCount: 0,
          totalRemainingSemesters: remainingSemesters.length,
          simulatedCredits: 0,
          projectedCgpa: null,
          remainingUnfilledCredits: 0,
          requiredInUnfilled: null
        }
      };
    }

    const requiredGpa = ((targetCgpa * totalGraduationCredits) - (currentCgpa * completedCredits)) / remainingCredits;

    let status = 'achievable';
    if (requiredGpa <= 0) {
      status = 'already_achieved';
    } else if (requiredGpa > 10) {
      status = 'unreachable';
    }

    const hasSimulation = simulatedCount > 0 && simulatedCredits > 0;
    const isFullSimulation = simulatedCount === remainingSemesters.length && remainingSemesters.length > 0;
    const projectedCgpa = hasSimulation
      ? ((currentCgpa * completedCredits) + simulatedPoints) / (completedCredits + simulatedCredits)
      : null;

    const remainingUnfilledCredits = remainingCredits - simulatedCredits;
    const requiredInUnfilled = remainingUnfilledCredits > 0
      ? ((targetCgpa * totalGraduationCredits) - (currentCgpa * completedCredits) - simulatedPoints) / remainingUnfilledCredits
      : null;

    return {
      valid: true,
      errors: [],
      status,
      currentCgpa,
      completedCredits,
      targetCgpa,
      remainingCredits,
      totalGraduationCredits,
      requiredGpa,
      progressRatio: targetCgpa > 0 ? Math.max(0, Math.min(1, currentCgpa / targetCgpa)) : 1,
      simulation: {
        hasSimulation,
        isFullSimulation,
        simulatedCount,
        totalRemainingSemesters: remainingSemesters.length,
        simulatedCredits,
        simulatedPoints,
        projectedCgpa,
        remainingUnfilledCredits,
        requiredInUnfilled
      }
    };
  }

  function predictGrade(params) {
    const {
      internalMarks: rawInternal,
      targetTotalMarks: rawTarget,
      maxExternalMarks: rawMaxExt = 40
    } = params || {};

    const pInternal = parseStrictNumber(rawInternal);
    const pTarget = parseStrictNumber(rawTarget);
    const pMaxExt = parseStrictNumber(rawMaxExt);

    if (pInternal.empty || !Number.isFinite(pInternal.value) || pInternal.value < 0 || pInternal.value > 60) {
      return { valid: false, error: 'Please enter valid internal marks between 0 and 60.' };
    }
    if (pTarget.empty || !Number.isFinite(pTarget.value) || pTarget.value < 0 || pTarget.value > 100) {
      return { valid: false, error: 'Please select a valid target total mark (0–100).' };
    }
    if (pMaxExt.empty || !Number.isFinite(pMaxExt.value) || pMaxExt.value <= 0 || pMaxExt.value > 100) {
      return { valid: false, error: 'Maximum external marks must be between 1 and 100.' };
    }

    const internalMarks = pInternal.value;
    const targetTotalMarks = pTarget.value;
    const maxExternalMarks = pMaxExt.value;

    const exactRequired = targetTotalMarks - internalMarks;
    const requiredExternal = Math.ceil(exactRequired);
    const margin = maxExternalMarks - requiredExternal;

    let status = 'achievable';
    if (requiredExternal <= 0) {
      status = 'secured';
    } else if (requiredExternal > maxExternalMarks) {
      status = 'unreachable';
    }

    const thresholdMatch = GRADE_THRESHOLDS.find(t => t.minTotal === targetTotalMarks);

    return {
      valid: true,
      error: null,
      internalMarks,
      targetTotalMarks,
      targetGrade: thresholdMatch ? thresholdMatch.grade : `${targetTotalMarks}+`,
      targetLabel: thresholdMatch ? thresholdMatch.label : `${targetTotalMarks}+`,
      maxExternalMarks,
      exactRequired,
      requiredExternal,
      requiredEndSem75: (requiredExternal * (75 / 40)).toFixed(1),
      clampedRequiredExternal: Math.max(0, requiredExternal),
      margin,
      status
    };
  }

  function predictAllGrades(internalMarks, maxExternalMarks = 40) {
    return GRADE_THRESHOLDS.map(t =>
      predictGrade({
        internalMarks,
        targetTotalMarks: t.minTotal,
        maxExternalMarks
      })
    );
  }

  return {
    REGULATION,
    DEPARTMENTS,
    GRADE_POINTS,
    GRADE_ORDER,
    GRADE_DESCRIPTIONS,
    GRADE_THRESHOLDS,
    COURSE_DATA,
    getSemestersForDepartment,
    getSubjects,
    getDepartmentSemesterCredits,
    getDepartmentTotalCredits,
    calculateGpa,
    calculateCgpa,
    calculateTargetPlan,
    predictGrade,
    predictAllGrades
  };
}));
