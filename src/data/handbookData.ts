export interface ChapterSection {
  heading: string;
  items: { label?: string; text: string }[];
}

export interface HandbookChapter {
  id: string;
  num: string;
  title: string;
  summaryTitle: string;
  summary: string;
  sections: ChapterSection[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: { key: string; text: string }[];
  answer: string;
  explanation: string;
}

export const HANDBOOK_CHAPTERS: HandbookChapter[] = [
  {
    id: 'ch1',
    num: '01',
    title: 'Introduction to Curriculum Development',
    summaryTitle: 'Core Objective',
    summary:
      'Integrate theology, practical ministry skills, and pedagogical principles to create transformative educational experiences aligned with the mission of the Church.',
    sections: [
      {
        heading: '1.1 Importance at the Master’s Level',
        items: [
          {
            text: 'At the graduate level, curriculum development goes beyond basic course design. It creates robust, interdisciplinary programs fostering deep theological reflection, critical thinking, and practical application across pastoral leadership, missions, youth ministry, and theological education.',
          },
        ],
      },
      {
        heading: '1.2 Four Goals for Theological Education',
        items: [
          { label: 'Theological Depth & Critical Thinking', text: 'Engaging complex theological concepts, biblical texts, and ethical issues with discernment.' },
          { label: 'Practical Application', text: 'Bridging theory and practice in preaching, counseling, church administration, and leadership.' },
          { label: 'Contextual Relevance', text: 'Addressing the cultural, social, and historical realities of local and global mission fields.' },
          { label: 'Spiritual Formation', text: 'Shaping student character and deepening their relationship with God for faithful service.' },
        ],
      },
      {
        heading: '1.3 Core Principles & Key Elements',
        items: [
          { label: 'Principles', text: 'Learner-Centered Approach, Integration of Faith and Learning, Outcomes-Based Design, Interdisciplinary Approach, and Flexibility & Innovation.' },
          { label: 'Key Elements', text: 'Course Design (syllabi, objectives, readings), Course Sequence (foundational to specialized), Pedagogical Strategies (seminars, case studies, fieldwork), and Timely Assessment & Feedback.' },
        ],
      },
      {
        heading: '1.4 Technology, Challenges & Continuous Improvement',
        items: [
          { label: 'Technology', text: 'Online LMS platforms, multimedia resources, and virtual simulations expand global access and collaboration.' },
          { label: 'Challenges', text: 'Balancing academic rigor with practical ministry, maintaining cross-cultural sensitivity, and adapting to societal and digital shifts.' },
          { label: 'Evaluation', text: 'Ongoing course reviews, student/faculty surveys, and ministry performance assessments keep the curriculum responsive.' },
        ],
      },
    ],
  },
  {
    id: 'ch2',
    num: '02',
    title: 'Foundations of Curriculum Development',
    summaryTitle: 'Overview',
    summary:
      'A curriculum roadmap draws from nine foundational pillars — philosophical, psychological, sociological, theoretical, subject-matter, cultural, political, economic, and pedagogical.',
    sections: [
      {
        heading: '2.1 Philosophical Foundations',
        items: [
          { label: 'Perennialism', text: 'Timeless truths and classical texts forming enduring intellectual foundations.' },
          { label: 'Essentialism', text: 'Core body of essential knowledge and competencies every graduate must master.' },
          { label: 'Progressivism', text: 'Experiential learning, critical thinking, and real-world problem solving.' },
          { label: 'Reconstructionism', text: 'Addressing societal problems, justice, and community renewal through education.' },
          { label: 'Constructivism', text: 'Active knowledge building grounded in reflection, dialogue, and prior experience.' },
        ],
      },
      {
        heading: '2.2 Psychological Foundations',
        items: [
          { label: 'Piaget', text: 'Stages of cognitive development shaping how concepts are sequenced.' },
          { label: 'Vygotsky', text: 'Sociocultural theory and the Zone of Proximal Development (ZPD).' },
          { label: 'Gardner', text: 'Multiple Intelligences encouraging varied teaching and assessment formats.' },
          { label: 'Bloom’s Taxonomy', text: 'Progression from basic recall (remembering) to higher-order thinking (evaluating and creating).' },
        ],
      },
      {
        heading: '2.3 Curriculum Theories & Models',
        items: [
          { label: 'Tyler’s Objective Model', text: 'Identifies clear objectives, selects aligned learning experiences, organizes them, and evaluates effectiveness.' },
          { label: 'Taba’s Inductive Model', text: 'Begins inductively with learner and teacher needs before generalizing curriculum units.' },
          { label: 'Wheeler’s Spiral Model', text: 'Revisits core concepts repeatedly over time at increasing levels of complexity.' },
          { label: 'The Hidden Curriculum', text: 'Unspoken norms, values, cooperation, and attitudes modeled through the community environment.' },
        ],
      },
      {
        heading: '2.4 Sociological, Cultural, Political, Economic & Pedagogical',
        items: [
          { label: 'Sociological & Cultural', text: 'Social equity, cultural relevance, multicultural respect, and global awareness.' },
          { label: 'Political & Economic', text: 'Accreditation standards, accountability, ministry workforce needs, and resource allocation.' },
          { label: 'Pedagogical', text: 'Active learning, inquiry-based exploration, and differentiation for diverse learning styles.' },
        ],
      },
    ],
  },
  {
    id: 'ch3',
    num: '03',
    title: 'Key Principles of Curriculum Development',
    summaryTitle: 'Ten Core Guidelines',
    summary:
      'Ensuring every theological and ministry program remains relevant, coherent, inclusive, active, and spiritually transformative.',
    sections: [
      {
        heading: '3.1 Structural Principles (1–5)',
        items: [
          { label: '1. Relevance', text: 'Connects content directly to learners’ real-life ministry challenges, church needs, and global contexts.' },
          { label: '2. Coherence', text: 'Logical, sequential alignment across topics, skills, courses, and degree levels.' },
          { label: '3. Flexibility', text: 'Accommodates diverse learning styles, student abilities, and varied assessment methods.' },
          { label: '4. Continuity', text: 'Progressive, cumulative learning revisiting core truths at increasing complexity.' },
          { label: '5. Integration', text: 'Unifies biblical studies, theology, leadership, and practical ministry into a holistic worldview.' },
        ],
      },
      {
        heading: '3.2 Learner & Community Principles (6–10)',
        items: [
          { label: '6. Learner-Centeredness', text: 'Prioritizes critical reflection, problem solving, and research with faculty as facilitators.' },
          { label: '7. Inclusivity', text: 'Equitable access to materials and assessments across cultural and academic backgrounds.' },
          { label: '8. Active Learning', text: 'Hands-on case studies, discussions, practicums, and problem-solving tasks.' },
          { label: '9. Evaluation & Feedback', text: 'Ongoing formative and summative assessments paired with constructive guidance.' },
          { label: '10. Stakeholder Involvement', text: 'Collaboration with faculty, students, pastors, and community leaders.' },
        ],
      },
    ],
  },
  {
    id: 'ch4',
    num: '04',
    title: 'Curriculum Structure and Design',
    summaryTitle: 'Structural Blueprint',
    summary:
      'Organizing core and elective content, three-domain learning objectives, vertical/horizontal/spiral sequencing, and the 8-step curriculum design cycle.',
    sections: [
      {
        heading: '4.1 Key Components of Structure',
        items: [
          { label: 'Curriculum Content', text: 'Core foundational courses, specialized electives, and cross-disciplinary themes.' },
          { label: 'Learning Objectives', text: 'Cognitive (intellectual analysis), Affective (Christlike attitudes/values), and Psychomotor (practical ministry skills).' },
          { label: 'Sequencing', text: 'Vertical (year-to-year progression), Horizontal (cross-course alignment within a term), and Spiral (revisiting concepts at deeper graduate levels).' },
          { label: 'Instructional Strategies', text: 'Direct instruction, inquiry-based learning, project-based learning (PBL), and collaborative seminars.' },
        ],
      },
      {
        heading: '4.2 Eight Steps in the Curriculum Design Process',
        items: [
          { label: '1. Needs Assessment', text: 'Identify student, church, and community ministry needs.' },
          { label: '2. Setting Objectives & Outcomes', text: 'Define measurable knowledge, skill, and character outcomes.' },
          { label: '3. Choosing Content', text: 'Select and organize biblically sound, relevant subject matter.' },
          { label: '4. Developing Instructional Strategies', text: 'Plan interactive lectures, seminars, and practicums.' },
          { label: '5. Designing Assessment Methods', text: 'Build rubrics, exams, papers, and ministry evaluations.' },
          { label: '6. Selecting Resources & Materials', text: 'Curate textbooks, modules, and digital media.' },
          { label: '7. Implementation & Delivery', text: 'Deliver courses in classroom and online LMS environments.' },
          { label: '8. Evaluation & Revision', text: 'Continuously refine courses through stakeholder feedback.' },
        ],
      },
    ],
  },
  {
    id: 'ch5',
    num: '05',
    title: 'Course Design and Development',
    summaryTitle: 'Translating Vision into Syllabi',
    summary:
      'Applying SMART criteria, Backward Design (Understanding by Design), and the ADDIE model to build engaging graduate courses.',
    sections: [
      {
        heading: '5.1 Designing Individual Courses',
        items: [
          { label: 'Needs Analysis', text: 'Understand learners’ prior knowledge, goals, available technology, and institutional expectations.' },
          { label: 'SMART Objectives', text: 'Specific, Measurable, Achievable, Relevant, and Time-bound learning targets.' },
          { label: 'Weekly Modular Breakdown', text: 'Structure courses into 10–15 coherent weekly units with scriptural anchors and reflection prompts.' },
        ],
      },
      {
        heading: '5.2 Course Design Models',
        items: [
          { label: 'Backward Design (Wiggins & McTighe)', text: 'Start with desired ministry outcomes, determine acceptable evidence (assessments), then plan weekly learning experiences.' },
          { label: 'ADDIE Model', text: 'Systematic iterative phases: Analysis, Design, Development, Implementation, and Evaluation.' },
          { label: 'Constructivist Design', text: 'Facilitating active problem solving, exploration, and reflective synthesis.' },
        ],
      },
      {
        heading: '5.3 Essential Syllabus Components',
        items: [
          { text: 'Course code and description, measurable learning outcomes, required and recommended bibliography (including African/global voices), weekly schedule, grading scale, academic integrity policy, and spiritual formation expectations.' },
        ],
      },
    ],
  },
  {
    id: 'ch6',
    num: '06',
    title: 'Teaching and Learning Strategies',
    summaryTitle: 'Andragogy & Discipleship',
    summary:
      'Master’s students are adult, self-directed learners who thrive through collaborative inquiry, critical reflection, and learning communities.',
    sections: [
      {
        heading: '6.1 Active & Collaborative Graduate Strategies',
        items: [
          { label: 'Direct Instruction & Scaffolding', text: 'Clear structured explanations with temporary guidance gradually tapered toward mastery.' },
          { label: 'Inquiry & Problem-Based Learning', text: 'Complex, open-ended ministry scenarios solved through exegetical research and collaboration.' },
          { label: 'Flipped Classroom', text: 'Core content studied before class; live sessions dedicated to seminars, case studies, and debates.' },
          { label: 'Socratic Method', text: 'Open-ended questioning encouraging theological reasoning and charitable dialogue.' },
          { label: 'Experiential Learning', text: 'Learning by doing through church internships, preaching labs, and reflective journaling.' },
        ],
      },
      {
        heading: '6.2 Community & Digital Enhancement',
        items: [
          { text: 'Pair digital Bible tools, LMS forums, and virtual guest lectures with cohort prayer and theological reflection papers to deepen retention and discipleship.' },
        ],
      },
    ],
  },
  {
    id: 'ch7',
    num: '07',
    title: 'Assessment and Evaluation',
    summaryTitle: 'Measuring Transformation',
    summary:
      'Graduate assessment evaluates academic mastery, ministerial competence, ethical discernment, and spiritual maturity using valid, reliable, fair, and transparent methods.',
    sections: [
      {
        heading: '7.1 Types of Assessment',
        items: [
          { label: 'Formative Assessment', text: 'Ongoing feedback during learning (quizzes, forum posts, sermon drafts, peer review) to guide improvement early.' },
          { label: 'Summative Assessment', text: 'End-of-term evaluation of overall mastery (research papers, final exams, thesis defense, capstone projects).' },
          { label: 'Diagnostic & Dynamic Assessment', text: 'Pre-tests assessing readiness and Vygotsky-informed scaffolding evaluating growth potential.' },
          { label: 'Performance-Based Assessment', text: 'Authentic portfolios, live preaching presentations, and supervised counseling practicums.' },
        ],
      },
      {
        heading: '7.2 Principles & Evaluation Scope',
        items: [
          { label: 'Six Core Principles', text: 'Validity (content, construct, criterion), Reliability, Fairness, Transparency, Constructive Feedback, and Alignment with objectives.' },
          { label: 'Evaluation Levels', text: 'Curriculum evaluation, teacher evaluation, and long-term program/alumni impact evaluation.' },
        ],
      },
    ],
  },
  {
    id: 'ch8',
    num: '08',
    title: 'Contextual Considerations in Curriculum Development',
    summaryTitle: 'Rooted in Truth, Reaching the World',
    summary:
      'Preparing leaders who understand the times (1 Chronicles 12:32) and communicate the unchanging gospel across diverse cultural, social, and global contexts.',
    sections: [
      {
        heading: '8.1 Local & Global Contexts',
        items: [
          { label: 'Cultural & Linguistic Context', text: 'Honoring students’ languages (English, Amharic, Afaan Oromoo, and more), traditions, and histories.' },
          { label: 'Social & Economic Context', text: 'Addressing poverty, peacemaking, equity, access to technology, and marginalized populations.' },
          { label: 'Political, Legal & Educational Context', text: 'Complying with accreditation frameworks, academic ethics, and institutional vision.' },
          { label: 'Global Ministry Readiness', text: 'Preparing students to contextualize ministry without compromising biblical orthodoxy.' },
        ],
      },
    ],
  },
  {
    id: 'ch9',
    num: '09',
    title: 'The Role of Technology in Curriculum Development',
    summaryTitle: 'Digital Campus Architecture',
    summary:
      'Leveraging online and hybrid models, digital libraries, and adaptive platforms to make high-quality theological education accessible anywhere in the world.',
    sections: [
      {
        heading: '9.1 Online & Hybrid Delivery Models',
        items: [
          { label: 'Synchronous Learning', text: 'Live seminars, interactive Q&A, and cohort fellowship across locations.' },
          { label: 'Asynchronous Learning', text: 'Recorded lectures, structured handbook modules, and self-paced quizzes for bi-vocational pastors.' },
          { label: 'Hybrid / Blended Learning', text: 'Combining flexible digital coursework with intensive on-campus residencies and local mentorship.' },
        ],
      },
      {
        heading: '9.2 Access, Personalization & Accessibility',
        items: [
          { label: 'Digital Libraries & OERs', text: 'Expanding scholarly resources beyond physical textbook limits.' },
          { label: 'Assistive Technologies', text: 'Screen readers, captioning, and differentiated media ensuring inclusive access for all learners.' },
          { label: 'Lifelong Learning & Faculty Support', text: 'Streamlining grading, analytics, and ongoing faculty development.' },
        ],
      },
    ],
  },
  {
    id: 'ch10',
    num: '10',
    title: 'Spiritual Formation in the Curriculum',
    summaryTitle: 'Head, Heart, and Hands',
    summary:
      'Academic rigor without spiritual vitality falls short of Christlike ministry. IBC integrates prayer, worship, character ethics, and mentorship into every program.',
    sections: [
      {
        heading: '10.1 Three Integrated Dimensions',
        items: [
          { label: 'Head (Theology)', text: 'Sound biblical knowledge, critical discernment, and faithful interpretation.' },
          { label: 'Heart (Character & Prayer)', text: 'Humility, integrity, compassion, devotion, retreats, and emotional well-being.' },
          { label: 'Hands (Ministry Service)', text: 'Service-learning, community engagement, ethical decision-making, and local church outreach.' },
        ],
      },
      {
        heading: '10.2 Mentorship & Ethical Accountability',
        items: [
          { text: 'Pair graduate students with seasoned faculty advisors or local pastors for spiritual accountability, vocational guidance, and growth in ministerial integrity.' },
        ],
      },
    ],
  },
  {
    id: 'ch11',
    num: '11',
    title: 'Curriculum Implementation and Delivery',
    summaryTitle: 'From Paper to Practice',
    summary:
      'Translating planned objectives into dynamic classroom and digital learning experiences through prepared faculty, resources, and pacing.',
    sections: [
      {
        heading: '11.1 Readiness & Learning Environment',
        items: [
          { label: 'Faculty Readiness', text: 'Ongoing professional development in adult pedagogy, rubric grading, and online facilitation.' },
          { label: 'Resources & Atmosphere', text: 'Accessible digital materials paired with welcoming, respectful spaces encouraging open inquiry.' },
          { label: 'Pacing & Differentiation', text: 'Flexible scheduling adapting content, process, and product to diverse student readiness.' },
        ],
      },
      {
        heading: '11.2 Overcoming Implementation Barriers',
        items: [
          { text: 'Address resource limits, linguistic barriers, and time constraints through open educational resources, multilingual scaffolding, clear communication, and active church connections.' },
        ],
      },
    ],
  },
  {
    id: 'ch12',
    num: '12',
    title: 'Continuous Improvement and Curriculum Evaluation',
    summaryTitle: 'Quality Assurance Loop',
    summary:
      'Systematic monitoring, stakeholder feedback, and annual curriculum reviews keep IBC programs rigorous, relevant, and aligned with desired outcomes.',
    sections: [
      {
        heading: '12.1 Evaluation Types & Tools',
        items: [
          { label: 'Formative, Summative, Diagnostic & Impact', text: 'Tracking both immediate learning outcomes and long-term alumni ministry impact.' },
          { label: 'Evidence Sources', text: 'Surveys, student performance analytics, classroom observations, focus groups, and curriculum mapping.' },
        ],
      },
      {
        heading: '12.2 Improvement Drivers',
        items: [
          { text: 'Refining bibliographies, integrating emerging technologies, addressing contemporary ministry needs, and maintaining accountability to church and academic stakeholders.' },
        ],
      },
    ],
  },
  {
    id: 'ch13',
    num: '13',
    title: 'Challenges in Theological Curriculum Development',
    summaryTitle: 'Navigating Key Tensions',
    summary:
      'Practical strategies for balancing tradition with innovation, academic depth with ministry skills, diverse traditions, and resource constraints.',
    sections: [
      {
        heading: '13.1 Strategic Responses to Common Challenges',
        items: [
          { label: 'Tradition vs. Innovation', text: 'Stay anchored in biblical orthodoxy while welcoming effective pedagogy and digital tools.' },
          { label: 'Diverse Student Backgrounds', text: 'Provide foundational bridging courses alongside advanced graduate seminars.' },
          { label: 'Rigor vs. Practicality', text: 'Require every theoretical course to include a concrete ministry application project or sermon plan.' },
          { label: 'Resource Constraints', text: 'Collaborate across theological networks, open-access journals, and modular online delivery.' },
          { label: 'Digital-Age Mentorship', text: 'Combine online reach with intentional in-person or local-church mentorship.' },
        ],
      },
    ],
  },
  {
    id: 'ch14',
    num: '14',
    title: 'Case Studies in Curriculum Development',
    summaryTitle: 'Proven Models in Action',
    summary:
      'Learning from successful Master’s-level ministry programs and multilingual modular delivery designs.',
    sections: [
      {
        heading: '14.1 Competency-Based MDiv Model',
        items: [
          { text: 'Integrates classroom theology with a supervised church residency where students are assessed directly on preaching, pastoral care, and leadership competencies.' },
        ],
      },
      {
        heading: '14.2 Multilingual Modular LMS Model',
        items: [
          { text: 'Delivers standardized 10-week digital modules across English, Amharic, and Afaan Oromoo, enabling rural and urban pastors to earn theological degrees without leaving their congregations.' },
        ],
      },
      {
        heading: '14.3 Key Lessons Learned',
        items: [
          { text: 'Programs flourish when local church pastors co-mentor students, course loads honor bi-vocational schedules, and spiritual formation is explicitly integrated and assessed.' },
        ],
      },
    ],
  },
  {
    id: 'ch15',
    num: '15',
    title: 'Conclusion & Future Direction',
    summaryTitle: 'Preparing Leaders for the Church and the World',
    summary:
      'Curriculum development is an ongoing, transformative commitment to raising faithful servant-leaders like the sons of Issachar (1 Chronicles 12:32).',
    sections: [
      {
        heading: '15.1 Key Takeaways',
        items: [
          { label: 'Holistic Alignment', text: 'Unite biblical authority, rigorous scholarship, practical ministry skills, and spiritual formation.' },
          { label: 'Stakeholder Partnership', text: 'Engage faculty, students, pastors, and communities continuously.' },
          { label: 'Future Outlook', text: 'Theological education is increasingly global, digital, multilingual, and practice-oriented — remaining agile while rooted in timeless biblical truth.' },
          { label: 'Final Charge', text: 'Like the sons of Issachar who understood the times and knew what Israel should do, IBC’s curriculum exists to advance Christ’s Kingdom in every generation.' },
        ],
      },
    ],
  },
];

export const HANDBOOK_APPENDICES: ChapterSection[] = [
  {
    heading: 'Appendix A · Sample Graduate Course Syllabus Template',
    items: [
      { label: 'Course Code & Title', text: 'BTST501 – Advanced Systematic Theology (3 Credits)' },
      { label: 'Course Description', text: 'Explores major Christian doctrines with biblical exegesis and pastoral application.' },
      { label: 'Learning Outcomes', text: '(1) Articulate core doctrines biblically; (2) Critique contemporary theological trends; (3) Apply doctrine to preaching and pastoral counseling.' },
      { label: 'Grading Breakdown', text: 'Weekly Forum & Reading Reflections (20%), Exegetical Research Paper (35%), Ministry Application Case Study (20%), Final Exam (25%).' },
    ],
  },
  {
    heading: 'Appendix B · Curriculum Development Checklist',
    items: [
      { text: 'Aligned with IBC Mission, Vision, and 10 Statements of Faith.' },
      { text: 'Measurable Cognitive, Affective, and Psychomotor outcomes defined.' },
      { text: 'Logical prerequisite and course sequence verified.' },
      { text: 'Diverse, accessible readings and LMS materials uploaded.' },
      { text: 'Formative and summative rubrics attached to the syllabus.' },
    ],
  },
  {
    heading: 'Appendix C · Graduate Assessment Rubric Sample (100 pts)',
    items: [
      { label: 'Biblical & Theological Accuracy (25 pts)', text: 'Demonstrates faithful exegesis and doctrinal clarity.' },
      { label: 'Critical Thinking & Depth of Research (25 pts)', text: 'Engages primary texts and diverse scholarly perspectives thoughtfully.' },
      { label: 'Practical Ministry & Contextual Application (25 pts)', text: 'Connects theory directly to real church and community contexts.' },
      { label: 'Academic Writing & Citation Integrity (25 pts)', text: 'Clear structure, scholarly tone, and accurate references.' },
    ],
  },
  {
    heading: 'Appendix D & E · Further Reading & Glossary of Terms',
    items: [
      { label: 'Andragogy', text: 'Principles and methods of teaching adult, self-directed learners.' },
      { label: 'Backward Design', text: 'Instructional planning that begins with desired outcomes and assessments before weekly activities.' },
      { label: 'Formative Assessment', text: 'Ongoing feedback during learning to help students improve before final grading.' },
      { label: 'Summative Assessment', text: 'Final evaluation measuring overall mastery at the end of a unit or course.' },
      { label: 'Spiral Curriculum', text: 'Revisiting core concepts repeatedly across levels at increasing depth and complexity.' },
    ],
  },
];

export const HANDBOOK_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'Which curriculum model begins inductively with the specific needs and experiences of learners?',
    options: [
      { key: 'a', text: 'Ralph Tyler’s Objective Model' },
      { key: 'b', text: 'Hilda Taba’s Inductive Model' },
      { key: 'c', text: 'Perennialist Model' },
    ],
    answer: 'b',
    explanation: 'Hilda Taba’s inductive model starts from learner and teacher needs before building broader curriculum frameworks.',
  },
  {
    id: 'q2',
    question: 'In Chapter 5, which approach starts with desired ministry outcomes before planning weekly activities?',
    options: [
      { key: 'a', text: 'Backward Design Approach' },
      { key: 'b', text: 'Hidden Curriculum Approach' },
      { key: 'c', text: 'Diagnostic Testing' },
    ],
    answer: 'a',
    explanation: 'Backward Design (Wiggins & McTighe) identifies desired results first, then assessments, then learning experiences.',
  },
  {
    id: 'q3',
    question: 'Which assessment type provides ongoing feedback during the learning process before final grades?',
    options: [
      { key: 'a', text: 'Summative Assessment' },
      { key: 'b', text: 'Formative Assessment' },
      { key: 'c', text: 'Placement Exam' },
    ],
    answer: 'b',
    explanation: 'Formative assessments (quizzes, reflections, drafts) guide improvement while a course is still in progress.',
  },
  {
    id: 'q4',
    question: 'According to Chapter 10, what three dimensions must spiritual formation integrate?',
    options: [
      { key: 'a', text: 'Head (theology), Heart (character/prayer), and Hands (ministry service)' },
      { key: 'b', text: 'Tuition, Accreditation, and Buildings' },
      { key: 'c', text: 'Lectures, Textbooks, and Exams only' },
    ],
    answer: 'a',
    explanation: 'Holistic spiritual formation unites intellectual depth, Christlike character, and faithful ministry practice.',
  },
];
