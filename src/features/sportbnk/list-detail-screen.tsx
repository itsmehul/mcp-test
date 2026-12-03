"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Lock, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { REVEAL_CREDIT_COST } from "../credits/constants";
import { enrichContactsAction } from "./enrich-contacts";
import { saveFilteredListAction } from "./save-filtered-list";

export type SavedListView = {
  id: string;
  name: string;
  organisations: {
    id: string;
    name: string;
    league: string;
    kind: string;
    sport?: string;
    region?: string;
  }[];
  people: {
    id: string;
    name: string;
    role: string;
    sport?: string;
    region?: string;
    organisation: { id: string; name: string };
  }[];
};

export type ContactEnrichment = { email: string; phone: string };

type Lens = "people" | "accounts";

export function ListDetailScreen({
  list,
  enrichment,
}: {
  list: SavedListView;
  enrichment: Record<string, ContactEnrichment>;
}) {
  const rows = memberRows(list, enrichment);
  const [lens, setLens] = useState<Lens>("people");
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [organisation, setOrganisation] = useState<string | null>(null);
  const [listSort, setListSort] = useState<ListSort>("relevancy");
  const [openId, setOpenId] = useState<string | null>(null);
  const [known, setKnown] = useState<Record<string, ContactEnrichment>>({});

  const people = rows.filter((row) => row.personId);
  const accounts = rows.filter((row) => !row.personId);
  const pool = lens === "people" ? people : accounts;
  const roles = choices(people.map((row) => row.role));
  const organisations = choices(pool.map((row) => row.organisation));
  const shown = pool
    .map((row) =>
      row.personId && known[row.personId] ? { ...row, enrichment: known[row.personId] } : row,
    )
    .filter((row) => matches(row, keyword, lens === "people" ? role : null, organisation));
  const filtering =
    keyword.trim() !== "" || (lens === "people" && role !== null) || organisation !== null;
  const open = shown.find((row) => row.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-6 pb-16">
      <header className="flex flex-col gap-4">
        <div>
          <Link href="/lists" className="text-eyebrow text-muted-foreground">
            Lists
          </Link>
          <h1 className="mt-2 font-heading text-headline">{list.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LensButton
            active={lens === "people"}
            count={people.length}
            onClick={() => {
              setLens("people");
              setOrganisation(null);
              setOpenId(null);
            }}
          >
            People
          </LensButton>
          <LensButton
            active={lens === "accounts"}
            count={accounts.length}
            onClick={() => {
              setLens("accounts");
              setRole(null);
              setOrganisation(null);
              setOpenId(null);
            }}
          >
            Accounts
          </LensButton>
          <span className="ml-auto text-sm text-muted-foreground">
            {shown.filter((row) => row.enrichment).length} contacts unlocked
          </span>
        </div>
      </header>

      <div className={cn("grid items-start gap-6", open ? "xl:grid-cols-[minmax(0,1fr)_320px]" : "")}>
        <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
          <WorkspaceBar
            lens={lens}
            keyword={keyword}
            role={role}
            organisation={organisation}
            roles={roles}
            organisations={organisations}
            listSort={listSort}
            filtering={filtering}
            sourceName={list.name}
            rows={shown}
            onKeyword={setKeyword}
            onRole={setRole}
            onOrganisation={setOrganisation}
            onListSort={setListSort}
            onClear={() => {
              setKeyword("");
              setRole(null);
              setOrganisation(null);
            }}
          />
          <MemberTable
            rows={shown}
            lens={lens}
            listSort={listSort}
            openId={open?.id ?? null}
            onOpen={setOpenId}
            onRevealed={(contacts) => setKnown((current) => ({ ...current, ...contacts }))}
          />
        </section>
        {open ? <ProfilePanel row={open} onClose={() => setOpenId(null)} /> : null}
      </div>
    </div>
  );
}

// =========================================================================
// #region 1. WORKSPACE
// Search, filters, and the people or accounts table
// =========================================================================

function LensButton({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count: number;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-full px-3 text-sm",
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60",
      )}
    >
      {children}
      <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
    </button>
  );
}

function WorkspaceBar({
  lens,
  keyword,
  role,
  organisation,
  roles,
  organisations,
  listSort,
  filtering,
  sourceName,
  rows,
  onKeyword,
  onRole,
  onOrganisation,
  onListSort,
  onClear,
}: {
  lens: Lens;
  keyword: string;
  role: string | null;
  organisation: string | null;
  roles: string[];
  organisations: string[];
  listSort: ListSort;
  filtering: boolean;
  sourceName: string;
  rows: MemberRow[];
  onKeyword: (value: string) => void;
  onRole: (value: string | null) => void;
  onOrganisation: (value: string | null) => void;
  onListSort: (value: ListSort) => void;
  onClear: () => void;
}) {
  const sortItems = [
    { value: "relevancy", label: "Relevancy" },
    { value: "active", label: "Recently active" },
    { value: "name", label: "Name" },
  ];

  return (
    <div className="flex flex-col gap-3 border-b px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(event) => onKeyword(event.target.value)}
            placeholder={lens === "people" ? "Search name, title, or company" : "Search account or league"}
            className="pl-8"
            aria-label="Search this list"
          />
        </div>
        {lens === "people" ? (
          <FilterSelect
            id="member-role"
            label="Title"
            value={role}
            items={filterItems("Any title", roles)}
            onChange={onRole}
          />
        ) : null}
        <FilterSelect
          id="member-organisation"
          label={lens === "people" ? "Company" : "League"}
          value={organisation}
          items={filterItems(lens === "people" ? "Any company" : "Any league", organisations)}
          onChange={onOrganisation}
        />
        <Select
          items={sortItems}
          value={listSort}
          onValueChange={(value) => {
            if (value === "relevancy" || value === "active" || value === "name") onListSort(value);
          }}
        >
          <SelectTrigger id="list-sort" className="w-40" aria-label="Sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {sortItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="ghost" size="sm" disabled={!filtering} onClick={onClear}>
          Clear
        </Button>
      </div>
      {filtering ? <SaveFilteredList sourceName={sourceName} rows={rows} /> : null}
    </div>
  );
}

function SaveFilteredList({ sourceName, rows }: { sourceName: string; rows: MemberRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(`${sourceName} filtered`);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const members = splitMembers(rows);

  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{rows.length} match this view</p>
        <Button type="button" size="sm" variant="outline" disabled={rows.length === 0} onClick={() => setOpen(true)}>
          Save as list
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await saveFilteredListAction({ name, ...members });
          if (!result.ok) {
            setError(result.error);
            return;
          }
          router.push(`/lists/${result.id}`);
        });
      }}
    >
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <Label htmlFor="filtered-list-name">List name</Label>
        <Input
          id="filtered-list-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>
      <Button type="submit" size="sm" disabled={pending || rows.length === 0}>
        {pending ? "Saving…" : `Save ${rows.length}`}
      </Button>
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
        Cancel
      </Button>
      {error ? <p className="basis-full text-sm text-destructive">{error}</p> : null}
    </form>
  );
}

function splitMembers(rows: MemberRow[]) {
  const personIds: string[] = [];
  const organisationIds: string[] = [];
  for (const row of rows) {
    const [kind, id] = row.id.split(":");
    if (!id) continue;
    if (kind === "person") personIds.push(id);
    if (kind === "organisation") organisationIds.push(id);
  }
  return { personIds, organisationIds };
}

function FilterSelect({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: string | null;
  items: { value: string | null; label: string }[];
  onChange: (value: string | null) => void;
}) {
  return (
    <Select items={items} value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-40" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent align="start">
        {items.map((item) => (
          <SelectItem key={item.label} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const PAGE_SIZE = 12;

function MemberTable({
  rows,
  lens,
  listSort,
  openId,
  onOpen,
  onRevealed,
}: {
  rows: MemberRow[];
  lens: Lens;
  listSort: ListSort;
  openId: string | null;
  onOpen: (id: string) => void;
  onRevealed: (contacts: Record<string, ContactEnrichment>) => void;
}) {
  const [page, setPage] = useState(0);
  const [seen, setSeen] = useState(rowSignature(rows));
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const signature = rowSignature(rows);
  if (seen !== signature) {
    setSeen(signature);
    setPage(0);
    setSelected([]);
  }

  const ordered = orderedRows(rows, listSort);
  const pages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const visible = ordered.slice(start, start + PAGE_SIZE);
  const people = ordered.filter((row) => row.personId);
  const selectedIds = new Set(selected);
  const everyPerson = people.length > 0 && people.every((row) => row.personId && selectedIds.has(row.personId));
  const somePerson = people.some((row) => row.personId && selectedIds.has(row.personId));
  const freshIds = people.flatMap((row) =>
    row.personId && selectedIds.has(row.personId) && !row.enrichment ? [row.personId] : [],
  );

  function reveal(ids: string[]) {
    if (ids.length === 0) {
      setError("Everyone selected is already unlocked.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await enrichContactsAction(ids);
      if (result.contacts.length > 0) {
        onRevealed(
          Object.fromEntries(
            result.contacts.map((contact) => [contact.id, { email: contact.email, phone: contact.phone }]),
          ),
        );
      }
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSelected([]);
    });
  }

  return (
    <>
      {lens === "people" && selected.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-surface-2 px-4 py-2.5">
          <p className="text-sm">
            {selected.length} selected
            {freshIds.length > 0 ? (
              <span className="text-muted-foreground">
                {" "}
                · {freshIds.length * REVEAL_CREDIT_COST} credits to access
              </span>
            ) : null}
          </p>
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={pending || freshIds.length === 0} onClick={() => reveal(freshIds)}>
              {pending ? "Accessing…" : "Access email & phone"}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setSelected([])}>
              Clear
            </Button>
          </div>
        </div>
      ) : null}
      {error ? <p className="border-b px-4 py-2 text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            {lens === "people" ? (
              <TableHead className="h-10 w-12 px-4">
                <Checkbox
                  aria-label="Select all people"
                  checked={everyPerson}
                  indeterminate={!everyPerson && somePerson}
                  disabled={people.length === 0}
                  onCheckedChange={(checked) => {
                    const ids = people.flatMap((row) => (row.personId ? [row.personId] : []));
                    setSelected(checked ? ids : []);
                  }}
                />
              </TableHead>
            ) : null}
            <TableHead className="h-10 px-4">{lens === "people" ? "Person" : "Account"}</TableHead>
            <TableHead className="h-10 px-4">{lens === "people" ? "Company" : "League"}</TableHead>
            {lens === "people" ? <TableHead className="h-10 px-4">Contact</TableHead> : null}
            <TableHead className="h-10 px-4 text-right">Match</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ordered.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={lens === "people" ? 5 : 3} className="px-4 py-8 text-muted-foreground">
                Nothing in this view matches.
              </TableCell>
            </TableRow>
          ) : (
            visible.map((row) => {
              const contact = row.enrichment;
              return (
                <TableRow
                  key={row.id}
                  data-state={row.id === openId || (row.personId && selectedIds.has(row.personId)) ? "selected" : undefined}
                  className="cursor-pointer"
                  onClick={() => onOpen(row.id)}
                >
                  {lens === "people" && row.personId ? (
                    <TableCell className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        aria-label={`Select ${row.name}`}
                        checked={selectedIds.has(row.personId)}
                        onCheckedChange={(checked) => {
                          const personId = row.personId;
                          if (!personId) return;
                          setSelected((currentSelected) =>
                            checked
                              ? [...currentSelected, personId]
                              : currentSelected.filter((id) => id !== personId),
                          );
                        }}
                      />
                    </TableCell>
                  ) : null}
                  <TableCell className="px-4 py-3">
                    <Identity row={row} />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="font-medium">{lens === "people" ? row.organisation : row.organisation}</div>
                    <p className="text-xs text-muted-foreground">
                      {lens === "people" ? row.region : titleCase(row.role)}
                    </p>
                  </TableCell>
                  {lens === "people" ? (
                    <TableCell className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                      {contact ? (
                        <span className="flex flex-col text-sm">
                          <span>{contact.email}</span>
                          <span className="text-muted-foreground">{contact.phone}</span>
                        </span>
                      ) : row.personId ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => reveal([row.personId as string])}
                        >
                          <Lock data-icon="inline-start" />
                          Access
                        </Button>
                      ) : null}
                    </TableCell>
                  ) : null}
                  <TableCell className="px-4 py-3 text-right">
                    <span className="tabular-nums text-sm">{row.personId ? row.score : "—"}</span>
                    {row.personId && listSort === "active" ? (
                      <p className="text-xs text-muted-foreground">{activeLabel(row.activeDays)}</p>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      {ordered.length > 0 ? (
        <MemberPager
          start={start}
          shown={visible.length}
          total={ordered.length}
          page={current}
          pages={pages}
          onPage={setPage}
        />
      ) : null}
    </>
  );
}

function Identity({ row }: { row: MemberRow }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-xs font-medium tracking-wide"
      >
        {initials(row.name)}
      </span>
      <div className="min-w-0">
        <div className="truncate font-medium">{row.name}</div>
        <p className="truncate text-xs text-muted-foreground">
          {row.personId ? row.role : titleCase(row.role)}
          {row.sport ? ` · ${row.sport}` : ""}
        </p>
      </div>
    </div>
  );
}

function MemberPager({
  start,
  shown,
  total,
  page,
  pages,
  onPage,
}: {
  start: number;
  shown: number;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
      <p className="text-sm text-muted-foreground">
        {start + 1}–{start + shown} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page === 0}
          aria-label="Previous page"
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft data-icon="inline-start" />
          Previous
        </Button>
        <span className="min-w-16 text-center text-sm text-muted-foreground">
          {page + 1} / {pages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= pages - 1}
          aria-label="Next page"
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight data-icon="inline-end" />
        </Button>
      </div>
    </div>
  );
}

function rowSignature(rows: MemberRow[]) {
  return rows.map((row) => row.id).join("\n");
}

// #endregion

// =========================================================================
// #region 2. PROFILE
// LinkedIn-style record for the open row
// =========================================================================

function ProfilePanel({ row, onClose }: { row: MemberRow; onClose: () => void }) {
  return (
    <aside className="sticky top-6 rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 border-b px-4 py-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-full bg-surface-3 text-sm font-medium"
          >
            {initials(row.name)}
          </span>
          <div>
            <h2 className="font-heading text-base font-medium tracking-tight">{row.name}</h2>
            <p className="text-sm text-muted-foreground">
              {row.personId ? `${row.role} at ${row.organisation}` : `${titleCase(row.role)} · ${row.organisation}`}
            </p>
          </div>
        </div>
        <Button type="button" size="icon" variant="ghost" aria-label="Close profile" onClick={onClose}>
          <X />
        </Button>
      </div>
      <dl className="flex flex-col gap-4 px-4 py-4 text-sm">
        <Fact label="Where" value={[row.region, row.sport].filter(Boolean).join(" · ") || "—"} />
        {row.personId ? (
          <>
            <Fact label="Why this match" value={row.reason} />
            <Fact label="Similar to" value={row.lookalike} />
            <Fact label="Last active" value={activeLabel(row.activeDays)} />
            <div>
              <dt className="text-xs text-muted-foreground">Contact</dt>
              <dd className="mt-1">
                {row.enrichment ? (
                  <span className="flex flex-col">
                    <span>{row.enrichment.email}</span>
                    <span className="text-muted-foreground">{row.enrichment.phone}</span>
                  </span>
                ) : (
                  <Badge variant="secondary">
                    <Lock />
                    Locked until you access it
                  </Badge>
                )}
              </dd>
            </div>
          </>
        ) : (
          <Fact label="On this list" value="Saved account. People at this organisation sit on the People tab." />
        )}
      </dl>
    </aside>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}

// #endregion

// =========================================================================
// #region 3. MATCHING
// A row stays when keyword, role, and organisation all agree
// =========================================================================

type ListSort = "relevancy" | "active" | "name";

type MemberRow = {
  id: string;
  personId: string | null;
  name: string;
  role: string;
  organisation: string;
  region: string;
  sport: string;
  enrichment: ContactEnrichment | null;
  score: number;
  reason: string;
  lookalike: string;
  activeDays: number;
};

function orderedRows(rows: MemberRow[], listSort: ListSort) {
  if (listSort === "active") return [...rows].sort((left, right) => left.activeDays - right.activeDays);
  if (listSort === "name") {
    return [...rows].sort((left, right) => left.name.localeCompare(right.name, "en", { sensitivity: "base" }));
  }
  return [...rows].sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));
}

function memberRows(list: SavedListView, enrichment: Record<string, ContactEnrichment>): MemberRow[] {
  return [
    ...list.people.map((person) => {
      const signal = mockSignal(person.id, person.role);
      return {
        id: `person:${person.id}`,
        personId: person.id,
        name: person.name,
        role: person.role,
        organisation: person.organisation.name,
        region: person.region ?? "",
        sport: person.sport ?? "",
        enrichment: enrichment[person.id] ?? null,
        ...signal,
      };
    }),
    ...list.organisations.map((organisation) => ({
      id: `organisation:${organisation.id}`,
      personId: null,
      name: organisation.name,
      role: organisation.kind,
      organisation: organisation.league,
      region: organisation.region ?? "",
      sport: organisation.sport ?? "",
      enrichment: null,
      score: 40,
      reason: "",
      lookalike: "",
      activeDays: 99,
    })),
  ];
}

const REASONS = [
  "Commercial lead at a League One club you opened last week",
  "Same seniority as the heads of commercial you revealed",
  "Based near London, the location set in onboarding",
  "Lookalike of a sponsorship contact already on this list",
];

const LOOKALIKES = [
  "Head of Commercial, League One",
  "Sponsorship director you saved",
  "Partnerships lead in London",
  "Commercial contact from a recent search",
];

function mockSignal(id: string, role: string) {
  const seed = hash(id);
  const head = /head|director|chief|vp/i.test(role);
  return {
    score: (head ? 78 : 64) + (seed % 18),
    reason: REASONS[seed % REASONS.length] ?? REASONS[0],
    lookalike: LOOKALIKES[seed % LOOKALIKES.length] ?? LOOKALIKES[0],
    activeDays: (seed % 21) + 1,
  };
}

function hash(value: string) {
  let seed = 0;
  for (const char of value) seed = (seed * 33 + char.charCodeAt(0)) >>> 0;
  return seed;
}

function activeLabel(days: number) {
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function titleCase(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function choices(values: string[]) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right, "en"));
}

function filterItems(allLabel: string, values: string[]) {
  return [{ value: null, label: allLabel }, ...values.map((value) => ({ value, label: value }))];
}

function matches(row: MemberRow, keyword: string, role: string | null, organisation: string | null) {
  const query = keyword.trim().toLowerCase();
  if (role && row.role !== role) return false;
  if (organisation && row.organisation !== organisation) return false;
  if (!query) return true;
  return `${row.name} ${row.role} ${row.organisation} ${row.region} ${row.sport}`.toLowerCase().includes(query);
}

// #endregion
