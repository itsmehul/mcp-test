import { REVEAL_CREDIT_COST } from "@/features/credits/constants";

export const tools: { name: string; detail: string }[] = [
  { name: "resolve_league", detail: "Loose league phrase to canonical ids. Free. Asks when more than one league matches." },
  { name: "resolve_role_taxonomy", detail: "Loose role phrase to seniority and department tags. Free." },
  { name: "get_filter_options", detail: "Seniority, departments, and leagues the search tools accept. Free." },
  { name: "resolve_entities", detail: "League and role together. Returns clarification_needed on a collision. Free." },
  {
    name: "preview_search",
    detail:
      "Preview, then ask to run the full search or save a list. After the full search, ask again before saving. Free. No reveals.",
  },
  { name: "search_organisations", detail: "Name, sport, league, country, region, or kind. Free." },
  { name: "search_people", detail: "Name, sport, league, region, role, or organisation. Free." },
  { name: "create_list", detail: "Name a list and add organisations or people. Free." },
  { name: "update_list", detail: "Rename a list, or add and remove members. Free." },
  { name: "get_list", detail: "Read one list. Contact details stay hidden." },
  {
    name: "reveal_contact",
    detail: `Email and phone. Costs ${REVEAL_CREDIT_COST} credits, once per person.`,
  },
  { name: "credit_balance", detail: "Remaining credits. This call is free." },
];
