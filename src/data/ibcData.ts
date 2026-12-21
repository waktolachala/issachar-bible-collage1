export type Lang = 'en' | 'am' | 'om';

export type ViewId = 'home' | 'programs' | 'classroom' | 'library' | 'dashboard' | 'cpanel';

export interface TrilingualText {
  en: string;
  am: string;
  om: string;
}

export interface CourseItem {
  code: string;
  title: TrilingualText;
  program: 'certificate' | 'diploma' | 'degree' | 'mdiv' | 'counseling' | 'missiology' | 'leadership' | 'biblical';
  groupLabel: TrilingualText;
  credits?: number;
  semester?: string;
}

export interface ProgramOverview {
  id: string;
  abbr: string;
  level: 'Certificate' | 'Diploma' | 'Undergraduate' | 'Graduate';
  name: string;
  duration: string;
  description: string;
  highlights: string[];
}

export interface LibraryResource {
  id: string;
  title: string;
  category: 'Scripture & Exegesis' | 'Theology & Doctrine' | 'Ministry & Leadership' | 'Counseling & Care' | 'Curriculum Design';
  author: string;
  format: string;
  description: string;
  linkedView?: ViewId;
}

export const IBC_CONTACT = {
  phone1: '+251 917 089 715',
  phone1Href: 'tel:+251917089715',
  phone2: '+251 956 572 400',
  phone2Href: 'tel:+251956572400',
  phone3: '+251 921 295 411',
  phone3Href: 'tel:+251921295411',
  whatsapp: '+251 956 572 400',
  whatsappUrl:
    'https://wa.me/251956572400?text=Hello%20Issachar%20Bible%20College%20Admissions',
  telegram: '+251 956 572 400',
  telegramUrl: 'https://t.me/+251956572400',
  email: 'biblecollegeissachor@gmail.com',
  tiktok: '@issachorbiblecollegeoffical',
  tiktokUrl: 'https://www.tiktok.com/@issachorbiblecollegeoffical',
  facebook: 'Issachor Bible College',
  facebookUrl: 'https://www.facebook.com',
  location: 'Ethiopia (Global Online & On-Campus)',
};

export interface CountryCodeOption {
  code: string;
  label: string;
}

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: '+251', label: 'ET (+251)' },
  { code: '+254', label: 'KE (+254)' },
  { code: '+256', label: 'UG (+256)' },
  { code: '+255', label: 'TZ (+255)' },
  { code: '+252', label: 'SO (+252)' },
  { code: '+291', label: 'ER (+291)' },
  { code: '+249', label: 'SD (+249)' },
  { code: '+27', label: 'ZA (+27)' },
  { code: '+234', label: 'NG (+234)' },
  { code: '+233', label: 'GH (+233)' },
  { code: '+1', label: 'US/CA (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+49', label: 'DE (+49)' },
  { code: '+46', label: 'SE (+46)' },
  { code: '+47', label: 'NO (+47)' },
  { code: '+33', label: 'FR (+33)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+966', label: 'SA (+966)' },
  { code: '+91', label: 'IN (+91)' },
  { code: '+61', label: 'AU (+61)' },
];

export function parsePhoneWithCode(raw: string): { code: string; local: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { code: '+251', local: '' };
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const item of sorted) {
    if (trimmed.startsWith(item.code)) {
      return {
        code: item.code,
        local: trimmed.slice(item.code.length).trim(),
      };
    }
  }
  if (trimmed.startsWith('0')) {
    return { code: '+251', local: trimmed.slice(1).trim() };
  }
  return { code: '+251', local: trimmed };
}

export function formatIntlPhone(code: string, local: string): string {
  const cleanLocal = local.trim().replace(/^0+/, '');
  if (!cleanLocal) return '';
  return `${code} ${cleanLocal}`.slice(0, 40);
}

export const UI_STRINGS: Record<Lang, Record<string, string>> = {
  en: {
    collegeName: 'Issachar Bible College',
    collegeAm: 'ይሳኮር ባይብል ኮሌጅ',
    navHome: 'Home',
    navPrograms: 'Programs',
    navClassroom: 'E-Learning',
    navLibrary: 'Library',
    navDashboard: 'Dashboard',
    applyNow: 'Apply Now',
    signIn: 'Sign In',
    exploreCourses: 'Explore Catalog',
    openHandbook: 'Open 15-Ch. Handbook',
    openDashboard: 'Open Dashboard',
    heroKicker: '1 Chronicles 12:32 · Matthew 28:19–20',
    heroTitle: 'Equipping the Called for Kingdom Impact',
    heroSubtitle:
      'Christ-centered theological education, spiritual formation, and practical ministry training across Certificate, Diploma, Bachelor, and Master’s programs — online and on-campus in English, አማርኛ, and Afaan Oromoo.',
    aboutTitle: 'About Issachar Bible College',
    aboutLead:
      'Inspired by the biblical figure of Issachar, who “understood the times and knew what Israel should do” (1 Chronicles 12:32), IBC raises leaders who are spiritually mature, biblically grounded, and culturally aware.',
    missionTitle: 'Our Mission',
    missionBody:
      'Provide high-quality theological education, spiritual formation, and practical ministry training, empowering students to serve in church, community, and global mission leadership to fulfill Matthew 28:19–20.',
    visionTitle: 'Our Vision',
    visionBody:
      'A generation of believers grounded in Scripture, committed to the Great Commission, and equipped to impact the world for Christ.',
    purposeTitle: 'Our Purpose',
    purposeBody:
      'Equip ministers and believers to reach all nations with sound doctrine through theological, systematic, and practical biblical teachings.',
    valuesTitle: 'Five Core Values',
    whyChooseTitle: 'Why Choose IBC',
    faithTitle: 'Ten Statements of Faith',
    mottosTitle: 'Five Guiding Mottos',
    admissionsTitle: 'Admissions & Online Learning',
    contactTitle: 'Connect with Admissions',
    catalogTitle: 'Academic Programs & Complete Course Catalog',
    catalogSubtitle:
      'Browse and search Certificate, 4-Year Diploma, Bachelor of Theology (48 courses), and all Master’s departmental curricula. Save any course directly to your student dashboard.',
    searchPlaceholder: 'Search by course code or title (e.g. BSOT001, CCC 601, Hermeneutics)...',
  },
  am: {
    collegeName: 'ይሳኮር ባይብል ኮሌጅ',
    collegeAm: 'Issachar Bible College',
    navHome: 'ዋና ገጽ',
    navPrograms: 'ፕሮግራሞች',
    navClassroom: 'መርሃ-ትምህርት',
    navLibrary: 'ቤተ-መጻሕፍት',
    navDashboard: 'ዳሽቦርድ',
    applyNow: 'አሁኑኑ ይመዝገቡ',
    signIn: 'ግባ',
    exploreCourses: 'ኮርሶችን ይመልከቱ',
    openHandbook: '15-ምዕራፍ መመሪያ',
    openDashboard: 'ዳሽቦርድ ክፈት',
    heroKicker: '1ኛ ዜና መዋዕል 12:32 · ማቴዎስ 28:19–20',
    heroTitle: 'የተጠሩትን ለመንግሥቱ ተፅዕኖ ማስታጠቅ',
    heroSubtitle:
      'በክርስቶስ ላይ የተመሠረተ ጥራት ያለው የስነ-መለኮት ትምህርት፣ መንፈሳዊ ቅርጽ እና ተግባራዊ የአገልግሎት ስልጠና በሰርተፍኬት፣ ዲፕሎማ፣ ዲግሪ እና ማስተርስ ፕሮግራሞች — በእንግሊዝኛ፣ አማርኛ እና አፋን ኦሮሞ።',
    aboutTitle: 'ስለ ይሳኮር ባይብል ኮሌጅ (IBC)',
    aboutLead:
      '“ዘመኑን የሚያውቅና እስራኤል ምን ማድረግ እንዳለበት የሚገነዘብ” በሆነው በይሳኮር (1ኛ ዜና መዋዕል 12:32) መነሻነት፣ መንፈሳዊ ብስለትና ባህላዊ ግንዛቤ ያላቸው መሪዎችን ማፍራት።',
    missionTitle: 'ተልዕኮአችን',
    missionBody:
      'ጥራት ያለው የስነ-መለኮት ትምህርት፣ መንፈሳዊ ቅርጽ እና ተግባራዊ የአገልግሎት ስልጠና በመስጠት ተማሪዎች በማቴዎስ 28:19–20 መሠረት ታላቁን ተልዕኮ እንዲፈጽሙ ማስታጠቅ።',
    visionTitle: 'ራዕያችን',
    visionBody:
      'በቅዱሳት መጻሕፍት ላይ የተመሠረተ፣ ለታላቁ ተልዕኮ ቁርጠኛ የሆነና ዓለምን ለክርስቶስ የሚለውጥ የአማኞች ትውልድ ማየት።',
    purposeTitle: 'ዓላማችን',
    purposeBody:
      'አገልጋዮችንና አማኞችን በጤናማ ትምህርተ-ሃይማኖት፣ በስልታዊና በተግባራዊ ስነ-መለኮት ወደ አሕዛብ ሁሉ እንዲደርሱ ማስታጠቅ።',
    valuesTitle: 'አምስት መሠረታዊ እሴቶች',
    whyChooseTitle: 'ለምን ይሳኮር ባይብል ኮሌጅ?',
    faithTitle: 'አስር የእምነት መግለጫዎች',
    mottosTitle: 'አምስት መሪ ቃላት',
    admissionsTitle: 'ምዝገባ እና የኦንላይን ትምህርት',
    contactTitle: 'የምዝገባ ቢሮን ያግኙ',
    catalogTitle: 'የትምህርት ፕሮግራሞች እና ሙሉ የኮርሶች ዝርዝር',
    catalogSubtitle:
      'የሰርተፍኬት፣ የ4-ዓመት ዲፕሎማ፣ የባችለር ዲግሪ (48 ኮርሶች) እና የማስተርስ ኮርሶችን በሙሉ ይፈልጉ እና ወደ ዳሽቦርድዎ ያስቀምጡ።',
    searchPlaceholder: 'በኮርስ ኮድ ወይም ስም ይፈልጉ (ለምሳሌ BSOT001, CCC 601)...',
  },
  om: {
    collegeName: 'Koolleejjii Macaafa Qulqulluu Yisaakoor',
    collegeAm: 'ይሳኮር ባይብል ኮሌጅ',
    navHome: 'Fuula Duraa',
    navPrograms: 'Sagantaalee',
    navClassroom: 'Sirna Barnootaa',
    navLibrary: 'Mana Kitaabaa',
    navDashboard: 'Daashboordii',
    applyNow: 'Amma Galmaa’aa',
    signIn: 'Seeni',
    exploreCourses: 'Koorsiiwwan Ilaalaa',
    openHandbook: 'Qajeelfama Boq. 15',
    openDashboard: 'Daashboordii Bani',
    heroKicker: '1 Seenaa Baraa 12:32 · Maatewos 28:19–20',
    heroTitle: 'Warra Waamaman Dhiibbaa Mootummaa Waaqaatiif Hidhachiisuu',
    heroSubtitle:
      'Barumsa ti’ooloojii Kiristoos irratti hundaa’e, bocamuu hafuuraa fi leenjii tajaajila qabatamaa sagantaalee Waraqaa Ragaa, Dippiloomaa, Digirii fi Maastarsii — Afaan Ingilizii, Amaariffaa fi Afaan Oromootiin.',
    aboutTitle: 'Waa’ee Koolleejjii Macaafa Qulqulluu Yisaakoor',
    aboutLead:
      'Yisaakoor isa “bara beekee wanta Israa’el gochuu qabu hubate” (1 Seenaa Baraa 12:32) irraa ka’uudhaan geggeessitoota hafuuraan bilchaatan fi aadaa hubatan kaasuu.',
    missionTitle: 'Ergama Keenya',
    missionBody:
      'Barumsa ti’ooloojii qulqullina qabu, bocamuu hafuuraa fi leenjii tajaajila qabatamaa kennuudhaan, akka Maatewos 28:19–20tti Ergama Guddicha raawwachuuf barattoota humneessuu.',
    visionTitle: 'Mul’ata Keenya',
    visionBody:
      'Dhaloota amantootaa Macaafa Qulqulluu irratti hundaa’e, Ergama Guddichaaf kutate, fi addunyaa Kiristoosiif jijjiiru arguu.',
    purposeTitle: 'Kaayyoo Keenya',
    purposeBody:
      'Tajaajiltootaa fi amantoota barsiisa sirrii, ti’ooloojii sirnaawaa fi qabatamaa ta’een saboota hundumaa bira akka ga’an hidhachiisuu.',
    valuesTitle: 'Duudhaalee Bu’uuraa Shan',
    whyChooseTitle: 'Maaliif IBC Filattu?',
    faithTitle: 'Ibsa Amantaa Kudhan',
    mottosTitle: 'Dhaadannoowwan Shan',
    admissionsTitle: 'Galmee fi Barumsa Online',
    contactTitle: 'Waajjira Galmee Nu Qunnamaa',
    catalogTitle: 'Sagantaalee Barnootaa fi Tarree Koorsiiwwanii',
    catalogSubtitle:
      'Koorsiiwwan Waraqaa Ragaa, Dippiloomaa (Waggaa 1–4), Digirii (48) fi Maastarsii hundumaa barbaadaa fi gara daashboordii keessaniitti ol kaa’adhaa.',
    searchPlaceholder: 'Koodii ykn maqaa koorsiitiin barbaadi (fkn BSOT001, CCC 601)...',
  },
};

export const CORE_VALUES = [
  {
    title: { en: 'Biblical Authority', am: 'የመጽሐፍ ቅዱስ ስልጣን', om: 'Aangoo Macaafa Qulqulluu' },
    desc: 'The Bible is the inspired, inerrant Word of God and the foundation of all teaching and practice.',
  },
  {
    title: { en: 'Spiritual Formation', am: 'መንፈሳዊ ቅርጽ', om: 'Bocamuu Hafuuraa' },
    desc: 'Nurturing not only intellectual growth but also spiritual maturity, prayer, devotion, and service.',
  },
  {
    title: { en: 'Holistic Education', am: 'ሁለንተናዊ ትምህርት', om: 'Barumsa Waliigalaa' },
    desc: 'Blending academic rigor with practical ministry so graduates are prepared for real-world challenges.',
  },
  {
    title: { en: 'Global Perspective', am: 'ዓለም አቀፋዊ እይታ', om: 'Ilaalcha Addunyaalessaa' },
    desc: 'Equipping students for global missions with cross-cultural understanding and gospel relevance.',
  },
  {
    title: { en: 'Servant Leadership', am: 'የአገልጋይነት አመራር', om: 'Geggeessummaa Tajaajiltummaa' },
    desc: 'Emphasizing humility, service, and Christlike leadership in every sphere of life and ministry.',
  },
];

export const WHY_CHOOSE_IBC = [
  {
    title: 'Biblically Grounded Education',
    desc: 'Strong emphasis on interpreting and applying Scripture faithfully in all areas of life.',
  },
  {
    title: 'Experienced Faculty & Mentors',
    desc: 'Seasoned scholars, theologians, and active ministry practitioners committed to mentoring.',
  },
  {
    title: 'Flexible Learning Pathways',
    desc: 'Online and on-campus study options supporting bi-vocational leaders locally and globally.',
  },
  {
    title: 'Commitment to Global Missions',
    desc: 'Preparing graduates for church planting, evangelism, and holistic community transformation.',
  },
  {
    title: 'Supportive Community Life',
    desc: 'Chapel services, cohort fellowship, accountability, and supervised ministry internships.',
  },
];

export const FAITH_STATEMENTS = [
  {
    num: 1,
    title: 'The Authority of Scripture',
    refs: '2 Timothy 3:16–17; 2 Peter 1:20–21',
    body: 'We believe that the Bible, consisting of the Old and New Testaments, is the inspired, inerrant, and authoritative Word of God. It is the ultimate source of truth for all matters of doctrine, faith, and practice.',
  },
  {
    num: 2,
    title: 'The Nature of God',
    refs: 'Matthew 28:19; John 1:1–14; Genesis 1:1; Isaiah 6:3',
    body: 'We believe in one eternal God, who exists in three persons: Father, Son, and Holy Spirit. God is the Creator and Sustainer of all things, sovereign over the universe, and revealed in the person of Jesus Christ.',
  },
  {
    num: 3,
    title: 'The Person and Work of Jesus Christ',
    refs: 'John 14:6; Romans 5:8; 1 Corinthians 15:3–4; Acts 1:11',
    body: 'We believe that Jesus Christ is the eternal Son of God, fully God and fully man, born of the Virgin Mary, who lived a sinless life, died on the cross for the forgiveness of sins, rose bodily, and will literally return to judge the living and the dead.',
  },
  {
    num: 4,
    title: 'Salvation by Grace Through Faith',
    refs: 'Ephesians 2:8–9; John 3:16; Titus 3:5',
    body: 'We believe that salvation is a gift of God’s grace and cannot be earned by human effort or merit. It is received by faith alone in Jesus Christ as Savior and Lord, bringing forgiveness, reconciliation, and eternal life.',
  },
  {
    num: 5,
    title: 'The Work of the Holy Spirit',
    refs: 'John 16:8; Romans 8:9–11; 1 Corinthians 12:4–11',
    body: 'We believe in the active work of the Holy Spirit in the world today, convicting individuals of sin, regenerating and indwelling believers, gifting them for ministry, and empowering godly living and holiness.',
  },
  {
    num: 6,
    title: 'The Church',
    refs: 'Matthew 28:18–20; Acts 2:42–47; Ephesians 4:11–13',
    body: 'We believe in the universal Church composed of all believers in Jesus Christ, and in the local church as the primary means for worship, fellowship, discipleship, equipping, and gospel outreach.',
  },
  {
    num: 7,
    title: 'Christian Living',
    refs: 'Romans 12:1–2; Galatians 5:22–23; Matthew 5:16',
    body: 'We believe every believer is called to holiness, obedience, love, humility, forgiveness, and service empowered by the Holy Spirit — witnessing through social justice, mercy, and evangelism.',
  },
  {
    num: 8,
    title: 'The Second Coming of Christ',
    refs: 'Matthew 24:30–31; Revelation 21:1–4; 1 Thessalonians 4:16–17',
    body: 'We believe in the bodily return of Jesus Christ at the end of time to establish His eternal Kingdom, judge the living and the dead, and bring the new heaven and new earth.',
  },
  {
    num: 9,
    title: 'The Great Commission',
    refs: 'Matthew 28:18–20; Acts 1:8',
    body: 'We believe the mission of the Church is to proclaim the gospel of Jesus Christ to all people, make disciples of all nations, and baptize them in the name of the Father, Son, and Holy Spirit.',
  },
  {
    num: 10,
    title: 'The Importance of Spiritual Growth',
    refs: '2 Peter 3:18; Colossians 3:16–17; Philippians 3:12–14',
    body: 'We affirm that growth in Christlikeness through regular prayer, Scripture study, worship, fellowship, and ministry service is a lifelong process aided by the Holy Spirit.',
  },
];

export const GUIDING_MOTTOS = [
  {
    num: 1,
    motto: 'Equipping the Called for Kingdom Impact',
    desc: 'Preparing students called by God to make a lasting impact in their communities and beyond for God’s Kingdom.',
  },
  {
    num: 2,
    motto: 'Faithful to the Word, Committed to the Work',
    desc: 'Upholding the authority of Scripture and living out the gospel with faithfulness, integrity, and action.',
  },
  {
    num: 3,
    motto: 'Deepening Knowledge, Transforming Lives',
    desc: 'Fostering both academic excellence and spiritual transformation to equip effective leaders in church and society.',
  },
  {
    num: 4,
    motto: 'Serving Christ Through Learning and Leadership',
    desc: 'Cultivating knowledgeable, servant-hearted leaders who embody Christ’s example of humility.',
  },
  {
    num: 5,
    motto: 'Rooted in Truth, Reaching the World',
    desc: 'Grounding students in biblical truth while reaching out with the hope of the gospel to the nations.',
  },
];

export const ADMISSIONS_STEPS = [
  { step: '01', title: 'Submit Application', desc: 'Complete the online admission form with your preferred program and language.' },
  { step: '02', title: 'Counselor Follow-Up', desc: 'An IBC Admissions Counselor contacts you within 24 hours by phone or email.' },
  { step: '03', title: 'Letter of Admission', desc: 'Receive your official admission letter and onboarding instructions.' },
  { step: '04', title: 'Campus Portal Access', desc: 'Activate your unified Dashboard, Online Classroom, and Digital Library accounts.' },
  { step: '05', title: 'Begin Coursework', desc: 'Start your structured online or on-campus theological training immediately.' },
];

export const FAQ_ITEMS = [
  {
    q: 'What are the criteria and documents required to join Issachar Bible College?',
    a: 'Applicants can begin at the Certificate or Diploma level and progress to Bachelor’s and Master’s degrees. You need a completed official application form, a recommendation letter from a local church pastor, a valid National ID / Kebele ID / Passport copy, and a smartphone or computer with internet access for online modules.',
  },
  {
    q: 'How does the Online Classroom teaching-learning process work?',
    a: 'Each 10-week online module in the Classroom portal combines: (1) Course Syllabus, (2) Course Book or Handbook Module, (3) Weekly Video Lessons, (4) PowerPoint Study Slides, (5) Quizzes & Forum Discussions, and (6) Online Final Exam.',
  },
  {
    q: 'Which study languages are supported?',
    a: 'Core navigation and course catalogs are available directly in English, አማርኛ (Amharic), and Afaan Oromoo. Our 24/7 academic assistant also responds fluently in Tigrinya, Somali, French, Arabic, Spanish, Swahili, and other languages.',
  },
  {
    q: 'How is the Certificate Program structured?',
    a: 'The Certificate in Biblical & Ministry Training spans 6 months to 1 year (30 credit hours) across four core modules: Old & New Testament Survey, Systematic & Practical Theology, Spiritual Formation & Servant Leadership, and Evangelism & The Great Commission (Matthew 28:19–20).',
  },
];

export const PROGRAMS_OVERVIEW: ProgramOverview[] = [
  {
    id: 'certificate',
    abbr: 'CERT',
    level: 'Certificate',
    name: 'Certificate in Biblical & Ministry Training',
    duration: '6 Months – 1 Year · 30 Credits',
    description: 'Short-term foundational theological training equipping believers with core Scripture knowledge and practical ministry skills.',
    highlights: ['Old & New Testament Survey', 'Systematic & Practical Theology', 'Spiritual Formation & Servant Leadership', 'Evangelism & Great Commission'],
  },
  {
    id: 'diploma',
    abbr: 'DIP',
    level: 'Diploma',
    name: 'Diploma in Theology (Years 1–4)',
    duration: '4 Years · 36 Core Modules',
    description: 'Structured multi-year theological curriculum translated in English, Amharic, and Afaan Oromoo preparing pastors and church workers.',
    highlights: ['Biblical Survey & Exegesis', 'Systematic Theology I & II', 'Church History, Governance & Finance', 'Discipleship, Counseling & Ethics'],
  },
  {
    id: 'bth',
    abbr: 'BTh',
    level: 'Undergraduate',
    name: 'Bachelor of Theology (BTh)',
    duration: '48 Courses · Undergraduate Degree',
    description: 'Comprehensive undergraduate degree preparing students for pastoral leadership, biblical teaching, church planting, and mission service.',
    highlights: ['Old & New Testament Depth', 'Ethiopian & World Church History', 'Biblical Ethics & Stewardship', 'Research Methodology & Counseling'],
  },
  {
    id: 'mdiv',
    abbr: 'MDiv',
    level: 'Graduate',
    name: 'Master of Divinity (MDiv)',
    duration: 'Graduate · 4 Core Departments',
    description: 'Comprehensive graduate program for pastoral ministry, preaching, mission and evangelism, and educational leadership.',
    highlights: ['Homiletics & Expository Preaching', 'Pastoral Care & Administration', 'Cultural Anthropology & Church Growth', 'Lifespan Development & Teaching'],
  },
  {
    id: 'counseling',
    abbr: 'MACC',
    level: 'Graduate',
    name: 'MA in Christian Counseling',
    duration: '2 Years · 17 Courses, Seminar & Thesis',
    description: 'Integrates biblical principles, Christian theology, psychology, pastoral care, and supervised counseling practicum.',
    highlights: ['Biblical Principles of Counseling', 'Trauma, Crisis & Grief Care', 'Marriage, Family & Youth Counseling', 'Supervised Field Practicum & Thesis'],
  },
  {
    id: 'mabs',
    abbr: 'MABS',
    level: 'Graduate',
    name: 'MA in Biblical Studies',
    duration: 'Graduate · Biblical Studies Dept.',
    description: 'Focused on in-depth study of Scripture in Biblical Hebrew and Koine Greek, advanced hermeneutics, and scholarly exegesis.',
    highlights: ['Pentateuch, Wisdom & Prophets', 'Gospels, Acts, Epistles & Revelation', 'Hebrew & Koine Greek I–II', 'Advanced Hermeneutics & Exegesis'],
  },
  {
    id: 'macl',
    abbr: 'MACL',
    level: 'Graduate',
    name: 'MA in Christian Leadership',
    duration: 'Graduate · 19 Courses',
    description: 'Tailored for church, non-profit, and ministry executives integrating leadership theory, strategic planning, and biblical ethics.',
    highlights: ['Theology & Ethics of Leadership', 'Conflict Resolution & Leading Change', 'Church Administration & Stewardship', 'Communication, Media & Mentoring'],
  },
  {
    id: 'thm',
    abbr: 'ThM',
    level: 'Graduate',
    name: 'Master of Theology (ThM)',
    duration: 'Advanced Graduate · Research Track',
    description: 'Advanced theological specialization for future seminary educators, scholars, doctrinal leaders, and academic researchers.',
    highlights: ['Advanced Systematic Reflection', 'Scholarly Research Design', 'Curriculum Development Mastery', 'Original-Language Theological Inquiry'],
  },
  {
    id: 'mam',
    abbr: 'MAM',
    level: 'Graduate',
    name: 'MA in Ministry & Missiology',
    duration: 'Graduate · 20 Missiology Courses',
    description: 'Focused on practical ministry, global mission strategy, cross-cultural church planting, urban mission, and social transformation.',
    highlights: ['Cross-Cultural & Urban Mission', 'Majority World & Social Justice', 'Mission Strategy & Team Building', 'Partnership & Missionary Preparation'],
  },
];

// --- Certificate Core Modules ---
export const CERTIFICATE_COURSES: CourseItem[] = [
  { code: 'CERT001', program: 'certificate', credits: 8, groupLabel: { en: 'Core Modules', am: 'ዋና ሞጁሎች', om: 'Mojuulota Ijoo' }, title: { en: 'Old & New Testament Survey', am: 'የብሉይ እና የአዲስ ኪዳን አጠቃላይ ዳሰሳ', om: 'Ilaalcha Waliigalaa Kakuu Moofaa fi Haaraa' } },
  { code: 'CERT002', program: 'certificate', credits: 8, groupLabel: { en: 'Core Modules', am: 'ዋና ሞጁሎች', om: 'Mojuulota Ijoo' }, title: { en: 'Systematic & Practical Theology', am: 'ስልታዊ እና ተግባራዊ ስነ-መለኮት', om: 'Ti’ooloojii Sirnaawaa fi Qabatamaa' } },
  { code: 'CERT003', program: 'certificate', credits: 7, groupLabel: { en: 'Core Modules', am: 'ዋና ሞጁሎች', om: 'Mojuulota Ijoo' }, title: { en: 'Spiritual Formation & Servant Leadership', am: 'መንፈሳዊ ቅርጽ እና የአገልጋይነት አመራር', om: 'Bocamuu Hafuuraa fi Geggeessummaa Tajaajiltummaa' } },
  { code: 'CERT004', program: 'certificate', credits: 7, groupLabel: { en: 'Core Modules', am: 'ዋና ሞጁሎች', om: 'Mojuulota Ijoo' }, title: { en: 'Evangelism & The Great Commission (Matt. 28:19–20)', am: 'ወንጌል ስርጭት እና ታላቁ ተልዕኮ (ማቴዎስ 28:19–20)', om: 'Wangeela Lallabuu fi Ergama Guddicha (Maatewos 28:19–20)' } },
];

// --- Diploma Years 1–4 (Trilingual from attached HTML) ---
const DIP_Y1: TrilingualText = { en: 'Year 1 · Terms 1 & 2', am: '1ኛ ዓመት · ሴሚስተር 1 እና 2', om: 'Waggaa 1 · Teermii 1 fi 2' };
const DIP_Y2: TrilingualText = { en: 'Year 2 · Terms 1 & 2', am: '2ኛ ዓመት · ሴሚስተር 1 እና 2', om: 'Waggaa 2 · Teermii 1 fi 2' };
const DIP_Y34: TrilingualText = { en: 'Years 3 & 4', am: '3ኛ እና 4ኛ ዓመት', om: 'Waggaa 3 fi 4' };

export const DIPLOMA_COURSES: CourseItem[] = [
  { code: 'BSOT001', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'Old Testament Survey I', am: 'የብሉይ ኪዳን አጠቃላይ ዳሰሳ 1', om: 'Ilaalcha Waliigalaa Kakuu Moofaa I' } },
  { code: 'BSNT002', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'New Testament Survey I', am: 'የአዲስ ኪዳን አጠቃላይ ዳሰሳ 1', om: 'Ilaalcha Waliigalaa Kakuu Haaraa I' } },
  { code: 'BTST003', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'Systematic Theology I', am: 'ስልታዊ ስነ-መለኮት 1', om: 'Ti’ooloojii Sirnaawaa I' } },
  { code: 'BSC004', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'First Corinthians', am: '1ኛ ቆሮንቶስ', om: '1ffaa Qorontoos' } },
  { code: 'GSE005', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'English I', am: 'እንግሊዝኛ 1', om: 'Afaan Ingilizii I' } },
  { code: 'TSH006', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'Homiletics', am: 'ስብከት ዘዴ (ሆሚሊቲክስ)', om: 'Mala Lallabaa (Homiletics)' } },
  { code: 'GSE007', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'English II', am: 'እንግሊዝኛ 2', om: 'Afaan Ingilizii II' } },
  { code: 'TSC008', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'Christology', am: 'ክርስቶሎጂ (ስለ ክርስቶስ)', om: 'Kiristooloojii (Waa’ee Kiristoos)' } },
  { code: 'GSCG009', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'Church Governance', am: 'የቤተክርስቲያን አስተዳደር', om: 'Bulchiinsa Waldaa Kiristaanaa' } },
  { code: 'BSNT010', program: 'diploma', groupLabel: DIP_Y1, title: { en: 'New Testament Survey II', am: 'የአዲስ ኪዳን አጠቃላይ ዳሰሳ 2', om: 'Ilaalcha Waliigalaa Kakuu Haaraa II' } },

  { code: 'GSCA011', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Cultural Anthropology', am: 'የባህል አንትሮፖሎጂ', om: 'Antirooppooloojii Aadaa' } },
  { code: 'GSAT012', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'African Traditional Religion', am: 'የአፍሪካ ባህላዊ እምነቶች', om: 'Amantaa Aadaa Afrikaa' } },
  { code: 'BSPO13', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Pentateuch', am: 'ኦሪት (ፔንታቱክ)', om: 'Seera Musee (Pentateuch)' } },
  { code: 'BSOT014', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Old Testament Survey II', am: 'የብሉይ ኪዳን አጠቃላይ ዳሰሳ 2', om: 'Ilaalcha Waliigalaa Kakuu Moofaa II' } },
  { code: 'BSA015', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'The Book of Acts', am: 'የሐዋርያት ሥራ', om: 'Hojii Ergamootaa' } },
  { code: 'TBSG016', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Doctrine of God', am: 'ስለ እግዚአብሔር አስተምህሮ', om: 'Barsiisa Waa’ee Waaqayyoo' } },
  { code: 'TSST017', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Systematic Theology II', am: 'ስልታዊ ስነ-መለኮት 2', om: 'Ti’ooloojii Sirnaawaa II' } },
  { code: 'BTSE018', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Eschatology', am: 'የመጨረሻው ዘመን ትምህርት', om: 'Barsiisa Bara Dhumaa (Eschatology)' } },
  { code: 'GSCH019', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Church History', am: 'የቤተክርስቲያን ታሪክ', om: 'Seenaa Waldaa Kiristaanaa' } },
  { code: 'GSCF020', program: 'diploma', groupLabel: DIP_Y2, title: { en: 'Church Finance', am: 'የቤተክርስቲያን ፋይናንስ', om: 'Faayinaansii Waldaa Kiristaanaa' } },

  { code: 'BTSP021', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Pneumatology', am: 'ስለ መንፈስ ቅዱስ ትምህርት', om: 'Barsiisa Waa’ee Hafuura Qulqulluu' } },
  { code: 'BSPE022', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Pastoral Epistles', am: 'የእረኝነት መልእክቶች', om: 'Ergaawwan Tiksummaa' } },
  { code: 'TSH023', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Hermeneutics', am: 'የመጽሐፍ ቅዱስ አፈታት ዘዴ', om: 'Mala Hiika Macaafa Qulqulluu' } },
  { code: 'GSE024', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Evangelism', am: 'ወንጌል ስርጭት', om: 'Wangeela Lallabuu' } },
  { code: 'BSSD025', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Discipleship', am: 'ደቀመዝሙርነት', om: 'Bartummaa (Discipleship)' } },
  { code: 'GSC026', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Communication', am: 'ተግባቦት (ኮሙኒኬሽን)', om: 'Quunnamtii (Communication)' } },
  { code: 'GSL027', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Servant Leadership', am: 'የአገልጋይነት አመራር', om: 'Geggeessummaa Tajaajiltummaa' } },
  { code: 'BTSCP028', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Church Planting & Growth', am: 'የቤተክርስቲያን ተከላ እና እድገት', om: 'Waldaa Dhaabuu fi Guddisuu' } },
  { code: 'TSDS029', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Doctrine of Scripture', am: 'የቅዱሳት መጻሕፍት አስተምህሮ', om: 'Barsiisa Macaafa Qulqulluu' } },
  { code: 'BCM030', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Christian Marriage', am: 'ክርስቲያናዊ ጋብቻ', om: 'Gaa’ela Kiristaanaa' } },
  { code: 'BGSC031', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Counseling & Reconciliation', am: 'ክርስቲያናዊ ምክር እና እርቅ', om: 'Gorsa Kiristaanaa fi Araara' } },
  { code: 'BSLC032', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Life of Christ in Four Gospels', am: 'የክርስቶስ ሕይወት በአራቱ ወንጌላት', om: 'Jireenya Kiristoos Wangeelota Arfan Keessatti' } },
  { code: 'GSWE033', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Work and Christian Ethics', am: 'ሥራ እና ክርስቲያናዊ ሥነ-ምግባር', om: 'Hojii fi Naamusa Kiristaanaa' } },
  { code: 'TSCK034', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Church and Kingdom of God', am: 'ቤተክርስቲያን እና የእግዚአብሔር መንግሥት', om: 'Waldaa fi Mootummaa Waaqayyoo' } },
  { code: 'BSHB035', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Historical Books', am: 'የታሪክ መጻሕፍት', om: 'Macaafota Seenaa' } },
  { code: 'BSPW036', program: 'diploma', groupLabel: DIP_Y34, title: { en: 'Poetry and Wisdom Books', am: 'የቅኔ እና የጥበብ መጻሕፍት', om: 'Macaafota Walaloo fi Ogummaa' } },
];

// --- Bachelor of Theology (48 Courses, Trilingual from attached HTML) ---
const DEG_G1: TrilingualText = { en: 'Biblical & Core Studies (001–016)', am: 'ኮርሶች 001–016', om: 'Koorsiiwwan 001–016' };
const DEG_G2: TrilingualText = { en: 'Theology & Ministry (017–032)', am: 'ኮርሶች 017–032', om: 'Koorsiiwwan 017–032' };
const DEG_G3: TrilingualText = { en: 'Advanced & Research (033–048)', am: 'ኮርሶች 033–048', om: 'Koorsiiwwan 033–048' };

export const DEGREE_COURSES: CourseItem[] = [
  { code: 'BSOT001', program: 'degree', groupLabel: DEG_G1, title: { en: 'Old Testament', am: 'ብሉይ ኪዳን', om: 'Kakuu Moofaa' } },
  { code: 'BSNT002', program: 'degree', groupLabel: DEG_G1, title: { en: 'New Testament Survey', am: 'የአዲስ ኪዳን ዳሰሳ', om: 'Ilaalcha Kakuu Haaraa' } },
  { code: 'BTST003', program: 'degree', groupLabel: DEG_G1, title: { en: 'Systematic Theology', am: 'ስልታዊ ስነ-መለኮት', om: 'Ti’ooloojii Sirnaawaa' } },
  { code: 'BSC004', program: 'degree', groupLabel: DEG_G1, title: { en: 'First Corinthians', am: '1ኛ ቆሮንቶስ', om: '1ffaa Qorontoos' } },
  { code: 'GSE005', program: 'degree', groupLabel: DEG_G1, title: { en: 'English I', am: 'እንግሊዝኛ 1', om: 'Afaan Ingilizii I' } },
  { code: 'GSC006', program: 'degree', groupLabel: DEG_G1, title: { en: 'Cultural Anthropology', am: 'የባህል አንትሮፖሎጂ', om: 'Antirooppooloojii Aadaa' } },
  { code: 'BSG007', program: 'degree', groupLabel: DEG_G1, title: { en: 'Bible Covenant', am: 'የመጽሐፍ ቅዱስ ቃል ኪዳን', om: 'Kakuu Macaafa Qulqulluu' } },
  { code: 'TSH008', program: 'degree', groupLabel: DEG_G1, title: { en: 'Homiletics', am: 'ስብከት ዘዴ', om: 'Mala Lallabaa' } },
  { code: 'GSE009', program: 'degree', groupLabel: DEG_G1, title: { en: 'English II', am: 'እንግሊዝኛ 2', om: 'Afaan Ingilizii II' } },
  { code: 'TSC010', program: 'degree', groupLabel: DEG_G1, title: { en: 'Christology', am: 'ክርስቶሎጂ', om: 'Kiristooloojii' } },
  { code: 'GSCG011', program: 'degree', groupLabel: DEG_G1, title: { en: 'Church Governance', am: 'የቤተክርስቲያን አስተዳደር', om: 'Bulchiinsa Waldaa' } },
  { code: 'BES012', program: 'degree', groupLabel: DEG_G1, title: { en: 'Ethiopian Church History', am: 'የኢትዮጵያ ቤተክርስቲያን ታሪክ', om: 'Seenaa Waldaa Itoophiyaa' } },
  { code: 'BCI013', program: 'degree', groupLabel: DEG_G1, title: { en: 'Isaiah', am: 'ትንቢተ ኢሳይያስ', om: 'Macaafa Isaayyaas' } },
  { code: 'BSS014', program: 'degree', groupLabel: DEG_G1, title: { en: 'Fruit of Spirit', am: 'የመንፈስ ፍሬ', om: 'Ija Hafuuraa' } },
  { code: 'BSOT015', program: 'degree', groupLabel: DEG_G1, title: { en: 'Romans & Galatians', am: 'ሮሜ እና ገላትያ', om: 'Roomaa fi Galaatiyaa' } },
  { code: 'BSPO016', program: 'degree', groupLabel: DEG_G1, title: { en: 'Pentateuch', am: 'ኦሪት (ፔንታቱክ)', om: 'Seera Musee' } },

  { code: 'BSA017', program: 'degree', groupLabel: DEG_G2, title: { en: 'The Book of Acts', am: 'የሐዋርያት ሥራ', om: 'Hojii Ergamootaa' } },
  { code: 'BSMP018', program: 'degree', groupLabel: DEG_G2, title: { en: 'Major Prophets', am: 'ታላላቅ ነቢያት', om: 'Raajota Gurguddoo' } },
  { code: 'TBSG019', program: 'degree', groupLabel: DEG_G2, title: { en: 'Doctrine of God', am: 'ስለ እግዚአብሔር አስተምህሮ', om: 'Barsiisa Waa’ee Waaqayyoo' } },
  { code: 'MS020', program: 'degree', groupLabel: DEG_G2, title: { en: 'Pastoral Ministry', am: 'የእረኝነት አገልግሎት', om: 'Tajaajila Tiksummaa' } },
  { code: 'BTSE021', program: 'degree', groupLabel: DEG_G2, title: { en: 'Eschatology', am: 'የመጨረሻው ዘመን ትምህርት', om: 'Barsiisa Bara Dhumaa' } },
  { code: 'GSCH022', program: 'degree', groupLabel: DEG_G2, title: { en: 'World Church History', am: 'የዓለም ቤተክርስቲያን ታሪክ', om: 'Seenaa Waldaa Addunyaa' } },
  { code: 'GSCF023', program: 'degree', groupLabel: DEG_G2, title: { en: 'Church Finance', am: 'የቤተክርስቲያን ፋይናንስ', om: 'Faayinaansii Waldaa' } },
  { code: 'BSSG024', program: 'degree', groupLabel: DEG_G2, title: { en: 'Spiritual Gifts', am: 'መንፈሳዊ ስጦታዎች', om: 'Kennaawwan Hafuuraa' } },
  { code: 'BTSP025', program: 'degree', groupLabel: DEG_G2, title: { en: 'Pneumatology', am: 'ስለ መንፈስ ቅዱስ', om: 'Waa’ee Hafuura Qulqulluu' } },
  { code: 'BSPE026', program: 'degree', groupLabel: DEG_G2, title: { en: 'Pastoral Epistles', am: 'የእረኝነት መልእክቶች', om: 'Ergaawwan Tiksummaa' } },
  { code: 'TSH027', program: 'degree', groupLabel: DEG_G2, title: { en: 'Hermeneutics', am: 'የመጽሐፍ ቅዱስ አፈታት', om: 'Mala Hiika Macaafaa' } },
  { code: 'GSE028', program: 'degree', groupLabel: DEG_G2, title: { en: 'Evangelism', am: 'ወንጌል ስርጭት', om: 'Wangeela Lallabuu' } },
  { code: 'BSSD029', program: 'degree', groupLabel: DEG_G2, title: { en: 'Small Group & Discipleship', am: 'የሕብረት ቡድን እና ደቀመዝሙርነት', om: 'Garee Xixiqqaa fi Bartummaa' } },
  { code: 'GSCG030', program: 'degree', groupLabel: DEG_G2, title: { en: 'Church Governance II', am: 'የቤተክርስቲያን አስተዳደር 2', om: 'Bulchiinsa Waldaa II' } },
  { code: 'GSC031', program: 'degree', groupLabel: DEG_G2, title: { en: 'Communication', am: 'ተግባቦት', om: 'Quunnamtii' } },
  { code: 'GSL032', program: 'degree', groupLabel: DEG_G2, title: { en: 'Servant Leadership', am: 'የአገልጋይነት አመራር', om: 'Geggeessummaa Tajaajiltummaa' } },

  { code: 'BTSCP033', program: 'degree', groupLabel: DEG_G3, title: { en: 'Church Planting & Growth', am: 'የቤተክርስቲያን ተከላ እና እድገት', om: 'Waldaa Dhaabuu fi Guddisuu' } },
  { code: 'TSDS034', program: 'degree', groupLabel: DEG_G3, title: { en: 'Doctrine of Scripture', am: 'የቅዱሳት መጻሕፍት አስተምህሮ', om: 'Barsiisa Macaafa Qulqulluu' } },
  { code: 'BCM035', program: 'degree', groupLabel: DEG_G3, title: { en: 'Christian Marriage', am: 'ክርስቲያናዊ ጋብቻ', om: 'Gaa’ela Kiristaanaa' } },
  { code: 'BGSC036', program: 'degree', groupLabel: DEG_G3, title: { en: 'Church Planting & Reconciliation', am: 'የቤተክርስቲያን ተከላ እና እርቅ', om: 'Waldaa Dhaabuu fi Araara' } },
  { code: 'BSLC037', program: 'degree', groupLabel: DEG_G3, title: { en: 'Life of Christ in Four Gospels', am: 'የክርስቶስ ሕይወት በአራቱ ወንጌላት', om: 'Jireenya Kiristoos Wangeelota Arfan Keessatti' } },
  { code: 'GSWE038', program: 'degree', groupLabel: DEG_G3, title: { en: 'Christian Ethics', am: 'ክርስቲያናዊ ሥነ-ምግባር', om: 'Naamusa Kiristaanaa' } },
  { code: 'GSBE039', program: 'degree', groupLabel: DEG_G3, title: { en: 'Biblical Ethics & Stewardship', am: 'መጽሐፍ ቅዱሳዊ መጋቢነት', om: 'Itti Gaafatamummaa Macaafa Qulqulluu' } },
  { code: 'TSCK040', program: 'degree', groupLabel: DEG_G3, title: { en: 'Church and Kingdom of God', am: 'ቤተክርስቲያን እና የእግዚአብሔር መንግሥት', om: 'Waldaa fi Mootummaa Waaqayyoo' } },
  { code: 'BSHB041', program: 'degree', groupLabel: DEG_G3, title: { en: 'Historical Books', am: 'የታሪክ መጻሕፍት', om: 'Macaafota Seenaa' } },
  { code: 'BSPW042', program: 'degree', groupLabel: DEG_G3, title: { en: 'Poetry and Wisdom Books', am: 'የቅኔ እና የጥበብ መጻሕፍት', om: 'Macaafota Walaloo fi Ogummaa' } },
  { code: 'GSRM043', program: 'degree', groupLabel: DEG_G3, title: { en: 'Research Methodology', am: 'የምርምር ዘዴ', om: 'Mala Qorannoo' } },
  { code: 'BSSG044', program: 'degree', groupLabel: DEG_G3, title: { en: 'Synoptic Gospels', am: 'ተመሳሳይ ወንጌላት (ሲኖፕቲክ)', om: 'Wangeelota Walfakkaatoo' } },
  { code: 'BSJ045', program: 'degree', groupLabel: DEG_G3, title: { en: 'Gospel of John', am: 'የዮሐንስ ወንጌል', om: 'Wangeela Yohaannis' } },
  { code: 'BSR046', program: 'degree', groupLabel: DEG_G3, title: { en: 'Minor Prophets', am: 'ታናናሽ ነቢያት', om: 'Raajota Xixiqqoo' } },
  { code: 'BGS047', program: 'degree', groupLabel: DEG_G3, title: { en: 'Christian Counseling', am: 'ክርስቲያናዊ የምክር አገልግሎት', om: 'Tajaajila Gorsa Kiristaanaa' } },
  { code: 'GTS048', program: 'degree', groupLabel: DEG_G3, title: { en: 'Hebrews', am: 'ወደ ዕብራውያን', om: 'Ergaa gara Ibrootaa' } },
];

// --- Master's Departmental Curriculums (from 86-page PDF) ---
const mkEn = (s: string): TrilingualText => ({ en: s, am: s, om: s });

export const COUNSELING_COURSES: CourseItem[] = [
  { code: 'CCC601', program: 'counseling', semester: 'Year 1 · Sem 1', groupLabel: mkEn('Year 1 · Semester 1'), title: mkEn('Foundation of Christian Counseling') },
  { code: 'CCC602', program: 'counseling', semester: 'Year 1 · Sem 1', groupLabel: mkEn('Year 1 · Semester 1'), title: mkEn('Biblical Principles of Counseling') },
  { code: 'CCC603', program: 'counseling', semester: 'Year 1 · Sem 1', groupLabel: mkEn('Year 1 · Semester 1'), title: mkEn('Introduction to Psychology and Human Behavior') },
  { code: 'CCC604', program: 'counseling', semester: 'Year 1 · Sem 1', groupLabel: mkEn('Year 1 · Semester 1'), title: mkEn('Christian Theology and Counseling') },
  { code: 'CCC605', program: 'counseling', semester: 'Year 1 · Sem 2', groupLabel: mkEn('Year 1 · Semester 2'), title: mkEn('Counseling Theories and Techniques') },
  { code: 'CCC606', program: 'counseling', semester: 'Year 1 · Sem 2', groupLabel: mkEn('Year 1 · Semester 2'), title: mkEn('Human Growth and Development') },
  { code: 'CCC607', program: 'counseling', semester: 'Year 1 · Sem 2', groupLabel: mkEn('Year 1 · Semester 2'), title: mkEn('Marriage and Family Counseling') },
  { code: 'CCC608', program: 'counseling', semester: 'Year 1 · Sem 2', groupLabel: mkEn('Year 1 · Semester 2'), title: mkEn('Pastoral Counseling and Spiritual Care') },
  { code: 'CCC609', program: 'counseling', semester: 'Year 2 · Sem 1', groupLabel: mkEn('Year 2 · Semester 1'), title: mkEn('Christian Counseling Ethics and Professional Practice') },
  { code: 'CCC610', program: 'counseling', semester: 'Year 2 · Sem 1', groupLabel: mkEn('Year 2 · Semester 1'), title: mkEn('Trauma, Crisis, and Grief Counseling') },
  { code: 'CCC611', program: 'counseling', semester: 'Year 2 · Sem 1', groupLabel: mkEn('Year 2 · Semester 1'), title: mkEn('Addiction and Substance Abuse Counseling') },
  { code: 'CCC612', program: 'counseling', semester: 'Year 2 · Sem 1', groupLabel: mkEn('Year 2 · Semester 1'), title: mkEn('Child and Adolescent Counseling') },
  { code: 'CCC613', program: 'counseling', semester: 'Year 2 · Sem 2', groupLabel: mkEn('Year 2 · Semester 2'), title: mkEn('Group Counseling and Conflict Resolution') },
  { code: 'CCC614', program: 'counseling', semester: 'Year 2 · Sem 2', groupLabel: mkEn('Year 2 · Semester 2'), title: mkEn('Counseling Practicum and Supervised Field Experience') },
  { code: 'CCC615', program: 'counseling', semester: 'Year 2 · Sem 2', groupLabel: mkEn('Year 2 · Semester 2'), title: mkEn('Advanced Research Methodology') },
  { code: 'CCC616', program: 'counseling', semester: 'Year 2 · Sem 2', groupLabel: mkEn('Year 2 · Semester 2'), title: mkEn('Human Growth and Development (Advanced)') },
  { code: 'CCC617', program: 'counseling', semester: 'Year 2 · Sem 2', groupLabel: mkEn('Year 2 · Semester 2'), title: mkEn('Counseling Theories and Approaches') },
  { code: 'CCC618', program: 'counseling', semester: 'Capstone', groupLabel: mkEn('Seminar & Thesis'), title: mkEn('Graduate Counseling Seminar') },
  { code: 'CCC699', program: 'counseling', semester: 'Capstone', groupLabel: mkEn('Seminar & Thesis'), title: mkEn('Master’s Thesis Paper') },
];

export const MDIV_COURSES: CourseItem[] = [
  { code: 'PR101', program: 'mdiv', groupLabel: mkEn('Preaching'), title: mkEn('Homiletics') },
  { code: 'PR102', program: 'mdiv', groupLabel: mkEn('Preaching'), title: mkEn('Expository Preaching') },
  { code: 'PR103', program: 'mdiv', groupLabel: mkEn('Preaching'), title: mkEn('Senior Preaching') },
  { code: 'PM101', program: 'mdiv', groupLabel: mkEn('Pastoral Ministry'), title: mkEn('Pastoral Theology and Ministry') },
  { code: 'PM102', program: 'mdiv', groupLabel: mkEn('Pastoral Ministry'), title: mkEn('Pastoral Care and Counseling') },
  { code: 'PM103', program: 'mdiv', groupLabel: mkEn('Pastoral Ministry'), title: mkEn('Leadership and Administration') },
  { code: 'ME101', program: 'mdiv', groupLabel: mkEn('Mission & Evangelism'), title: mkEn('Cultural Anthropology') },
  { code: 'ME102', program: 'mdiv', groupLabel: mkEn('Mission & Evangelism'), title: mkEn('Biblical Theology of Mission') },
  { code: 'ME103', program: 'mdiv', groupLabel: mkEn('Mission & Evangelism'), title: mkEn('Urban Ministry and Evangelism') },
  { code: 'ME104', program: 'mdiv', groupLabel: mkEn('Mission & Evangelism'), title: mkEn('Church Growth') },
  { code: 'EM101', program: 'mdiv', groupLabel: mkEn('Educational Ministry'), title: mkEn('Foundations of Educational Ministry') },
  { code: 'EM102', program: 'mdiv', groupLabel: mkEn('Educational Ministry'), title: mkEn('Life Span Development and Learning') },
  { code: 'EM103', program: 'mdiv', groupLabel: mkEn('Educational Ministry'), title: mkEn('Effective Teaching and Learning') },
];

export const MISSIOLOGY_COURSES: CourseItem[] = [
  { code: 'MI501', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Introduction to Missiology') },
  { code: 'MI502', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Biblical Foundations of Mission') },
  { code: 'MI503', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('History of Christian Mission') },
  { code: 'MI504', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('The Theology of Mission') },
  { code: 'MI505', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('The Great Commission & Cross-Cultural Ministry') },
  { code: 'MI506', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Cross-Cultural Ministry') },
  { code: 'MI507', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Culture and Context in Mission') },
  { code: 'MI508', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Church Planting in Cross-Cultural Contexts') },
  { code: 'MI509', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Mission and World Religion') },
  { code: 'MI510', program: 'missiology', groupLabel: mkEn('Core Missiology'), title: mkEn('Missiological Anthropology') },
  { code: 'MI511', program: 'missiology', groupLabel: mkEn('Global Mission & Social Justice'), title: mkEn('Global Missions and Development') },
  { code: 'MI512', program: 'missiology', groupLabel: mkEn('Global Mission & Social Justice'), title: mkEn('Mission in the Majority World') },
  { code: 'MI513', program: 'missiology', groupLabel: mkEn('Global Mission & Social Justice'), title: mkEn('Mission and Social Transformation') },
  { code: 'MI514', program: 'missiology', groupLabel: mkEn('Global Mission & Social Justice'), title: mkEn('Urban Mission') },
  { code: 'MI515', program: 'missiology', groupLabel: mkEn('Global Mission & Social Justice'), title: mkEn('Environmental Stewardship and Mission') },
  { code: 'MI516', program: 'missiology', groupLabel: mkEn('Mission Strategies & Leadership'), title: mkEn('Mission Strategy and Planning') },
  { code: 'MI517', program: 'missiology', groupLabel: mkEn('Mission Strategies & Leadership'), title: mkEn('Mission Leadership and Team Building') },
  { code: 'MI518', program: 'missiology', groupLabel: mkEn('Mission Strategies & Leadership'), title: mkEn('Missionary Training and Preparation') },
  { code: 'MI519', program: 'missiology', groupLabel: mkEn('Mission Strategies & Leadership'), title: mkEn('Short-Term Missions and Outreach') },
  { code: 'MI520', program: 'missiology', groupLabel: mkEn('Mission Strategies & Leadership'), title: mkEn('Mission and Partnership Development') },
];

export const LEADERSHIP_COURSES: CourseItem[] = [
  { code: 'CL501', program: 'leadership', groupLabel: mkEn('Core Christian Leadership'), title: mkEn('Introduction to Christian Leadership') },
  { code: 'CL502', program: 'leadership', groupLabel: mkEn('Core Christian Leadership'), title: mkEn('The Theology of Leadership') },
  { code: 'CL503', program: 'leadership', groupLabel: mkEn('Core Christian Leadership'), title: mkEn('Leadership and Vision in the Church') },
  { code: 'CL504', program: 'leadership', groupLabel: mkEn('Core Christian Leadership'), title: mkEn('Leadership in the Church Context') },
  { code: 'CL505', program: 'leadership', groupLabel: mkEn('Core Christian Leadership'), title: mkEn('Biblical Foundations of Leadership') },
  { code: 'CL506', program: 'leadership', groupLabel: mkEn('Leadership Skills & Development'), title: mkEn('Leadership Ethics and Decision Making') },
  { code: 'CL507', program: 'leadership', groupLabel: mkEn('Leadership Skills & Development'), title: mkEn('Organizational Leadership and Development') },
  { code: 'CL508', program: 'leadership', groupLabel: mkEn('Leadership Skills & Development'), title: mkEn('Pastoral Leadership and Care') },
  { code: 'CL509', program: 'leadership', groupLabel: mkEn('Leadership Skills & Development'), title: mkEn('Conflict Resolution in Christian Leadership') },
  { code: 'CL510', program: 'leadership', groupLabel: mkEn('Leadership Skills & Development'), title: mkEn('Leading Change in the Church') },
  { code: 'CL511', program: 'leadership', groupLabel: mkEn('Practical Ministry & Administration'), title: mkEn('Church Administration and Management') },
  { code: 'CL512', program: 'leadership', groupLabel: mkEn('Practical Ministry & Administration'), title: mkEn('Strategic Ministry Planning and Leadership') },
  { code: 'CL513', program: 'leadership', groupLabel: mkEn('Practical Ministry & Administration'), title: mkEn('Leading in a Multicultural Church') },
  { code: 'CL514', program: 'leadership', groupLabel: mkEn('Practical Ministry & Administration'), title: mkEn('Church Growth and Evangelism') },
  { code: 'CL515', program: 'leadership', groupLabel: mkEn('Practical Ministry & Administration'), title: mkEn('Financial Stewardship and Fundraising for Ministry') },
  { code: 'CL516', program: 'leadership', groupLabel: mkEn('Communication & Leadership'), title: mkEn('Communication and Public Speaking for Christian Leaders') },
  { code: 'CL517', program: 'leadership', groupLabel: mkEn('Communication & Leadership'), title: mkEn('Leadership and Media') },
  { code: 'CL518', program: 'leadership', groupLabel: mkEn('Communication & Leadership'), title: mkEn('Leadership in Christian Education') },
  { code: 'CL519', program: 'leadership', groupLabel: mkEn('Communication & Leadership'), title: mkEn('Mentoring and Leadership Development') },
];

export const BIBLICAL_STUDIES_COURSES: CourseItem[] = [
  { code: 'OT501', program: 'biblical', groupLabel: mkEn('Old Testament'), title: mkEn('Introduction to Old Testament Studies') },
  { code: 'OT502', program: 'biblical', groupLabel: mkEn('Old Testament'), title: mkEn('Pentateuch (Genesis – Deuteronomy)') },
  { code: 'OT503', program: 'biblical', groupLabel: mkEn('Old Testament'), title: mkEn('Historical Books (Joshua – Esther)') },
  { code: 'OT504', program: 'biblical', groupLabel: mkEn('Old Testament'), title: mkEn('Wisdom Literature (Job – Song of Songs)') },
  { code: 'OT505', program: 'biblical', groupLabel: mkEn('Old Testament'), title: mkEn('Prophets (Isaiah – Malachi)') },
  { code: 'NT501', program: 'biblical', groupLabel: mkEn('New Testament'), title: mkEn('Introduction to New Testament Studies') },
  { code: 'NT502', program: 'biblical', groupLabel: mkEn('New Testament'), title: mkEn('Gospels (Matthew – John)') },
  { code: 'NT503', program: 'biblical', groupLabel: mkEn('New Testament'), title: mkEn('Acts and Pauline Epistles') },
  { code: 'NT504', program: 'biblical', groupLabel: mkEn('New Testament'), title: mkEn('General Epistles (Hebrews – Jude)') },
  { code: 'NT505', program: 'biblical', groupLabel: mkEn('New Testament'), title: mkEn('Revelation and Apocalyptic Literature') },
  { code: 'BL501', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Introduction to Biblical Hebrew I') },
  { code: 'BL502', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Introduction to Biblical Hebrew II') },
  { code: 'BL503', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Introduction to Koine Greek I') },
  { code: 'BL504', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Introduction to Koine Greek II') },
  { code: 'BL505', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Biblical Hebrew Exegesis') },
  { code: 'BL506', program: 'biblical', groupLabel: mkEn('Biblical Languages & Exegesis'), title: mkEn('Greek Exegesis') },
  { code: 'BI501', program: 'biblical', groupLabel: mkEn('Biblical Interpretation (Hermeneutics)'), title: mkEn('Principles of Biblical Hermeneutics') },
  { code: 'BI502', program: 'biblical', groupLabel: mkEn('Biblical Interpretation (Hermeneutics)'), title: mkEn('Advanced Hermeneutics') },
  { code: 'BI503', program: 'biblical', groupLabel: mkEn('Biblical Interpretation (Hermeneutics)'), title: mkEn('Biblical Theology') },
  { code: 'BI504', program: 'biblical', groupLabel: mkEn('Biblical Interpretation (Hermeneutics)'), title: mkEn('Hermeneutics of the Old Testament') },
  { code: 'BI505', program: 'biblical', groupLabel: mkEn('Biblical Interpretation (Hermeneutics)'), title: mkEn('Hermeneutics of the New Testament') },
];

export const ALL_COURSES: CourseItem[] = [
  ...CERTIFICATE_COURSES,
  ...DIPLOMA_COURSES,
  ...DEGREE_COURSES,
  ...COUNSELING_COURSES,
  ...MDIV_COURSES,
  ...MISSIOLOGY_COURSES,
  ...LEADERSHIP_COURSES,
  ...BIBLICAL_STUDIES_COURSES,
];

export const PROGRAM_TAB_META = [
  { id: 'overview', label: 'All Programs (9)', count: PROGRAMS_OVERVIEW.length },
  { id: 'certificate', label: 'Certificate', count: CERTIFICATE_COURSES.length },
  { id: 'diploma', label: 'Diploma (Yr 1–4)', count: DIPLOMA_COURSES.length },
  { id: 'degree', label: 'Bachelor (BTh)', count: DEGREE_COURSES.length },
  { id: 'counseling', label: 'MA Counseling', count: COUNSELING_COURSES.length },
  { id: 'mdiv', label: 'MDiv', count: MDIV_COURSES.length },
  { id: 'missiology', label: 'Missiology', count: MISSIOLOGY_COURSES.length },
  { id: 'leadership', label: 'Leadership', count: LEADERSHIP_COURSES.length },
  { id: 'biblical', label: 'Biblical Studies', count: BIBLICAL_STUDIES_COURSES.length },
] as const;

export const LIBRARY_RESOURCES: LibraryResource[] = [
  {
    id: 'res-handbook',
    title: 'Curriculum Development for Master’s Students (Ch. 1–15)',
    category: 'Curriculum Design',
    author: 'Issachar Bible College Academic Office',
    format: 'Interactive LMS Module',
    description: 'Complete 15-chapter graduate guide covering theological foundations, Backward Design, assessment rubrics, spiritual formation, Appendices A–E, and self-check quiz.',
    linkedView: 'classroom',
  },
  {
    id: 'res-syllabus',
    title: 'Sample Graduate Course Syllabus Template (BTST501)',
    category: 'Curriculum Design',
    author: 'IBC Faculty Standards',
    format: 'Appendix A Reference',
    description: 'Standardized graduate syllabus framework with measurable outcomes, bibliography balance, grading weights, and spiritual formation expectations.',
    linkedView: 'classroom',
  },
  {
    id: 'res-rubric',
    title: 'Graduate Theological Assessment Rubric Matrix',
    category: 'Curriculum Design',
    author: 'IBC Quality Assurance Committee',
    format: 'Appendix C Reference',
    description: 'Four-pillar rubric (25 pts each): Biblical & Theological Accuracy, Critical Thinking & Research, Practical Ministry Application, and Writing Integrity.',
    linkedView: 'classroom',
  },
  {
    id: 'res-faith',
    title: 'Foundational Doctrinal Guide & 10 Faith Statements',
    category: 'Theology & Doctrine',
    author: 'Issachar Bible College',
    format: 'Doctrinal Reference',
    description: 'Full institutional theological statements anchored in Scripture from the Authority of Scripture through Lifelong Spiritual Growth.',
    linkedView: 'home',
  },
  {
    id: 'res-exegesis',
    title: 'Biblical Hebrew & Koine Greek Exegesis Track',
    category: 'Scripture & Exegesis',
    author: 'Department of Biblical Studies',
    format: 'Course Series (BL501–BL506)',
    description: 'Structured pathway through original biblical languages, textual analysis, and Old & New Testament hermeneutics.',
    linkedView: 'programs',
  },
  {
    id: 'res-counseling',
    title: 'Christian Counseling & Pastoral Care Curriculum',
    category: 'Counseling & Care',
    author: 'MA Counseling Department',
    format: '2-Year Track (CCC601–CCC618)',
    description: 'Four-semester graduate sequence uniting biblical theology, human behavior, trauma care, ethics, and supervised field practicum.',
    linkedView: 'programs',
  },
  {
    id: 'res-leadership',
    title: 'Servant Leadership & Church Administration Handbook',
    category: 'Ministry & Leadership',
    author: 'Department of Christian Leadership',
    format: 'Course Series (CL501–CL519)',
    description: 'Equipping pastors and non-profit directors in ethical decision-making, conflict resolution, stewardship, media, and mentoring.',
    linkedView: 'programs',
  },
  {
    id: 'res-missiology',
    title: 'Global Missiology & Cross-Cultural Strategy Guide',
    category: 'Ministry & Leadership',
    author: 'Department of Missiology',
    format: 'Course Series (MI501–MI520)',
    description: 'Biblical foundations of mission, Majority World perspectives, urban ministry, social transformation, and partnership building.',
    linkedView: 'programs',
  },
];

export const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'seed-1',
    title: 'Admissions Open for Certificate, Diploma, BTh & Master’s Tracks',
    body: 'New cohorts are open across online and on-campus pathways in English, አማርኛ, and Afaan Oromoo. Submit your application through the portal to speak with an admissions counselor within 24 hours.',
    category: 'admissions' as const,
    dateLabel: 'Admissions Office',
  },
  {
    id: 'seed-2',
    title: '15-Chapter Master’s Curriculum Development Handbook Now Live',
    body: 'Graduate students and faculty can study all 15 chapters, explore Appendices A–E, track chapter completion in their dashboard, and record self-assessment quiz scores.',
    category: 'academic' as const,
    dateLabel: 'Academic Affairs',
  },
  {
    id: 'seed-3',
    title: 'Weekly Spiritual Formation & Mentorship Cohorts',
    body: 'Academic study at IBC is inseparable from spiritual growth. Connect with faculty mentors and prayer fellowship groups each week as you progress through your coursework.',
    category: 'chapel' as const,
    dateLabel: 'Spiritual Formation',
  },
];

export const DEVELOPER_CREDIT = {
  name: 'PANTECH',
  url: 'https://panafricabusiness.com/',
};

export interface StewardshipBankAccount {
  id: string;
  name: string;
  subtitle: string;
  holder: string;
  account: string;
  accentHex: string;
}

export const OFFICIAL_STEWARDSHIP_ACCOUNTS: StewardshipBankAccount[] = [
  {
    id: 'berhan',
    name: 'Berhan Bank',
    subtitle: 'Addis Ababa · Tuition & General Ministry',
    holder: 'Issachar Bible College',
    account: '113363320917',
    accentHex: '#7a1c4b',
  },
  {
    id: 'cbe',
    name: 'Commercial Bank (CBE)',
    subtitle: 'Direct Transfer & Mobile Banking',
    holder: 'Bekana Debela Gemechu',
    account: '1000300672877',
    accentHex: '#b45309',
  },
  {
    id: 'oromia',
    name: 'Oromia Bank',
    subtitle: 'Local & Regional Registration',
    holder: 'Issachor Bible College',
    account: '1905846400001',
    accentHex: '#2e7d32',
  },
  {
    id: 'telebirr',
    name: 'Telebirr',
    subtitle: 'Mobile Money & Instant Transfer',
    holder: 'Issachar Bible College',
    account: '+251 91 708 9715',
    accentHex: '#0369a1',
  },
];

export interface HeroSlide {
  id: string;
  image: string;
  fit?: 'cover' | 'contain';
  kicker: TrilingualText;
  title: TrilingualText;
  subtitle: TrilingualText;
  caption: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    image: '/assets/aistudio/496929368_2417138788661342_630702886993488286_n_966185b4.jpg',
    fit: 'cover',
    kicker: {
      en: 'Equipping the Called for Kingdom Impact · 1 Chron. 12:32',
      am: 'የተጠሩትን ለመንግሥቱ ተፅዕኖ ማስታጠቅ · 1ኛ ዜና 12:32',
      om: 'Warra Waamaman Dhiibbaa Mootummaa Waaqaatiif Hidhachiisuu · 1 Seen. 12:32',
    },
    title: {
      en: 'Christ-Centered Theological Education & Ministry Training',
      am: 'ክርስቶስን ማዕከል ያደረገ የሥነ-መለኮት ትምህርት እና የአገልግሎት ስልጠና',
      om: 'Barumsa Ti’ooloojii Kiristoos Irratti Hundaa’e fi Leenjii Tajaajilaa',
    },
    subtitle: {
      en: 'Raising spiritually mature and culturally aware leaders grounded in Scripture and committed to the Great Commission across Ethiopia and the nations.',
      am: 'በቅዱሳት መጻሕፍት ላይ የተመሠረቱ እና ለታላቁ ተልዕኮ ቁርጠኛ የሆኑ መሪዎችን በኢትዮጵያና በመላው ዓለም ማፍራት።',
      om: 'Geggeessitoota hafuuraan bilchaatan, Macaafa Qulqulluu irratti hundaa’anii fi Ergama Guddichaaf kutatan kaasuudha.',
    },
    caption: 'IBC Commissioning Prayer & Worship Fellowship',
  },
  {
    id: 'slide-2',
    image: '/assets/aistudio/497893269_2417138558661365_7304080767299777673_n_6815c2fe.jpg',
    fit: 'cover',
    kicker: {
      en: 'Spiritual Formation & Worship',
      am: 'መንፈሳዊ ቅርጽ እና አምልኮ',
      om: 'Bocamuu Hafuuraa fi Waaqeffannaa',
    },
    title: {
      en: 'Faithful to the Word, Committed to the Work',
      am: 'ለቃሉ ታማኝ፣ ለሥራው ቁርጠኛ',
      om: 'Sagaleedhaaf Amanamoo, Hojiidhaaf Kutatoo',
    },
    subtitle: {
      en: 'Weekly chapel gatherings, prayer mentorship, and sound doctrinal preaching uniting head, heart, and hands for ministry.',
      am: 'ሳምንታዊ የጸሎት ጉባኤዎች፣ የመንፈሳዊ ምክር እና ትክክለኛ የመጽሐፍ ቅዱስ ትምህርት ለተግባራዊ አገልግሎት።',
      om: 'Walgahii kadhannaa torbanii, gorsaa fi lallaba barsiisa sirrii tajaajila qabatamaaf qopheessu.',
    },
    caption: 'Graduating Class Worship & Dedication',
  },
  {
    id: 'slide-3',
    image: '/assets/aistudio/495380289_2417138901994664_4657015977114673592_n_bfd6de69.jpg',
    fit: 'cover',
    kicker: {
      en: 'Global Online & Hybrid Campus',
      am: 'ዓለም አቀፍ የኦንላይን እና የካምፓስ ትምህርት',
      om: 'Kampasii Online Addunyaa fi Qaamaa',
    },
    title: {
      en: '160+ Courses & 15-Chapter Graduate Handbook',
      am: 'ከ160 በላይ ኮርሶች እና ባለ 15 ምዕራፍ መመሪያ',
      om: 'Koorsiiwwan 160 Ol fi Qajeelfama Boqonnaa 15',
    },
    subtitle: {
      en: 'Study in English, አማርኛ, and Afaan Oromoo from Certificate through 4-Year Diploma, Bachelor of Theology, and Master’s degrees.',
      am: 'በእንግሊዝኛ፣ በአማርኛ እና በአፋን ኦሮሞ ከሰርተፊኬት እስከ ዲፕሎማ፣ ዲግሪ እና ማስተርስ ይማሩ።',
      om: 'Afaan Ingilizii, Amaariffaa fi Afaan Oromootiin Waraqaa Ragaa irraa hanga Maastarsiitti baradhaa.',
    },
    caption: 'IBC Commencement Assembly & Diploma Ceremony',
  },
  {
    id: 'slide-4',
    image: '/assets/aistudio/images__2__4fa1d6b8.jpeg',
    fit: 'contain',
    kicker: {
      en: 'Rooted in Truth, Reaching the World',
      am: 'በእውነት ተመስርቶ ዓለምን መድረስ',
      om: 'Dhugaa Irratti Hundaa’ee Addunyaa Biratti Gahuu',
    },
    title: {
      en: 'Graduating Pastors, Counselors & Global Missionaries',
      am: 'መጋቢዎችን፣ አማካሪዎችን እና ሚሲዮናውያንን ማስመረቅ',
      om: 'Paastaroota, Gorsitootaa fi Misiyoonota Eebbisuu',
    },
    subtitle: {
      en: 'Join graduates serving local churches, Christian schools, counseling centers, and cross-cultural mission fields worldwide.',
      am: 'አጥቢያ ቤተክርስቲያናትን፣ ትምህርት ቤቶችን እና ሚሲዮን ሜዳዎችን በማገልገል ላይ የሚገኙ ምሩቃንን ይቀላቀሉ።',
      om: 'Eebbifamtoota waldaalee, manneen barnootaa fi dirree misiyoonii addunyaa tajaajilanitti makamaa.',
    },
    caption: 'Eebba Barattoota Digirii · Faculty & Graduates',
  },
  {
    id: 'slide-5',
    image: '/assets/aistudio/844301915_1122930303827031_6312616499582086193_n_db3c53f5.jpg',
    fit: 'contain',
    kicker: {
      en: '10th Annual Commencement Cohort',
      am: '10ኛው ዙር የምረቃ ስነ-ስርዓት',
      om: 'Sirna Eebba Barattoota Marsaa 10ffaa',
    },
    title: {
      en: 'Serving Churches Across Ethiopia & Beyond',
      am: 'በኢትዮጵያና በመላው ዓለም ያሉ አብያተ ክርስቲያናትን ማገልገል',
      om: 'Waldaalee Kiristaanaa Itoophiyaa fi Addunyaa Tajaajiluu',
    },
    subtitle: {
      en: 'Honoring faithful graduates equipped in Biblical Studies, Pastoral Ministry, Christian Counseling, and Missiology.',
      am: 'በመጽሐፍ ቅዱስ ጥናት፣ በእረኝነት አገልግሎት፣ በክርስቲያናዊ ምክር እና በሚሲዮሎጂ የታጠቁ ምሩቃን።',
      om: 'Eebbifamtoota Macaafa Qulqulluu, Tajaajila Tiksummaa fi Gorsa Kiristaanaatiin hidhatan kabajuu.',
    },
    caption: '10th Cohort Graduates · Kolleejjii Yisaakor',
  },
  {
    id: 'slide-6',
    image: '/assets/aistudio/680738690_977748838345179_1911729747164423695_n_1e891414.jpg',
    fit: 'contain',
    kicker: {
      en: 'Admissions Open · Bishoftu & Global Online',
      am: 'ምዝገባ ተከፍቷል · ቢሾፍቱ እና ዓለም አቀፍ ኦንላይን',
      om: 'Galmeen Banameera · Bishooftuu fi Online Addunyaa',
    },
    title: {
      en: 'Start Your Journey With Issachar Bible College',
      am: 'ጉዞዎን ከይሳኮር ባይብል ኮሌጅ ጋር ይጀምሩ',
      om: 'Imala Keessan Koolleejjii Macaafa Qulqulluu Yisaakoor Waliin Jalqabaa',
    },
    subtitle: {
      en: 'Enroll today in Postgraduate, Undergraduate, Diploma, or Certificate studies with protected online classroom access.',
      am: 'ዛሬውኑ በድህረ-ምረቃ፣ በመጀመሪያ ዲግሪ፣ በዲፕሎማ ወይም በሰርተፍኬት ትምህርት ይመዝገቡ።',
      om: 'Har’uma sagantaalee Digirii Lammaffaa, Digirii Jalqabaa fi Dippiloomaatiif galmaa’aa.',
    },
    caption: 'Start Your Journey With Us · East Shewa, Bishoftu City',
  },
];

export interface CampusGalleryItem {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  fit?: 'cover' | 'contain';
}

export const CAMPUS_GALLERY: CampusGalleryItem[] = [
  {
    id: 'gal-1',
    image: '/assets/aistudio/497464525_2417138295328058_5383205416110929020_n_abda7975.jpg',
    title: 'Graduating Joy & Fellowship',
    subtitle: 'Students celebrating completion of biblical and pastoral ministry studies together in worship.',
  },
  {
    id: 'gal-2',
    image: '/assets/aistudio/images_a40cef12.jpeg',
    title: 'Servant Leadership Brotherhood',
    subtitle: 'Graduates encouraging one another in humility, prayer, and mutual ministry accountability.',
  },
  {
    id: 'gal-3',
    image: '/assets/aistudio/496929368_2417138788661342_630702886993488286_n_966185b4.jpg',
    title: 'Chapel Commissioning Prayer',
    subtitle: 'Corporate prayer dedicating newly trained pastors, evangelists, and counselors to the Great Commission.',
  },
  {
    id: 'gal-4',
    image: '/assets/aistudio/495380289_2417138901994664_4657015977114673592_n_bfd6de69.jpg',
    title: 'Commencement Assembly',
    subtitle: 'Graduating candidates holding their official Issachar Bible College academic folders.',
  },
];

export interface DefaultNewsItem {
  id: string;
  title: string;
  body: string;
  mediaType: 'text' | 'photo' | 'video';
  mediaUrl?: string;
  videoDurationSeconds?: number;
  category: 'news' | 'campus' | 'event' | 'sermon' | 'announcement';
  authorName: string;
  dateLabel: string;
}

export const DEFAULT_NEWS_POSTS: DefaultNewsItem[] = [
  {
    id: 'starter-news-1',
    title: 'Global Admissions Now Open for 2026 Cohorts',
    body: 'Issachar Bible College welcomes applications from Ethiopia and around the world for Certificate, 4-Year Diploma, Bachelor of Theology (BTh), MDiv, MA in Christian Counseling, MABS, MACL, ThM, and MAM programs. Approved students unlock their personal dashboard, digital ID card, course progress tracker, and tuition payment ledger immediately.',
    mediaType: 'text',
    category: 'news',
    authorName: 'IBC Admissions Office',
    dateLabel: 'Official Update',
  },
  {
    id: 'starter-news-2',
    title: '10th Cohort Commencement & Prayer Commissioning',
    body: 'At IBC, academic rigor walks hand in hand with spiritual vitality. Our graduating cohorts gather in prayer and fellowship before being sent out to serve local churches, counseling ministries, and mission fields.',
    mediaType: 'photo',
    mediaUrl: '/assets/aistudio/497893269_2417138558661365_7304080767299777673_n_6815c2fe.jpg',
    category: 'campus',
    authorName: 'Spiritual Formation Team',
    dateLabel: 'Campus Story',
  },
  {
    id: 'starter-news-3',
    title: 'Start Your Journey With Issachar Bible College',
    body: 'Postgraduate, Undergraduate, and Diploma admissions are open across Bishoftu City (East Shewa) and our international online classroom. Administrators can post new articles, photo stories, and 4-minute campus videos from cPanel.',
    mediaType: 'photo',
    mediaUrl: '/assets/aistudio/680738690_977748838345179_1911729747164423695_n_1e891414.jpg',
    category: 'event',
    authorName: 'Academic Affairs',
    dateLabel: 'Featured Story',
  },
];

export type LiveSessionProgram =
  | 'All Programs'
  | 'Certificate'
  | 'Diploma'
  | "Bachelor's Degree"
  | "Master's Degree";

export type LiveSessionStatus = 'live' | 'scheduled' | 'recorded';

export interface DefaultLiveSessionItem {
  id: string;
  title: string;
  program: LiveSessionProgram;
  schedule: string;
  instructor: string;
  cohort: string;
  status: LiveSessionStatus;
  description: string;
  streamUrl?: string;
}

export const LIVE_SESSION_PROGRAMS: LiveSessionProgram[] = [
  'All Programs',
  'Certificate',
  'Diploma',
  "Bachelor's Degree",
  "Master's Degree",
];

export const DEFAULT_LIVE_SESSIONS: DefaultLiveSessionItem[] = [
  {
    id: 'starter-live-1',
    title: 'Biblical Foundations of Strategic Leadership',
    program: "Bachelor's Degree",
    schedule: 'Saturday · 09:00 – 11:00 EAT',
    instructor: 'Dr. Samuel Bekele',
    cohort: 'BTh Distance Batch A',
    status: 'live',
    description:
      'Live theology lecture exploring Nehemiah, Exodus 18, and 1 Chronicles 12:32 to equip undergraduate leaders with strategic biblical governance and church administration skills.',
    streamUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  },
  {
    id: 'starter-live-2',
    title: 'Weekly Chapel: Understanding the Times (1 Chron. 12:32)',
    program: 'All Programs',
    schedule: 'Wednesday · 18:30 – 19:45 EAT',
    instructor: 'Faculty Leadership',
    cohort: 'All Campus Chapel & Forum',
    status: 'scheduled',
    description:
      'Corporate midweek worship, Scripture exposition, prayer for the nations, and open campus fellowship uniting distance and resident cohorts worldwide.',
    streamUrl: '',
  },
  {
    id: 'starter-live-3',
    title: 'Graduate Seminar: Global Missiology',
    program: "Master's Degree",
    schedule: 'Sunday · 14:00 – 16:00 EAT',
    instructor: 'Dr. Samuel Bekele',
    cohort: 'All Campus Chapel & Forum',
    status: 'scheduled',
    description:
      'Graduate seminar examining cross-cultural church planting, Majority World missions, contextualization, and strategic partnership development.',
    streamUrl: '',
  },
];

export const NATIONALITY_OPTIONS: string[] = [
  'Ethiopia (+251)',
  'Kenya (+254)',
  'Uganda (+256)',
  'Tanzania (+255)',
  'South Sudan (+211)',
  'Rwanda (+250)',
  'Sudan (+249)',
  'Eritrea (+291)',
  'Somalia (+252)',
  'Djibouti (+253)',
  'Nigeria (+234)',
  'Ghana (+233)',
  'South Africa (+27)',
  'Egypt (+20)',
  'United States (+1)',
  'Canada (+1)',
  'United Kingdom (+44)',
  'Germany (+49)',
  'Sweden (+46)',
  'Norway (+47)',
  'Netherlands (+31)',
  'Australia (+61)',
  'India (+91)',
  'South Korea (+82)',
  'United Arab Emirates (+971)',
  'Saudi Arabia (+966)',
  'Other International',
];

export const ACADEMIC_LEVEL_OPTIONS: string[] = [
  'Certificate Program',
  'Diploma Program',
  "Bachelor's Degree",
  "Master's Degree",
];

export type LearningModeKey = 'InClass' | 'ELearning' | 'Hybrid';

export const LEARNING_MODE_OPTIONS: {
  value: LearningModeKey;
  label: string;
  selectLabel: string;
  description: string;
}[] = [
  {
    value: 'InClass',
    label: 'In-Class (On-Campus)',
    selectLabel: 'In-Class (On-Campus Physical Classes)',
    description: 'Attend physical classroom lectures, chapel seminars, and cohort discussions on campus.',
  },
  {
    value: 'ELearning',
    label: 'E-Learning (100% Online)',
    selectLabel: 'E-Learning (Online Live & Self-Paced)',
    description: '100% online live stream sessions, protected video lectures, 15-chapter handbook, and quizzes.',
  },
  {
    value: 'Hybrid',
    label: 'Hybrid (In-Class & Online)',
    selectLabel: 'Hybrid (Both In-Class & E-Learning)',
    description: 'Full access to both physical campus classrooms and online live stream & E-learning modules.',
  },
];

export const STUDY_MODE_OPTIONS: string[] = LEARNING_MODE_OPTIONS.map((m) => m.selectLabel);

export function normalizeLearningMode(raw?: string): LearningModeKey {
  const val = (raw || '').toLowerCase();
  if (val.includes('hybrid') || val.includes('both')) return 'Hybrid';
  if (val === 'inclass' || val.includes('in-class') || val.includes('class learning') || val.includes('on-campus')) {
    return 'InClass';
  }
  return 'ELearning';
}

export const EDUCATION_LEVEL_OPTIONS: string[] = [
  'High School / Grade 12',
  'Certificate',
  'Diploma',
  "Bachelor's Degree",
  "Master's Degree",
  'Doctorate / PhD',
];

export const ID_DOCUMENT_TYPES: string[] = [
  'International Passport',
  'National ID / Fayda',
  'Kebele ID',
  "Driver's License",
];

export interface ElearningLectureItem {
  id: string;
  level: 'Certificate' | 'Diploma' | 'Degree' | 'Masters';
  courseCode: string;
  title: string;
  instructor: string;
  duration: string;
  youtubeId: string;
  moduleSummary: string;
  assignmentPrompt: string;
}

export const ELEARNING_SAMPLE_LECTURES: ElearningLectureItem[] = [
  {
    id: 'lec-cert-1',
    level: 'Certificate',
    courseCode: 'BSOT001',
    title: 'Introduction to Old Testament Survey',
    instructor: 'Dr. Samuel Bekele',
    duration: '42 min',
    youtubeId: 'aqz-KE-bpKQ',
    moduleSummary: 'Walks through the Law, Historical Books, Poetry, and Prophets with a focus on God’s redemptive covenant leading to Christ.',
    assignmentPrompt: 'Summarize the central covenant theme of Genesis 12:1–3 in 400 words and apply it to local church outreach.',
  },
  {
    id: 'lec-dip-1',
    level: 'Diploma',
    courseCode: 'TSH006',
    title: 'Foundations of Expository Homiletics',
    instructor: 'Rev. Dawit Mekonnen',
    duration: '48 min',
    youtubeId: 'aqz-KE-bpKQ',
    moduleSummary: 'Step-by-step sermon preparation: selecting a passage, discovering the exegetical idea, outlining points, and delivering with clarity.',
    assignmentPrompt: 'Submit a 1-page expository sermon outline on Psalm 23 including introduction, three main points, and pastoral application.',
  },
  {
    id: 'lec-deg-1',
    level: 'Degree',
    courseCode: 'TSH027',
    title: 'Biblical Hermeneutics & Sound Interpretation',
    instructor: 'Dr. Samuel Bekele',
    duration: '55 min',
    youtubeId: 'aqz-KE-bpKQ',
    moduleSummary: 'Principles of grammatical-historical interpretation, literary genres, Scripture interpreting Scripture, and guarding against misuse.',
    assignmentPrompt: 'Write a 900-word exegetical paper interpreting 1 Chronicles 12:32 within its historical context and modern church leadership.',
  },
  {
    id: 'lec-mas-1',
    level: 'Masters',
    courseCode: 'CCC 601',
    title: 'Foundations of Christian Counseling & Pastoral Care',
    instructor: 'Dr. Hanna Tadesse',
    duration: '60 min',
    youtubeId: 'aqz-KE-bpKQ',
    moduleSummary: 'Integrates biblical anthropology, theology, counseling ethics, and compassionate pastoral presence for trauma and family care.',
    assignmentPrompt: 'Prepare a 1,500-word case reflection outlining an ethical pastoral counseling plan integrating Scripture and supervised care.',
  },
  {
    id: 'lec-mas-2',
    level: 'Masters',
    courseCode: 'MI 501',
    title: 'Introduction to Global Missiology',
    instructor: 'Dr. Samuel Bekele',
    duration: '52 min',
    youtubeId: 'aqz-KE-bpKQ',
    moduleSummary: 'Explores the biblical theology of mission (Missio Dei), cross-cultural church planting, and urban evangelism strategies.',
    assignmentPrompt: 'Design a contextualized outreach profile for one unreached or urban community group in your region.',
  },
];

