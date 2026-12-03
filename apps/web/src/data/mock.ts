export type Person = {
  id: string; name: string; role: string; born: string; died?: string;
  initials: string; tone: string; visibility: "ADMINS_ONLY" | "SELECTED_MEMBERS" | "ALL_MEMBERS";
};

export const families = [
  { id: "andrian", name: "Famille Andrian", members: 8, people: 126, updated: "Aujourd'hui" },
  { id: "rakoto", name: "Famille Rakoto", members: 5, people: 84, updated: "Hier" },
];

export const people: Person[] = [
  { id: "p1", name: "Jean Andrian", role: "Grand-père", born: "1932", died: "2011", initials: "JA", tone: "sage", visibility: "ALL_MEMBERS" },
  { id: "p2", name: "Marie Razafy", role: "Grand-mère", born: "1938", died: "2018", initials: "MR", tone: "rose", visibility: "ALL_MEMBERS" },
  { id: "p3", name: "Hery Andrian", role: "Père", born: "1962", initials: "HA", tone: "blue", visibility: "ALL_MEMBERS" },
  { id: "p4", name: "Voahirana", role: "Mère", born: "1967", initials: "V", tone: "peach", visibility: "SELECTED_MEMBERS" },
  { id: "p5", name: "Mika Andrian", role: "Vous", born: "1995", initials: "MA", tone: "lavender", visibility: "ALL_MEMBERS" },
  { id: "p6", name: "Fara Andrian", role: "Sœur", born: "1998", initials: "FA", tone: "mint", visibility: "ALL_MEMBERS" },
];

export const activities = [
  { initials: "FA", tone: "mint", title: "Fara Andrian", action: "a ajouté une photo à", target: "Jean Andrian", time: "Il y a 24 min" },
  { initials: "HR", tone: "blue", title: "Hery Rakoto", action: "a proposé une modification pour", target: "Voahirana", time: "Il y a 2 h" },
  { initials: "MA", tone: "lavender", title: "Mika Andrian", action: "a ajouté un événement :", target: "Réunion familiale 2026", time: "Hier" },
];

export const events = [
  { date: "14", month: "DÉC", title: "Anniversaire de Marie", detail: "Famille Andrian · 10:00", type: "birthday" },
  { date: "21", month: "DÉC", title: "Réunion familiale", detail: "Antananarivo · 12:00", type: "family" },
  { date: "03", month: "JAN", title: "Anniversaire de Hery", detail: "Famille Andrian", type: "birthday" },
];
