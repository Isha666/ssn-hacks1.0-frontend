// Content for the Submission, FAQ and Contact sections.
// Confirmed facts come from the sponsorship brochure; anything the organisers have not
// confirmed is phrased as pending instead of being invented.

export const submissionDemo = true;

export const tracks = [
  {
    id: "t1",
    code: "TRACK 01",
    name: "Track 01",
    glyph: "crystal",
    color: "#8ff3ff",
  },
  {
    id: "t2",
    code: "TRACK 02",
    name: "Track 02",
    glyph: "rings",
    color: "#b79cff",
  },
  {
    id: "t3",
    code: "TRACK 03",
    name: "Track 03",
    glyph: "wave",
    color: "#7dffc4",
  },
  {
    id: "t4",
    code: "TRACK 04",
    name: "Track 04",
    glyph: "cube",
    color: "#ffd27d",
  },
  {
    id: "t5",
    code: "TRACK 05",
    name: "Track 05",
    glyph: "galaxy",
    color: "#ff9be0",
  },
] as const;
export type TrackId = (typeof tracks)[number]["id"];

export const stackSuggestions = [
  "React",
  "Next.js",
  "Python",
  "FastAPI",
  "Node.js",
  "Flutter",
  "TensorFlow",
  "PyTorch",
  "PostgreSQL",
  "Firebase",
  "Three.js",
  "Solidity",
  "Arduino",
  "Rust",
] as const;

export const submissionSteps = [
  { id: "account", label: "Sign in", title: "Sign in with Google" },
  { id: "project", label: "Build", title: "Describe the build" },
  { id: "proof", label: "Proof", title: "Attach the proof" },
  { id: "transmit", label: "Transmit", title: "Seal and transmit" },
] as const;

export const faqCategories = [
  { id: "all", label: "Everything" },
  { id: "event", label: "The event" },
  { id: "teams", label: "Teams" },
  { id: "submission", label: "Submissions" },
  { id: "onsite", label: "On-site" },
] as const;
export type FaqCategory = (typeof faqCategories)[number]["id"];

export const faqs: {
  id: string;
  category: Exclude<FaqCategory, "all">;
  question: string;
  answer: string;
  pending?: boolean;
}[] = [
  {
    id: "what",
    category: "event",
    question: "What is SSN Hacks 1.0?",
    answer:
      "A 24-hour national-level hackathon at SSN College of Engineering on 9–10 January 2027, where developers, designers and innovators from across India build working solutions to real-world problems.",
  },
  {
    id: "format",
    category: "event",
    question: "How does the two-stage format work?",
    answer:
      "It starts with an online idea screening round: every team submits a PPT outlining its proposed solution. The top 30 teams advance to the offline hackathon at SSN for the 24-hour build.",
  },
  {
    id: "problems",
    category: "event",
    question: "Do we get the problem statements in advance?",
    answer:
      "No. Finalist teams are assigned fresh problem statements at the offline hackathon, so everyone starts the 24-hour sprint together.",
  },
  {
    id: "tracks",
    category: "event",
    question: "How many tracks are there?",
    answer:
      "Five technology tracks. Their names and scopes will be announced by the organisers.",
    pending: true,
  },
  {
    id: "prize",
    category: "event",
    question: "What can we win?",
    answer:
      "A total cash prize pool of ₹70,000, recognising innovation, technical execution and business potential. The split across positions will be announced.",
  },
  {
    id: "size",
    category: "teams",
    question: "How big can a team be?",
    answer:
      "Up to four members per team. The minimum team size will be confirmed with the registration details.",
  },
  {
    id: "who",
    category: "teams",
    question: "Who can participate?",
    answer:
      "Aspiring developers, innovators and technology enthusiasts from across India. Detailed eligibility will be published with registration.",
    pending: true,
  },
  {
    id: "fee",
    category: "teams",
    question: "Is there a registration fee?",
    answer:
      "Registration and fee details have not been announced yet. This website does not collect registrations or payments.",
    pending: true,
  },
  {
    id: "screening",
    category: "submission",
    question: "What do we submit for the screening round?",
    answer:
      "A PPT that explains your proposed solution. The template and deadline will be announced by the organisers.",
    pending: true,
  },
  {
    id: "final",
    category: "submission",
    question: "How do finalists submit their build?",
    answer:
      "Through the submission console on this page: the team lead signs in with Google, then adds the project summary, repository, demo and deck. The console is currently a frontend preview, so nothing is uploaded yet.",
  },
  {
    id: "mentors",
    category: "onsite",
    question: "Will there be mentors during the hackathon?",
    answer:
      "Yes. Dedicated mentorship, rapid prototyping and iterative product development are at the core of the offline round.",
  },
  {
    id: "stay",
    category: "onsite",
    question: "What about food, stay and what to bring?",
    answer:
      "Practical arrangements will be shared with the finalist teams before the event.",
    pending: true,
  },
];

export const contact = {
  email: "yukesh2310573@ssn.edu.in",
  organisers: [
    { name: "Yukesh D", phone: "7550251997", role: "Organiser" },
    { name: "Sandhya D", phone: "9840899063", role: "Organiser" },
  ],
  venue: "SSN College of Engineering",
  city: "Chennai",
  club: "SSN Coding Club",
} as const;
