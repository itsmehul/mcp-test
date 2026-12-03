import { confirm } from "@inquirer/prompts";
import { syncBreweries } from "../src/features/breweries/sync";

if (process.stdin.isTTY) {
  const ok = await confirm({
    message: "Replace the local brewery catalog with a fresh Open Brewery DB download?",
    default: true,
  });
  if (!ok) {
    process.exit(0);
  }
}

const result = await syncBreweries();
console.log(`Synced ${result.rowCount} breweries. Skipped ${result.skipped} rows.`);
