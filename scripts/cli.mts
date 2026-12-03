import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { cancel, intro, isCancel, log, outro, select, spinner } from "@clack/prompts";
import { execa } from "execa";
import pc from "picocolors";

try {
  loadEnvFile(".env");
} catch {
  // Optional.
}
try {
  loadEnvFile(".env.local");
} catch {
  // Optional.
}

console.clear();
intro(pc.bgCyan(pc.black(" CELLAR INDEX ")));

log.info(
  process.env.BETTER_AUTH_SECRET
    ? pc.green("BETTER_AUTH_SECRET is set")
    : pc.yellow("BETTER_AUTH_SECRET is missing"),
);
log.info(
  process.env.BETTER_AUTH_URL
    ? pc.green(`BETTER_AUTH_URL ${process.env.BETTER_AUTH_URL}`)
    : pc.yellow("BETTER_AUTH_URL is missing"),
);
log.info(
  existsSync("data/app.db")
    ? pc.green("Database file data/app.db")
    : pc.yellow("Database file data/app.db is missing"),
);

const tasks = {
  build: {
    label: "Build",
    hint: "Production Next.js build",
    command: "next",
    args: ["build"],
  },
  start: {
    label: "Start",
    hint: "Serve the production build",
    command: "next",
    args: ["start"],
  },
  lint: {
    label: "Lint",
    hint: "Run ESLint",
    command: "eslint",
    args: ["."],
  },
  dbGenerate: {
    label: "Generate migration",
    hint: "Write SQL from the Drizzle schema",
    command: "drizzle-kit",
    args: ["generate"],
  },
  dbMigrate: {
    label: "Apply migrations",
    hint: "Migrate data/app.db",
    command: "drizzle-kit",
    args: ["migrate"],
  },
  sync: {
    label: "Sync breweries",
    hint: "Download Open Brewery DB into SQLite",
    command: "tsx",
    args: ["scripts/sync-breweries.mts"],
  },
} as const;

const groups = [
  {
    label: "App",
    hint: "Build, serve, and lint",
    tasks: ["build", "start", "lint"],
  },
  {
    label: "Database",
    hint: "Drizzle migrations",
    tasks: ["dbGenerate", "dbMigrate"],
  },
  {
    label: "Catalog",
    hint: "Open Brewery DB",
    tasks: ["sync"],
  },
] as const;

const groupChoice = await select({
  message: "Group",
  options: groups.map((group) => ({
    value: group.label,
    label: group.label,
    hint: group.hint,
  })),
});

if (isCancel(groupChoice)) {
  cancel("Cancelled");
  process.exit(0);
}

const group = groups.find((item) => item.label === groupChoice);
if (!group) {
  cancel("Unknown group");
  process.exit(1);
}

const taskChoice = await select({
  message: group.label,
  options: group.tasks.map((name) => ({
    value: name,
    label: tasks[name].label,
    hint: tasks[name].hint,
  })),
});

if (isCancel(taskChoice)) {
  cancel("Cancelled");
  process.exit(0);
}

const task = tasks[taskChoice];
const spin = spinner();
spin.start(task.label);
spin.stop(task.label);

try {
  await execa(task.command, [...task.args], { stdio: "inherit", preferLocal: true });
  outro("Done");
  process.exit(0);
} catch (error) {
  const code = exitCodeOf(error);
  if (code === 0 || code === 130) {
    outro("Stopped");
    process.exit(0);
  }
  cancel("Task failed");
  process.exit(code);
}

function exitCodeOf(error: unknown) {
  if (typeof error === "object" && error !== null && "exitCode" in error) {
    const code = error.exitCode;
    if (typeof code === "number") return code;
  }
  return 1;
}
