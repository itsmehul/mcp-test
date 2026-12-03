import type { ORG_KINDS } from "./schema";

export type OrgKind = (typeof ORG_KINDS)[number];

export type OrganisationSeed = {
  id: string;
  name: string;
  sport: string;
  league: string;
  country: string;
  region: string;
  city: string;
  kind: OrgKind;
};

const ROLES = [
  "Commercial Director",
  "Partnerships Manager",
  "Head of Ticketing",
] as const;

const FIRST_NAMES = [
  "Amelia",
  "Noah",
  "Priya",
  "Jonas",
  "Leila",
  "Mateo",
  "Hana",
  "Owen",
  "Sofia",
  "Kenji",
];

const LAST_NAMES = [
  "Adler",
  "Okoye",
  "Berg",
  "Costa",
  "Rahman",
  "Ito",
  "Moreau",
  "Singh",
  "Keller",
  "Duarte",
];

export const ORGANISATIONS: OrganisationSeed[] = [
  org("arsenal", "Arsenal", "football", "Premier League", "United Kingdom", "Europe", "London", "club"),
  org("manchester-city", "Manchester City", "football", "Premier League", "United Kingdom", "Europe", "Manchester", "club"),
  org("liverpool", "Liverpool", "football", "Premier League", "United Kingdom", "Europe", "Liverpool", "club"),
  org("chelsea", "Chelsea", "football", "Premier League", "United Kingdom", "Europe", "London", "club"),
  org("tottenham", "Tottenham Hotspur", "football", "Premier League", "United Kingdom", "Europe", "London", "club"),
  org("real-madrid", "Real Madrid", "football", "La Liga", "Spain", "Europe", "Madrid", "club"),
  org("barcelona", "FC Barcelona", "football", "La Liga", "Spain", "Europe", "Barcelona", "club"),
  org("atletico", "Atletico Madrid", "football", "La Liga", "Spain", "Europe", "Madrid", "club"),
  org("bayern", "Bayern Munich", "football", "Bundesliga", "Germany", "Europe", "Munich", "club"),
  org("dortmund", "Borussia Dortmund", "football", "Bundesliga", "Germany", "Europe", "Dortmund", "club"),
  org("juventus", "Juventus", "football", "Serie A", "Italy", "Europe", "Turin", "club"),
  org("inter", "Inter Milan", "football", "Serie A", "Italy", "Europe", "Milan", "club"),
  org("psg", "Paris Saint-Germain", "football", "Ligue 1", "France", "Europe", "Paris", "club"),
  org("premier-league", "Premier League", "football", "Premier League", "United Kingdom", "Europe", "London", "league"),
  org("la-liga", "La Liga", "football", "La Liga", "Spain", "Europe", "Madrid", "league"),
  org("uefa", "UEFA", "football", "UEFA", "Switzerland", "Europe", "Nyon", "federation"),
  org("lakers", "Los Angeles Lakers", "basketball", "NBA", "United States", "North America", "Los Angeles", "club"),
  org("celtics", "Boston Celtics", "basketball", "NBA", "United States", "North America", "Boston", "club"),
  org("warriors", "Golden State Warriors", "basketball", "NBA", "United States", "North America", "San Francisco", "club"),
  org("bucks", "Milwaukee Bucks", "basketball", "NBA", "United States", "North America", "Milwaukee", "club"),
  org("nba", "National Basketball Association", "basketball", "NBA", "United States", "North America", "New York", "league"),
  org("euroleague", "EuroLeague", "basketball", "EuroLeague", "Spain", "Europe", "Barcelona", "league"),
  org("real-madrid-basket", "Real Madrid Baloncesto", "basketball", "EuroLeague", "Spain", "Europe", "Madrid", "club"),
  org("all-blacks", "New Zealand Rugby", "rugby", "Rugby Championship", "New Zealand", "Oceania", "Wellington", "federation"),
  org("springboks", "South Africa Rugby", "rugby", "Rugby Championship", "South Africa", "Africa", "Cape Town", "federation"),
  org("leinster", "Leinster Rugby", "rugby", "United Rugby Championship", "Ireland", "Europe", "Dublin", "club"),
  org("toulouse", "Stade Toulousain", "rugby", "Top 14", "France", "Europe", "Toulouse", "club"),
  org("saracens", "Saracens", "rugby", "Premiership Rugby", "United Kingdom", "Europe", "London", "club"),
  org("world-rugby", "World Rugby", "rugby", "World Rugby", "Ireland", "Europe", "Dublin", "federation"),
  org("mumbai-indians", "Mumbai Indians", "cricket", "Indian Premier League", "India", "Asia", "Mumbai", "club"),
  org("chennai", "Chennai Super Kings", "cricket", "Indian Premier League", "India", "Asia", "Chennai", "club"),
  org("ipl", "Indian Premier League", "cricket", "Indian Premier League", "India", "Asia", "Mumbai", "league"),
  org("england-cricket", "England and Wales Cricket Board", "cricket", "The Hundred", "United Kingdom", "Europe", "London", "federation"),
  org("mclaren", "McLaren Racing", "motorsport", "Formula 1", "United Kingdom", "Europe", "Woking", "club"),
  org("ferrari", "Scuderia Ferrari", "motorsport", "Formula 1", "Italy", "Europe", "Maranello", "club"),
  org("mercedes-f1", "Mercedes-AMG Petronas", "motorsport", "Formula 1", "United Kingdom", "Europe", "Brackley", "club"),
  org("red-bull-racing", "Oracle Red Bull Racing", "motorsport", "Formula 1", "United Kingdom", "Europe", "Milton Keynes", "club"),
  org("formula-1", "Formula 1", "motorsport", "Formula 1", "United Kingdom", "Europe", "London", "league"),
  org("wimbledon", "All England Lawn Tennis Club", "tennis", "Grand Slam", "United Kingdom", "Europe", "London", "club"),
  org("roland-garros", "Federation Francaise de Tennis", "tennis", "Grand Slam", "France", "Europe", "Paris", "federation"),
  org("atp", "Association of Tennis Professionals", "tennis", "ATP Tour", "United Kingdom", "Europe", "London", "league"),
  org("wta", "Women's Tennis Association", "tennis", "WTA Tour", "United States", "North America", "St. Petersburg", "league"),
  org("caa-sports", "CAA Sports", "multi-sport", "Agency", "United States", "North America", "Los Angeles", "agency"),
  org("wasserman", "Wasserman", "multi-sport", "Agency", "United States", "North America", "Los Angeles", "agency"),
  org("nike", "Nike", "multi-sport", "Brand", "United States", "North America", "Beaverton", "brand"),
  org("adidas", "Adidas", "multi-sport", "Brand", "Germany", "Europe", "Herzogenaurach", "brand"),
];

export type PersonSeed = {
  id: string;
  organisationId: string;
  name: string;
  role: string;
  sport: string;
  league: string;
  region: string;
  email: string;
  phone: string;
};

export function peopleForCatalog(): PersonSeed[] {
  const people: PersonSeed[] = [];
  ORGANISATIONS.forEach((organisation, orgIndex) => {
    ROLES.forEach((role, roleIndex) => {
      const slot = orgIndex * ROLES.length + roleIndex;
      const first = FIRST_NAMES[slot % FIRST_NAMES.length]!;
      const last = LAST_NAMES[(slot + orgIndex) % LAST_NAMES.length]!;
      const local = `${first}.${last}`.toLowerCase();
      people.push({
        id: `${organisation.id}-${roleIndex + 1}`,
        organisationId: organisation.id,
        name: `${first} ${last}`,
        role,
        sport: organisation.sport,
        league: organisation.league,
        region: organisation.region,
        email: `${local}@${organisation.id}.example`,
        phone: fictionalPhone(slot),
      });
    });
  });
  return people;
}

function org(
  id: string,
  name: string,
  sport: string,
  league: string,
  country: string,
  region: string,
  city: string,
  kind: OrgKind,
): OrganisationSeed {
  return { id, name, sport, league, country, region, city, kind };
}

function fictionalPhone(slot: number) {
  const line = String(100000 + slot).padStart(6, "0");
  return `+44 7700 ${line.slice(0, 3)} ${line.slice(3)}`;
}
