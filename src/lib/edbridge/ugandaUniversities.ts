export type StudyFieldKey =
  | "computing"
  | "engineering"
  | "health"
  | "business"
  | "law"
  | "humanities"
  | "education"
  | "agriculture"
  | "sciences"
  | "design"
  | "hospitality"
  | "general";

export interface UniversityFaculty {
  id: string;
  name: string;
  shortName: string;
  field: StudyFieldKey;
}

export interface UgandaUniversity {
  id: string;
  name: string;
  shortName: string;
  category: "Public" | "Specialized" | "Private Chartered" | "Private";
  city: string;
  faculties: UniversityFaculty[];
}

export const EDUCATION_LEVELS = [
  { id: "Certificate", label: "Certificate", hint: "Technical or vocational certificate" },
  { id: "Diploma", label: "Diploma", hint: "Ordinary or higher diploma" },
  { id: "Undergraduate", label: "Undergraduate (Bachelor's)", hint: "Degree student" },
  { id: "Postgraduate Diploma", label: "Postgraduate Diploma", hint: "PGD programme" },
  { id: "Master's", label: "Master's", hint: "Graduate / MSc / MA / MBA" },
  { id: "PhD", label: "PhD / Doctorate", hint: "Doctoral research" },
  { id: "Alumni", label: "Alumni / Graduate", hint: "Graduated supporter or mentor" },
] as const;

export type EducationLevelId = (typeof EDUCATION_LEVELS)[number]["id"];

export function getYearOptionsForLevel(level: string): string[] {
  if (level === "Alumni")
    return ["Graduated (2020–2026)", "Graduated (2010–2019)", "Earlier Alumni"];
  if (level === "Certificate" || level === "Postgraduate Diploma") {
    return ["Year 1", "Year 2 / Final"];
  }
  if (level === "Diploma" || level === "Master's") {
    return ["Year 1", "Year 2", "Year 3 (Extension)"];
  }
  if (level === "PhD") return ["Year 1", "Year 2", "Year 3", "Year 4+", "Dissertation"];
  return ["Year 1", "Year 2", "Year 3", "Year 4", "Year 5 (Final)"];
}

export const STUDY_FIELD_LABEL: Record<StudyFieldKey, string> = {
  computing: "Computing & IT",
  engineering: "Engineering & Tech",
  health: "Health & Medicine",
  business: "Business & Commerce",
  law: "Law & Governance",
  humanities: "Humanities & Social Sciences",
  education: "Education",
  agriculture: "Agriculture & Environment",
  sciences: "Natural Sciences",
  design: "Art, Media & Design",
  hospitality: "Tourism & Hospitality",
  general: "General / Multidisciplinary",
};

export const COURSES_BY_FIELD: Record<StudyFieldKey, string[]> = {
  computing: [
    "Computer Science",
    "Software Engineering",
    "Information Technology",
    "Information Systems",
    "Data Science & Analytics",
    "Cyber Security",
    "Computer Engineering",
    "Artificial Intelligence",
    "Library & Information Science",
    "Records & Archives Management",
  ],
  engineering: [
    "Civil Engineering",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Telecommunications Engineering",
    "Computer Engineering",
    "Architecture",
    "Quantity Surveying",
    "Land Surveying & Geomatics",
    "Construction Management",
    "Industrial Engineering",
    "Automotive & Power Engineering",
  ],
  health: [
    "Medicine & Surgery (MBChB)",
    "Nursing",
    "Pharmacy",
    "Public Health",
    "Medical Laboratory Science",
    "Dental Surgery",
    "Midwifery",
    "Biomedical Engineering",
    "Environmental Health Science",
    "Optometry",
    "Clinical Medicine",
    "Radiography",
    "Veterinary Medicine",
  ],
  business: [
    "Business Administration (BBA)",
    "Commerce (BCom)",
    "Accounting & Finance",
    "Economics",
    "Procurement & Supply Chain Management",
    "Human Resource Management",
    "Marketing",
    "Banking & Financial Services",
    "Entrepreneurship & Small Business",
    "Business Statistics",
    "Actuarial Science",
    "Project Planning & Management",
    "International Business",
  ],
  law: [
    "Bachelor of Laws (LLB)",
    "Diploma in Legal Practice",
    "Human Rights & Governance",
    "Public Administration & Management",
    "International Relations & Diplomacy",
  ],
  humanities: [
    "Social Work & Social Administration (SWASA)",
    "Journalism & Mass Communication",
    "Development Studies",
    "Psychology",
    "Community Psychology",
    "Sociology",
    "Political Science",
    "Literature & Languages",
    "Ethics & Human Rights",
    "Peace & Conflict Studies",
    "Criminology & Penology",
  ],
  education: [
    "Education (Arts)",
    "Education (Sciences)",
    "Primary Education",
    "Early Childhood Education",
    "Special Needs Education",
    "Adult & Community Education",
    "Vocational & Technical Education",
    "Educational Management",
  ],
  agriculture: [
    "Agriculture",
    "Agribusiness Management",
    "Agricultural Engineering",
    "Agricultural Land Use & Management",
    "Forestry",
    "Environmental Science & Management",
    "Food Science & Technology",
    "Human Nutrition & Dietetics",
    "Animal Production & Technology",
    "Fisheries & Aquaculture",
  ],
  sciences: [
    "Mathematics",
    "Physics",
    "Chemistry",
    "Biology",
    "Biochemistry",
    "Biotechnology",
    "Microbiology",
    "Geology",
    "Industrial Chemistry",
    "Statistics",
    "Petroleum Geoscience",
  ],
  design: [
    "Industrial & Fine Art",
    "Graphic Design",
    "Fashion & Textile Design",
    "Interior Design",
    "Film, Video & Animation",
    "Music, Dance & Drama",
    "Multimedia & Visual Communication",
  ],
  hospitality: [
    "Tourism & Hospitality Management",
    "Hotel & Institutional Catering",
    "Leisure & Events Management",
    "Travel & Tourism Management",
  ],
  general: [
    "Interdisciplinary Studies",
    "Community Development",
    "Project Management",
    "Entrepreneurship",
    "Communication Studies",
  ],
};

const GENERAL_FACULTIES: UniversityFaculty[] = [
  {
    id: "computing",
    name: "Computing & Information Technology",
    shortName: "Computing & IT",
    field: "computing",
  },
  {
    id: "business",
    name: "Business, Economics & Management",
    shortName: "Business",
    field: "business",
  },
  {
    id: "health",
    name: "Health & Medical Sciences",
    shortName: "Health Sciences",
    field: "health",
  },
  {
    id: "engineering",
    name: "Engineering & Technology",
    shortName: "Engineering",
    field: "engineering",
  },
  {
    id: "humanities",
    name: "Humanities & Social Sciences",
    shortName: "Social Sciences",
    field: "humanities",
  },
  { id: "education", name: "Faculty of Education", shortName: "Education", field: "education" },
  { id: "law", name: "School of Law", shortName: "Law", field: "law" },
  {
    id: "agriculture",
    name: "Agriculture & Environment",
    shortName: "Agriculture",
    field: "agriculture",
  },
  { id: "sciences", name: "Natural & Applied Sciences", shortName: "Sciences", field: "sciences" },
];

export const UGANDA_UNIVERSITIES: UgandaUniversity[] = [
  {
    id: "makerere",
    name: "Makerere University",
    shortName: "Makerere",
    category: "Public",
    city: "Kampala",
    faculties: [
      {
        id: "cocis",
        name: "College of Computing & Information Sciences (CoCIS)",
        shortName: "CoCIS",
        field: "computing",
      },
      {
        id: "cedat",
        name: "College of Engineering, Design, Art & Technology (CEDAT)",
        shortName: "CEDAT",
        field: "engineering",
      },
      {
        id: "chuss",
        name: "College of Humanities & Social Sciences (CHUSS)",
        shortName: "CHUSS",
        field: "humanities",
      },
      {
        id: "caes",
        name: "College of Agricultural & Environmental Sciences (CAES)",
        shortName: "CAES",
        field: "agriculture",
      },
      {
        id: "conas",
        name: "College of Natural Sciences (CoNAS)",
        shortName: "CoNAS",
        field: "sciences",
      },
      {
        id: "cees",
        name: "College of Education & External Studies (CEES)",
        shortName: "CEES",
        field: "education",
      },
      {
        id: "cobams",
        name: "College of Business & Management Sciences (CoBAMS)",
        shortName: "CoBAMS",
        field: "business",
      },
      { id: "chs", name: "College of Health Sciences (CHS)", shortName: "CHS", field: "health" },
      {
        id: "covab",
        name: "College of Veterinary Medicine, Animal Resources & Biosecurity (CoVAB)",
        shortName: "CoVAB",
        field: "health",
      },
      { id: "law", name: "School of Law (SoL)", shortName: "School of Law", field: "law" },
      {
        id: "mtsifa",
        name: "Margaret Trowell School of Industrial & Fine Art",
        shortName: "Fine Art",
        field: "design",
      },
    ],
  },
  {
    id: "kyambogo",
    name: "Kyambogo University",
    shortName: "Kyambogo",
    category: "Public",
    city: "Kampala",
    faculties: [
      { id: "eng", name: "Faculty of Engineering", shortName: "Engineering", field: "engineering" },
      {
        id: "sci",
        name: "Faculty of Science & Computing",
        shortName: "Science & Computing",
        field: "computing",
      },
      { id: "edu", name: "Faculty of Education", shortName: "Education", field: "education" },
      {
        id: "somo",
        name: "School of Management & Entrepreneurship",
        shortName: "Management",
        field: "business",
      },
      {
        id: "arts",
        name: "Faculty of Arts & Humanities",
        shortName: "Arts & Humanities",
        field: "humanities",
      },
      {
        id: "art-design",
        name: "Faculty of Art & Industrial Design",
        shortName: "Art & Design",
        field: "design",
      },
      {
        id: "agri",
        name: "Faculty of Agriculture",
        shortName: "Agriculture",
        field: "agriculture",
      },
      {
        id: "spec-edu",
        name: "Faculty of Special Needs & Rehabilitation",
        shortName: "Special Needs",
        field: "education",
      },
    ],
  },
  {
    id: "mubs",
    name: "Makerere University Business School (MUBS)",
    shortName: "MUBS",
    category: "Specialized",
    city: "Kampala",
    faculties: [
      {
        id: "computing",
        name: "Faculty of Computing & Informatics",
        shortName: "Computing & Informatics",
        field: "computing",
      },
      { id: "commerce", name: "Faculty of Commerce", shortName: "Commerce", field: "business" },
      { id: "mgmt", name: "Faculty of Management", shortName: "Management", field: "business" },
      {
        id: "econ",
        name: "Faculty of Economics, Energy & Management Science",
        shortName: "Economics & Energy",
        field: "business",
      },
      {
        id: "marketing",
        name: "Faculty of Marketing & Hospitality Management",
        shortName: "Marketing & Hospitality",
        field: "hospitality",
      },
      {
        id: "entrepreneur",
        name: "Faculty of Entrepreneurship & Small Business Management",
        shortName: "Entrepreneurship",
        field: "business",
      },
      {
        id: "grad",
        name: "Graduate & Research Centre",
        shortName: "Graduate Centre",
        field: "business",
      },
    ],
  },
  {
    id: "must",
    name: "Mbarara University of Science and Technology (MUST)",
    shortName: "MUST",
    category: "Public",
    city: "Mbarara",
    faculties: [
      { id: "med", name: "Faculty of Medicine", shortName: "Medicine", field: "health" },
      {
        id: "cit",
        name: "Faculty of Computing & Informatics",
        shortName: "Computing",
        field: "computing",
      },
      { id: "sci", name: "Faculty of Science", shortName: "Science", field: "sciences" },
      {
        id: "applied",
        name: "Faculty of Applied Sciences & Technology",
        shortName: "Applied Sci & Tech",
        field: "engineering",
      },
      {
        id: "mgmt",
        name: "Faculty of Business & Management Sciences",
        shortName: "Business",
        field: "business",
      },
      {
        id: "inter",
        name: "Faculty of Interdisciplinary Studies",
        shortName: "Interdisciplinary",
        field: "humanities",
      },
    ],
  },
  {
    id: "ucu",
    name: "Uganda Christian University (UCU)",
    shortName: "UCU",
    category: "Private Chartered",
    city: "Mukono",
    faculties: [
      {
        id: "eng-design",
        name: "Faculty of Engineering, Design & Technology",
        shortName: "Engineering & Tech",
        field: "computing",
      },
      { id: "law", name: "School of Law", shortName: "School of Law", field: "law" },
      { id: "bus", name: "School of Business", shortName: "Business", field: "business" },
      {
        id: "med",
        name: "School of Medicine & Public Health",
        shortName: "Medicine",
        field: "health",
      },
      {
        id: "journalism",
        name: "School of Journalism, Media & Communication",
        shortName: "Journalism & Media",
        field: "humanities",
      },
      { id: "edu", name: "School of Education", shortName: "Education", field: "education" },
      {
        id: "soc",
        name: "School of Social Sciences",
        shortName: "Social Sciences",
        field: "humanities",
      },
      {
        id: "agri",
        name: "Faculty of Agricultural Sciences",
        shortName: "Agriculture",
        field: "agriculture",
      },
    ],
  },
  {
    id: "kiu",
    name: "Kampala International University (KIU)",
    shortName: "KIU",
    category: "Private Chartered",
    city: "Kampala / Ishaka",
    faculties: [
      {
        id: "comp",
        name: "School of Computing & Information Technology",
        shortName: "Computing & IT",
        field: "computing",
      },
      {
        id: "eng",
        name: "School of Engineering & Applied Sciences",
        shortName: "Engineering",
        field: "engineering",
      },
      {
        id: "health",
        name: "Faculty of Clinical Medicine & Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      { id: "law", name: "School of Law", shortName: "School of Law", field: "law" },
      {
        id: "bus",
        name: "College of Economics & Management",
        shortName: "Economics & Mgmt",
        field: "business",
      },
      {
        id: "edu",
        name: "College of Education, Open & Distance Learning",
        shortName: "Education",
        field: "education",
      },
      {
        id: "hum",
        name: "College of Humanities & Social Sciences",
        shortName: "Humanities",
        field: "humanities",
      },
    ],
  },
  {
    id: "iuiu",
    name: "Islamic University in Uganda (IUIU)",
    shortName: "IUIU",
    category: "Private Chartered",
    city: "Mbale / Kampala",
    faculties: [
      {
        id: "sci",
        name: "Faculty of Science & Computing",
        shortName: "Science & Computing",
        field: "computing",
      },
      { id: "law", name: "Faculty of Law", shortName: "Law", field: "law" },
      {
        id: "mgmt",
        name: "Faculty of Management Studies",
        shortName: "Management",
        field: "business",
      },
      { id: "edu", name: "Faculty of Education", shortName: "Education", field: "education" },
      {
        id: "health",
        name: "Faculty of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "arts",
        name: "Faculty of Arts & Social Sciences",
        shortName: "Arts & Social Sci",
        field: "humanities",
      },
    ],
  },
  {
    id: "busitema",
    name: "Busitema University",
    shortName: "Busitema",
    category: "Public",
    city: "Tororo / Busitema",
    faculties: [
      { id: "eng", name: "Faculty of Engineering", shortName: "Engineering", field: "engineering" },
      {
        id: "health",
        name: "Faculty of Health Sciences (Mbale)",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "agri",
        name: "Faculty of Agriculture & Animal Sciences",
        shortName: "Agriculture",
        field: "agriculture",
      },
      {
        id: "sci-edu",
        name: "Faculty of Science & Education",
        shortName: "Science & Education",
        field: "education",
      },
      {
        id: "mgmt",
        name: "Faculty of Management Sciences",
        shortName: "Management",
        field: "business",
      },
      {
        id: "nat",
        name: "Faculty of Natural Resources & Economics",
        shortName: "Natural Resources",
        field: "agriculture",
      },
    ],
  },
  {
    id: "gulu",
    name: "Gulu University",
    shortName: "Gulu",
    category: "Public",
    city: "Gulu",
    faculties: [
      { id: "med", name: "Faculty of Medicine", shortName: "Medicine", field: "health" },
      {
        id: "agri",
        name: "Faculty of Agriculture & Environment",
        shortName: "Agriculture",
        field: "agriculture",
      },
      {
        id: "sci",
        name: "Faculty of Science & Computing",
        shortName: "Science & Computing",
        field: "computing",
      },
      {
        id: "bus",
        name: "Faculty of Business & Development Studies",
        shortName: "Business",
        field: "business",
      },
      {
        id: "edu",
        name: "Faculty of Education & Humanities",
        shortName: "Education",
        field: "education",
      },
      { id: "law", name: "Faculty of Law", shortName: "Law", field: "law" },
    ],
  },
  {
    id: "kabale",
    name: "Kabale University",
    shortName: "Kabale",
    category: "Public",
    city: "Kabale",
    faculties: GENERAL_FACULTIES.slice(0, 8),
  },
  {
    id: "lira",
    name: "Lira University",
    shortName: "Lira",
    category: "Public",
    city: "Lira",
    faculties: [
      {
        id: "health",
        name: "Faculty of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "mgmt",
        name: "Faculty of Management Sciences",
        shortName: "Management",
        field: "business",
      },
      {
        id: "computing",
        name: "Faculty of Computing & Information Sciences",
        shortName: "Computing",
        field: "computing",
      },
      { id: "edu", name: "Faculty of Education", shortName: "Education", field: "education" },
    ],
  },
  {
    id: "muni",
    name: "Muni University",
    shortName: "Muni",
    category: "Public",
    city: "Arua",
    faculties: [
      {
        id: "techno",
        name: "Faculty of Technoscience",
        shortName: "Technoscience",
        field: "computing",
      },
      {
        id: "health",
        name: "Faculty of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "mgmt",
        name: "Faculty of Management Science",
        shortName: "Management",
        field: "business",
      },
      { id: "edu", name: "Faculty of Education", shortName: "Education", field: "education" },
      {
        id: "agri",
        name: "Faculty of Agriculture & Environmental Science",
        shortName: "Agriculture",
        field: "agriculture",
      },
    ],
  },
  {
    id: "soroti",
    name: "Soroti University",
    shortName: "Soroti",
    category: "Public",
    city: "Soroti",
    faculties: [
      {
        id: "health",
        name: "School of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "eng",
        name: "School of Engineering & Technology",
        shortName: "Engineering & Tech",
        field: "engineering",
      },
      {
        id: "sci",
        name: "School of Pure & Applied Sciences",
        shortName: "Applied Sciences",
        field: "sciences",
      },
    ],
  },
  {
    id: "mmu",
    name: "Mountains of the Moon University",
    shortName: "MMU",
    category: "Public",
    city: "Fort Portal",
    faculties: GENERAL_FACULTIES.slice(0, 7),
  },
  {
    id: "umu",
    name: "Uganda Martyrs University (UMU)",
    shortName: "UMU",
    category: "Private Chartered",
    city: "Nkozi",
    faculties: [
      {
        id: "built",
        name: "Faculty of the Built Environment",
        shortName: "Built Environment",
        field: "engineering",
      },
      {
        id: "sci",
        name: "Faculty of Science & Computing",
        shortName: "Science & Computing",
        field: "computing",
      },
      {
        id: "bus",
        name: "Faculty of Business Administration & Management",
        shortName: "Business",
        field: "business",
      },
      {
        id: "agri",
        name: "Faculty of Agriculture",
        shortName: "Agriculture",
        field: "agriculture",
      },
      { id: "edu", name: "Faculty of Education", shortName: "Education", field: "education" },
      {
        id: "ethics",
        name: "School of Arts & Social Sciences",
        shortName: "Arts & Social Sci",
        field: "humanities",
      },
    ],
  },
  {
    id: "nkumba",
    name: "Nkumba University",
    shortName: "Nkumba",
    category: "Private Chartered",
    city: "Entebbe",
    faculties: [
      {
        id: "comp",
        name: "School of Computing & Informatics",
        shortName: "Computing",
        field: "computing",
      },
      {
        id: "bus",
        name: "School of Business Administration",
        shortName: "Business",
        field: "business",
      },
      { id: "law", name: "School of Law", shortName: "Law", field: "law" },
      {
        id: "art",
        name: "School of Industrial, Commercial Art & Design",
        shortName: "Art & Design",
        field: "design",
      },
      {
        id: "hosp",
        name: "School of Hospitality & Tourism",
        shortName: "Hospitality",
        field: "hospitality",
      },
      {
        id: "soc",
        name: "School of Social Sciences",
        shortName: "Social Sciences",
        field: "humanities",
      },
    ],
  },
  {
    id: "ndejje",
    name: "Ndejje University",
    shortName: "Ndejje",
    category: "Private Chartered",
    city: "Luweero / Kampala",
    faculties: GENERAL_FACULTIES.slice(0, 7),
  },
  {
    id: "bugema",
    name: "Bugema University",
    shortName: "Bugema",
    category: "Private Chartered",
    city: "Luweero",
    faculties: GENERAL_FACULTIES.slice(0, 7),
  },
  {
    id: "bsu",
    name: "Bishop Stuart University",
    shortName: "BSU",
    category: "Private Chartered",
    city: "Mbarara",
    faculties: GENERAL_FACULTIES.slice(0, 8),
  },
  {
    id: "victoria",
    name: "Victoria University",
    shortName: "Victoria Univ.",
    category: "Private Chartered",
    city: "Kampala",
    faculties: [
      {
        id: "sci-tech",
        name: "Faculty of Science & Technology",
        shortName: "Science & Tech",
        field: "computing",
      },
      {
        id: "bus",
        name: "Faculty of Business & Management",
        shortName: "Business",
        field: "business",
      },
      {
        id: "health",
        name: "Faculty of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "hum",
        name: "Faculty of Humanities & Social Sciences",
        shortName: "Humanities",
        field: "humanities",
      },
    ],
  },
  {
    id: "iuea",
    name: "International University of East Africa (IUEA)",
    shortName: "IUEA",
    category: "Private Chartered",
    city: "Kampala",
    faculties: [
      { id: "eng", name: "Faculty of Engineering", shortName: "Engineering", field: "engineering" },
      {
        id: "sci-tech",
        name: "Faculty of Science & Technology",
        shortName: "Science & Tech",
        field: "computing",
      },
      {
        id: "bus",
        name: "Faculty of Business & Management",
        shortName: "Business",
        field: "business",
      },
      { id: "law", name: "Faculty of Law", shortName: "Law", field: "law" },
    ],
  },
  {
    id: "isbat",
    name: "ISBAT University",
    shortName: "ISBAT",
    category: "Private Chartered",
    city: "Kampala",
    faculties: [
      {
        id: "ict",
        name: "Faculty of Information & Communication Technology",
        shortName: "ICT",
        field: "computing",
      },
      { id: "eng", name: "Faculty of Engineering", shortName: "Engineering", field: "engineering" },
      {
        id: "bus",
        name: "Faculty of Business & Commerce",
        shortName: "Business",
        field: "business",
      },
      {
        id: "health",
        name: "Faculty of Health Sciences",
        shortName: "Health Sciences",
        field: "health",
      },
    ],
  },
  {
    id: "cavendish",
    name: "Cavendish University Uganda",
    shortName: "Cavendish",
    category: "Private",
    city: "Kampala",
    faculties: GENERAL_FACULTIES.slice(0, 7),
  },
  {
    id: "clarke",
    name: "Clarke International University",
    shortName: "CIU",
    category: "Private",
    city: "Kampala",
    faculties: [
      {
        id: "health",
        name: "School of Nursing, Midwifery & Public Health",
        shortName: "Health Sciences",
        field: "health",
      },
      {
        id: "bus",
        name: "School of Business & Applied Technology",
        shortName: "Business & Tech",
        field: "business",
      },
    ],
  },
  {
    id: "kampala-u",
    name: "Kampala University",
    shortName: "Kampala Univ.",
    category: "Private Chartered",
    city: "Kampala",
    faculties: GENERAL_FACULTIES.slice(0, 8),
  },
  {
    id: "muteesa",
    name: "Muteesa I Royal University",
    shortName: "Muteesa I",
    category: "Private Chartered",
    city: "Masaka / Mengo",
    faculties: GENERAL_FACULTIES.slice(0, 7),
  },
  {
    id: "unik",
    name: "University of Kisubi (UniK)",
    shortName: "UniK",
    category: "Private Chartered",
    city: "Entebbe / Kisubi",
    faculties: GENERAL_FACULTIES.slice(0, 6),
  },
  {
    id: "other-ug",
    name: "Other University / Tertiary Institute in Uganda",
    shortName: "Other Institution",
    category: "Private",
    city: "Uganda",
    faculties: GENERAL_FACULTIES,
  },
];

export function findUniversity(id?: string): UgandaUniversity | undefined {
  if (!id) return undefined;
  return UGANDA_UNIVERSITIES.find((u) => u.id === id);
}

/**
 * Normalizes a custom or selected course string so peers who type slight variations
 * (e.g. "BSc Computer Science" vs "Computer Science") map into the same network bucket.
 */
export function normalizeCourseKey(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(
        /\b(bachelor|bsc|ba|bcom|bba|diploma|certificate|masters|msc|ma|phd|of|in|and|with|science|arts|hons|honours)\b/g,
        " ",
      )
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "general"
  );
}

export function inferStudyFieldFromCourse(
  raw: string,
  fallback: StudyFieldKey = "general",
): StudyFieldKey {
  const lower = raw.toLowerCase();
  if (/comput|softwar|data|cyber|info(rmation)?\s*(tech|sys)|ai\b|network/.test(lower))
    return "computing";
  if (/engin|archit|survey|construct|telecom|civil|electr|mech/.test(lower)) return "engineering";
  if (/med(icine|ical)?|nurs|pharm|midwi|health|dent|clinic|vet|radiog|biomed/.test(lower))
    return "health";
  if (
    /busin|comm(erce)?|account|financ|econ|procure|market|bank|human resource|entrep|statist/.test(
      lower,
    )
  )
    return "business";
  if (/\blaw\b|legal|llb|govern|diploma(cy)?/.test(lower)) return "law";
  if (/educ|teach|pedagog|special need/.test(lower)) return "education";
  if (/agric|forest|food|nutri|fish|envir|animal/.test(lower)) return "agriculture";
  if (/art|design|fashion|film|animat|music|drama/.test(lower)) return "design";
  if (/touris|hotel|hospit|cater|event/.test(lower)) return "hospitality";
  if (/math|physic|chem|biolo|bioch|geol|microb/.test(lower)) return "sciences";
  if (/social|journal|psych|communic|develop|polit|peace|sociol|litera/.test(lower))
    return "humanities";
  return fallback;
}

export function buildAutoHeadline(params: {
  course?: string;
  educationLevel?: string;
  universityShort?: string;
  year?: string;
}): string {
  const parts: string[] = [];
  if (params.course?.trim()) parts.push(params.course.trim());
  else if (params.educationLevel?.trim()) parts.push(params.educationLevel.trim());
  if (params.year?.trim() && !parts.join(" ").includes(params.year.trim())) {
    parts.push(params.year.trim());
  }
  const left = parts.join(" · ");
  if (left && params.universityShort) return `${left} at ${params.universityShort}`.slice(0, 150);
  if (left) return left.slice(0, 150);
  if (params.universityShort) return `Member at ${params.universityShort}`.slice(0, 150);
  return "Verified Ed-Bridge member";
}
