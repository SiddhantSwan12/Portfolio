// Single source of truth for portfolio content.

export const siteUrl = "https://siddhantswan.vercel.app";

export const profile = {
  name: "Siddhant Swan",
  role: "Software engineer working on backend systems and applied AI.",
  headline: "Software engineer, backend and applied AI",
  email: "swansiddhant9@gmail.com",
  resumeUrl: "/resume.pdf",
};

/** The drone capture behind the hero. Counts are per tracked identity, from the published results. */
export const capture = {
  roadUsers: 947,
  motorcycles: 470,
  cars: 213,
  people: 233,
  seconds: 399,
  length: "six minutes and 39 seconds",
  live: "https://traffic-analysis-agent.vercel.app",
  repo: "https://github.com/SiddhantSwan12/Traffic_Analysis_Agent",
};

/** The sections, in page order. The header, the menu and the About sign link to them by `id`. */
export const sections = [
  { id: "about", label: "About" },
  { id: "traffic-intelligence", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "contributions", label: "Contributions" },
  { id: "education", label: "Education" },
  { id: "certificates", label: "Certificates" },
  { id: "contact", label: "Contact" },
];

export const about = [
  "I’m a software engineer in Pune. I studied electronics and telecommunication, and taught myself most of the software I write.",
  "I build backend systems and applied AI end to end: the model, the API, the tests and the page you open.",
];

export type SocialLink = { label: string; href: string };
export const socials: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/SiddhantSwan12" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/siddhantswan/" },
  { label: "X", href: "https://x.com/Siddhant_Swan" },
  { label: "Instagram", href: "https://www.instagram.com/siddhant.swan/" },
];

export type Experience = {
  org: string;
  role: string;
  period: string;
  location: string;
  /** What the milestone reads. Months count both ends of the period. */
  stone: { year: string; months: number };
  bullets: string[];
};

export const experiences: Experience[] = [
  {
    org: "Enovate IT Outsourcing Pvt. Ltd.",
    role: "Python Developer Intern",
    period: "Jan to Mar 2026",
    location: "Pune",
    stone: { year: "2026", months: 3 },
    bullets: [
      "Built and extended 5+ backend features in a production codebase with Python, FastAPI and Django REST Framework, under senior-engineer guidance.",
      "Debugged and refactored 3 DRF API endpoints, cutting average response time by ~20% and improving readability for long-term maintenance.",
      "Delivered across 2 agile sprints with daily standups, shipping assigned tasks on schedule through the 3-month contract.",
    ],
  },
  {
    org: "Geeks Solutions",
    role: "SOC Analyst Intern",
    period: "Jul to Dec 2025",
    location: "Nashik",
    stone: { year: "2025", months: 6 },
    bullets: [
      "Monitored and triaged SIEM-flagged security alerts daily, averaging 80+ alerts a week across multiple threat categories.",
      "Wrote Python scripts to automate parts of the log-review process, reducing time spent on manual checks by ~35%.",
      "Applied Cyber Threat Intelligence (arcX CTI 101) in daily analyst work, reviewing 500+ log entries over the internship.",
    ],
  },
  {
    org: "Grant Thornton China (致同)",
    role: "Business Development Outreach Consultant",
    period: "Oct to Nov 2024",
    location: "Remote",
    stone: { year: "2024", months: 2 },
    bullets: [
      "Ran outreach research targeting prospective clients across APAC markets.",
      "Drafted prospect lists and briefing notes used by senior consultants for client conversations.",
      "Worked cross-culturally across India–China time zones.",
    ],
  },
  {
    org: "Mignited Technologies and Solutions Pvt. Ltd.",
    role: "Intern",
    period: "Jul to Aug 2024",
    location: "Pune",
    stone: { year: "2024", months: 2 },
    bullets: ["Early hands-on software internship."],
  },
];

/** Projects with an exhibit of their own on the page, in page order. */
export const exhibits = [
  { id: "traffic-intelligence", name: "Traffic Intelligence" },
  { id: "securewallet", name: "SecureWallet" },
  { id: "quorum", name: "Quorum" },
  { id: "opendictate", name: "OpenDictate" },
];

export type Project = {
  id: string;
  name: string;
  year: string;
  description: string;
  stack: string;
  href?: string;
  repo: string;
  note?: string;
};

export const moreProjects: Project[] = [
  {
    id: "athena",
    name: "Athena.ai",
    year: "2025",
    description:
      "One assistant for finance, health and education questions. It routes each question to the right domain with 90% classification accuracy and answers in under 300 ms, by text or voice.",
    stack: "Next.js, Python, LangChain, FastAPI, Supabase, Gemini, Tavily",
    href: "https://atheenaai.vercel.app",
    repo: "https://github.com/SiddhantSwan12/Athena_AI",
  },
  {
    id: "fairwork",
    name: "FairWork",
    year: "2025",
    description:
      "A freelance marketplace where a smart contract on the Polygon Amoy testnet holds the money in escrow, and a Python AI pipeline helps settle disputes.",
    stack: "Next.js, Python, Solidity, Polygon, XMTP, Supabase, IPFS",
    href: "https://fair-work-escrow.onrender.com",
    repo: "https://github.com/SiddhantSwan12/AI_Boomi_fair_work",
    note: "The free server sleeps, so the first visit can take a minute or so.",
  },
  {
    id: "quant",
    name: "Quant Analytics Dashboard",
    year: "2025",
    description:
      "Pairs trading on live Binance Futures ticks: streamed over WebSockets, resampled into candles, then tested for hedge ratio, z-score, rolling correlation and stationarity, with threshold alerts.",
    stack: "Python, Streamlit, pandas, SQLite, Plotly, statsmodels, Groq",
    href: "https://siddhantswan.streamlit.app",
    repo: "https://github.com/SiddhantSwan12/quant_analytics_application",
    note: "If the app is asleep, press its wake-up button and give it a moment.",
  },
  {
    id: "communityai",
    name: "CommunityAI",
    year: "2024",
    description:
      "Transcribes meetings into minutes and action items at about 90% accuracy. Its Discord bot cut manual moderation work by 70%.",
    stack: "React, Python, FastAPI, Whisper, Streamlit, Discord API",
    repo: "https://github.com/SanvedN/communityAI",
    note: "Archived. The code is public; there is no hosted version.",
  },
];

/** Pull requests merged into repositories that belong to other people. */
export const contributions = [
  {
    name: "Moss",
    repo: "usemoss/moss",
    number: 373,
    title: "A Vercel AI SDK cookbook for Moss",
    description:
      "Moss is an open-source retrieval and inference engine for AI agents. I wrote the worked example that gives a Vercel AI SDK agent its search: a script that seeds an index, a command-line agent with streaming, and the setup guide.",
    merged: "July 2026",
    href: "https://github.com/usemoss/moss/pull/373",
  },
  {
    name: "Slingshot",
    repo: "Sravan1011/Slingshot",
    number: 1,
    title: "Anomaly detection for a student wellness dashboard",
    description: "A team project. I added an Isolation Forest model, the data and training pipeline behind it, and AI-written notes for counsellors.",
    merged: "February 2026",
    href: "https://github.com/Sravan1011/Slingshot/pull/1",
  },
];

export const skillGroups: { label: string; items: string[] }[] = [
  {
    label: "Languages",
    items: ["Python", "JavaScript", "TypeScript", "SQL", "C++", "Bash", "Solidity"],
  },
  {
    label: "Frontend",
    items: ["React", "Next.js", "shadcn/ui", "Tailwind CSS", "Framer Motion", "GSAP", "React Three Fiber"],
  },
  {
    label: "Backend",
    items: ["FastAPI", "Django", "DRF", "Node.js", "REST APIs", "WebSockets", "PostgreSQL", "MongoDB", "Redis"],
  },
  {
    label: "AI / ML",
    items: ["LLMs", "PyTorch", "TensorFlow", "LangChain", "OpenCV", "Object detection", "NLP"],
  },
  {
    label: "Cloud & DevOps",
    items: ["Docker", "AWS", "Supabase", "IPFS", "Git", "GitHub", "Linux"],
  },
  {
    label: "Testing",
    items: ["Pytest", "Postman", "Functional testing", "Edge cases"],
  },
];

export const education = {
  school: "Vishwakarma Institute of Technology (VIT Pune)",
  degree: "B.Tech, Electronics & Telecommunication Engineering",
  period: "Nov 2022 to May 2026",
  gpa: "8.31 / 10",
  location: "Pune",
};

/** The degree as a bus route, one stop a year. */
export const route = [
  { year: "2022", title: "Joined VIT Pune", text: "In November, for electronics and telecommunication." },
  { year: "2023", title: "Won a silver medal", text: "At Technoxian World Robotics, with a line-following robot." },
  { year: "2024", title: "First internships", text: "Mignited Technologies in Pune, then Grant Thornton China, remotely." },
  { year: "2025", title: "SOC analyst", text: "Six months triaging security alerts at Geeks Solutions." },
  { year: "2026", title: "Graduated", text: "In May, after three months as a Python developer at Enovate IT." },
];

/** `href` is the issuer's public page for the credential; leave it out when there is none. */
export const certifications: { title: string; issuer: string; year: string; href?: string; award?: boolean }[] = [
  {
    title: "McKinsey Forward Program",
    issuer: "McKinsey & Company",
    year: "2026",
    href: "https://www.credly.com/badges/ace176dd-7700-43ca-83c2-703040853557/public_url",
  },
  {
    title: "Data Visualization",
    issuer: "LinkedIn Learning",
    year: "2026",
    href: "https://www.linkedin.com/learning/certificates/56310ee60dd63567c34b0769b3559f961a80613ef01ba8c5f4989a025b4be089",
  },
  {
    title: "Python for Data Professionals in Finance",
    issuer: "LinkedIn Learning",
    year: "2026",
    href: "https://www.linkedin.com/learning/certificates/19b3cdd5e7dcedc587ebf98a94e36a9074eb37096229a686310880cba3b358d7",
  },
  { title: "Cyber Threat Intelligence 101", issuer: "arcX", year: "2025" },
  {
    title: "IBM DevOps & Software Engineering",
    issuer: "Coursera",
    year: "2025",
    href: "https://www.coursera.org/account/accomplishments/professional-cert/XPSHB43GSZX8",
  },
  {
    title: "Deep Learning Certification",
    issuer: "NVIDIA",
    year: "2024",
    href: "https://learn.nvidia.com/certificates?id=sxITnY1kRN-ya1qv7BqH7Q",
  },
  { title: "Advanced Quantum Computing, QxQ", issuer: "Qubit by Qubit, Google", year: "2024" },
  { title: "Technoxian World Robotics, silver medal", issuer: "Award for a line-following robot", year: "2023", award: true },
];

