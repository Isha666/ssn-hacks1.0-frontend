export const event = {
  name: "SSN Hacks 1.0",
  date: "9–10 January 2027",
  venue: "SSN College of Engineering",
  brochureUrl: "/ssn-hacks-sponsorship-brochure.pdf" as string | null,
};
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
