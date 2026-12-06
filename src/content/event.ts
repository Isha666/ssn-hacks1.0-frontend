export const event = {
  name: "SSN Hacks 1.0",
  date: "9–10 January 2027",
  venue: "SSN College of Engineering",
  brochureUrl: "/ssn-hacks-sponsorship-brochure.pdf" as string | null,
  eventStartAt: "2027-01-09T00:00:00+05:30" as string | null,
};

export interface EventTrack {
  id: string;
  number: string;
  name: string;
  description: string;
  accent: string;
}

export const tracks: readonly EventTrack[] = [
  {
    id: "ai-ml",
    number: "01",
    name: "AI & ML",
    description:
      "Intelligent systems, applied machine learning, and autonomous workflows built for real-world impact.",
    accent: "#7df4ff",
  },
  {
    id: "developer-tools",
    number: "02",
    name: "Developer Tools",
    description:
      "Tooling, infrastructure, debugging, and developer workflows that multiply engineering velocity.",
    accent: "#99dfff",
  },
  {
    id: "web3-blockchain",
    number: "03",
    name: "Web3 & Blockchain",
    description:
      "Decentralized protocols, verifiable systems, and programmable cryptographic rails.",
    accent: "#b899ff",
  },
  {
    id: "sustainability",
    number: "04",
    name: "Sustainability",
    description:
      "Climate intelligence, clean energy systems, and resource-efficient civic engineering.",
    accent: "#7ef5df",
  },
  {
    id: "gaming-xr",
    number: "05",
    name: "Gaming & XR",
    description:
      "Interactive worlds, spatial computing, real-time simulation, and immersive physics.",
    accent: "#c3a6ff",
  },
];

export interface EventMilestone {
  id: string;
  label: string;
  dateLabel: string;
  at: string | null;
  status: "confirmed" | "pending";
}

export const milestones: readonly EventMilestone[] = [
  {
    id: "ppt",
    label: "PPT submission",
    dateLabel: "Date pending",
    at: null,
    status: "pending",
  },
  {
    id: "finalists",
    label: "Finalist announcement",
    dateLabel: "Date pending",
    at: null,
    status: "pending",
  },
  {
    id: "start",
    label: "Event starts · Hacking begins",
    dateLabel: "09 JAN 2027 · 00:00 IST",
    at: "2027-01-09T00:00:00+05:30",
    status: "confirmed",
  },
  {
    id: "submission",
    label: "Project submission",
    dateLabel: "Date and time pending",
    at: null,
    status: "pending",
  },
  {
    id: "judging",
    label: "Judging",
    dateLabel: "Date and time pending",
    at: null,
    status: "pending",
  },
  {
    id: "closing",
    label: "Closing ceremony",
    dateLabel: "Date and time pending",
    at: null,
    status: "pending",
  },
];

export const facts = [
  {
    id: "date",
    label: "9–10 Jan 2027",
    value: "09–10",
    unit: "JANUARY 2027",
    eyebrow: "SAVE THE DATES",
    description: "SSN College of Engineering. Chennai.",
    color: "#c79cff",
  },
  {
    id: "duration",
    label: "24 hours",
    value: "24",
    unit: "HOURS TO BUILD",
    eyebrow: "MAKE EVERY SECOND COUNT",
    description: "Fresh problem statements. Build a working solution at SSN.",
    color: "#bd9dff",
  },
  {
    id: "finalists",
    label: "30 finalist teams",
    value: "30",
    unit: "FINALIST TEAMS",
    eyebrow: "THE OFFLINE FINALE",
    description: "Pitch your idea as a PPT. The top 30 teams advance.",
    color: "#9aefde",
  },
  {
    id: "members",
    label: "Up to 4 members",
    value: "4",
    unit: "MEMBERS · MAXIMUM",
    eyebrow: "BRING YOUR PEOPLE",
    description: "Bring your team. Different minds, one impossible idea.",
    color: "#afdff8",
  },
] as const;
