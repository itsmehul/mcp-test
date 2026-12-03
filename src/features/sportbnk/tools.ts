import { REVEAL_CREDIT_COST } from "@/features/credits/constants";

export const tools: { name: string; detail: string }[] = [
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
