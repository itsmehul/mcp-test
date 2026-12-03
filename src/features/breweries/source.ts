export const BREWERY_DATASET_URL =
  "https://raw.githubusercontent.com/openbrewerydb/openbrewerydb/master/breweries.csv";

export const BREWERY_DATASET_NAME = "Open Brewery DB";

export const BREWERY_TYPES = [
  "micro",
  "nano",
  "regional",
  "brewpub",
  "large",
  "planning",
  "bar",
  "contract",
  "proprietor",
  "closed",
] as const;

export type BreweryType = (typeof BREWERY_TYPES)[number];
