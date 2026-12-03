export const SENIORITY_LEVELS = ["C-Level", "VP", "Director", "Head of", "Manager"] as const;

export type Seniority = (typeof SENIORITY_LEVELS)[number];

export const DEPARTMENTS = ["Commercial & Sponsorship", "Marketing", "Ticketing"] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const DECISION_MAKER_SENIORITY: Seniority[] = ["C-Level", "VP", "Director", "Head of"];

type League = {
  id: string;
  name: string;
  sport: string;
  country: string;
  clubs: number;
  aliases: string[];
};

const LEAGUES: League[] = [
  league("premier_league", "Premier League", "football", "England", 20, ["epl", "english premier league"]),
  league("efl_l1", "EFL League One", "football", "England", 24, ["league one", "league 1", "english league one"]),
  league("spfl_l1", "Scottish League One", "football", "Scotland", 10, ["league one", "league 1", "scottish league one"]),
  league("la_liga", "La Liga", "football", "Spain", 20, ["laliga"]),
  league("bundesliga", "Bundesliga", "football", "Germany", 18, []),
  league("serie_a", "Serie A", "football", "Italy", 20, []),
  league("ligue_1", "Ligue 1", "football", "France", 18, ["ligue one"]),
  league("nba", "NBA", "basketball", "United States", 30, ["national basketball association"]),
  league("euroleague", "EuroLeague", "basketball", "Europe", 18, []),
  league("ipl", "Indian Premier League", "cricket", "India", 10, ["ipl"]),
  league("formula_1", "Formula 1", "motorsport", "International", 10, ["f1"]),
];

const ORG_CHART = [
  "Chief Commercial Officer",
  "Commercial Director",
  "Head of Commercial & Sponsorship",
  "Partnerships Manager",
  "Marketing Manager",
  "Head of Ticketing",
];

type RolePhrase = {
  phrases: string[];
  seniority?: Seniority[];
  departments?: Department[];
  assumed: boolean;
};

const ROLE_PHRASES: RolePhrase[] = [
  {
    phrases: ["decision-maker", "decision maker", "decision-makers", "decision makers", "leadership"],
    seniority: DECISION_MAKER_SENIORITY,
    assumed: true,
  },
  {
    phrases: ["commercial", "partnership", "partnerships", "sponsorship", "sponsor"],
    departments: ["Commercial & Sponsorship"],
    assumed: true,
  },
  { phrases: ["marketing"], departments: ["Marketing"], assumed: false },
  { phrases: ["ticketing", "tickets"], departments: ["Ticketing"], assumed: false },
];

// =========================================================================
// #region 1. ENTRY POINT
// Turn a loose phrase into league ids, seniority, and department tags
// =========================================================================

export function resolveLeague(query: string) {
  const needle = normalize(query);
  if (!needle) return { query, matches: [] as LeagueMatch[] };
  const scored = LEAGUES.flatMap((item) => {
    const score = leagueScore(item, needle);
    return score > 0 ? [{ item, score }] : [];
  });
  const best = Math.max(0, ...scored.map((row) => row.score));
  const matches = scored.filter((row) => row.score === best).map((row) => presentLeague(row.item));
  return { query, matches };
}

export function resolveRoleTaxonomy(query: string) {
  const needle = normalize(query);
  const seniority = new Set<Seniority>();
  const departments = new Set<Department>();
  let assumed = false;
  for (const phrase of ROLE_PHRASES) {
    if (!phrase.phrases.some((item) => needle.includes(normalize(item)))) continue;
    phrase.seniority?.forEach((level) => seniority.add(level));
    phrase.departments?.forEach((department) => departments.add(department));
    assumed = assumed || phrase.assumed;
  }
  const directSeniority = SENIORITY_LEVELS.find((level) => normalize(level) === needle);
  if (directSeniority) seniority.add(directSeniority);
  const directDepartment = DEPARTMENTS.find((department) => normalize(department) === needle);
  if (directDepartment) departments.add(directDepartment);
  return {
    query,
    seniority: [...seniority],
    departments: [...departments],
    assumed,
    note: assumed
      ? "State this mapping when you present the preview. Stored department tags are Commercial & Sponsorship, Marketing, and Ticketing."
      : undefined,
  };
}

export function resolveEntities(input: { league?: string; role?: string }) {
  const league = input.league ? resolveLeague(input.league) : undefined;
  const role = input.role ? resolveRoleTaxonomy(input.role) : undefined;
  if (league && league.matches.length > 1) {
    return {
      status: "clarification_needed" as const,
      reason: "ambiguous_league" as const,
      role,
      options: league.matches.map((match) => ({
        id: match.id,
        label: `${match.name} (${match.country} - ${match.clubs} clubs)`,
      })),
      instruction_to_agent:
        "Do not call preview_search or search_people yet. Present these options to the user and ask which league they mean.",
    };
  }
  return {
    status: "resolved" as const,
    league: league?.matches[0] ?? null,
    role: role ?? null,
  };
}

export function filterOptions() {
  return {
    seniority: SENIORITY_LEVELS,
    departments: DEPARTMENTS,
    decisionMakerSeniority: DECISION_MAKER_SENIORITY,
    leagues: LEAGUES.map(presentLeague),
  };
}

export function taxonomyDocument() {
  return {
    seniority: SENIORITY_LEVELS,
    decisionMakers: DECISION_MAKER_SENIORITY,
    departments: DEPARTMENTS,
    orgChart: ORG_CHART,
    leagues: LEAGUES.map(presentLeague),
    rules: [
      "League One is both EFL League One and Scottish League One. Ask which one.",
      "Premier League with football means the English Premier League.",
      "Map decision-makers to C-Level, VP, Director, and Head of, then say so.",
      "Map commercial, partnerships, and sponsorship to Commercial & Sponsorship.",
      "Call preview_search before create_list or reveal_contact.",
    ],
  };
}

export function classifyRole(role: string): { seniority: Seniority; department: Department | "Other" } {
  return { seniority: seniorityOf(role), department: departmentOf(role) };
}

export function leagueById(id: string) {
  return LEAGUES.find((item) => item.id === id) ?? null;
}

// #endregion

// =========================================================================
// #region 2. MATCHING
// Exact names beat shared aliases. Shared aliases stay ambiguous
// =========================================================================

type LeagueMatch = ReturnType<typeof presentLeague>;

function leagueScore(item: League, needle: string) {
  const name = normalize(item.name);
  if (name === needle) return 3;
  if (item.aliases.some((alias) => normalize(alias) === needle)) return 2;
  if (name.includes(needle) || needle.includes(name)) return 1;
  return 0;
}

function seniorityOf(role: string): Seniority {
  const text = role.toLowerCase();
  if (/\b(chief|ceo|cmo|cco)\b/.test(text)) return "C-Level";
  if (/\bvp\b/.test(text) || text.includes("vice president")) return "VP";
  if (text.includes("director")) return "Director";
  if (text.includes("head of")) return "Head of";
  return "Manager";
}

function departmentOf(role: string): Department | "Other" {
  const text = role.toLowerCase();
  if (text.includes("ticket")) return "Ticketing";
  if (text.includes("marketing")) return "Marketing";
  if (text.includes("commercial") || text.includes("sponsor") || text.includes("partner")) {
    return "Commercial & Sponsorship";
  }
  return "Other";
}

function presentLeague(item: League) {
  return {
    id: item.id,
    name: item.name,
    sport: item.sport,
    country: item.country,
    clubs: item.clubs,
  };
}

function league(
  id: string,
  name: string,
  sport: string,
  country: string,
  clubs: number,
  aliases: string[],
): League {
  return { id, name, sport, country, clubs, aliases };
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

// #endregion
