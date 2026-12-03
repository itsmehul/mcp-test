"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export type SavedListView = {
  id: string;
  name: string;
  organisations: { id: string; name: string; league: string; kind: string }[];
  people: { id: string; name: string; role: string; organisation: { id: string; name: string } }[];
};

export function ListDetailScreen({ list }: { list: SavedListView }) {
  const members = list.organisations.length + list.people.length;
  return (
    <div className="flex flex-col gap-8 pb-10">
      <div>
        <Link href="/lists" className="text-eyebrow text-muted-foreground">
          Lists
        </Link>
        <h1 className="mt-2 font-heading text-display-md">{list.name}</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          {list.people.length} people, {list.organisations.length} organisations. Contact details stay
          hidden.
        </p>
      </div>
      <MemberCard list={list} members={members} />
    </div>
  );
}

// =========================================================================
// #region 1. MEMBERS
// Filter the list, then show who is still on it
// =========================================================================

function MemberCard({ list, members }: { list: SavedListView; members: number }) {
  const rows = memberRows(list);
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [organisation, setOrganisation] = useState<string | null>(null);
  const roles = choices(rows.map((row) => row.role));
  const organisations = choices(rows.map((row) => row.organisation));
  const shown = rows.filter((row) => matches(row, keyword, role, organisation));
  const filtering = keyword.trim() !== "" || role !== null || organisation !== null;

  return (
    <Card className="gap-0 py-0 hover:border-border hover:bg-card">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle>Members</CardTitle>
        <CardDescription>People and organisations on this list.</CardDescription>
        <CardAction>
          <Badge>{filtering ? `${shown.length} of ${members}` : members}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0 py-0">
        {members === 0 ? (
          <p className="px-5 py-4 text-sm text-muted-foreground">This list is empty.</p>
        ) : (
          <>
            <MemberFilters
              keyword={keyword}
              role={role}
              organisation={organisation}
              roles={roles}
              organisations={organisations}
              filtering={filtering}
              onKeyword={setKeyword}
              onRole={setRole}
              onOrganisation={setOrganisation}
              onClear={() => {
                setKeyword("");
                setRole(null);
                setOrganisation(null);
              }}
            />
            <MemberTable rows={shown} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function MemberFilters({
  keyword,
  role,
  organisation,
  roles,
  organisations,
  filtering,
  onKeyword,
  onRole,
  onOrganisation,
  onClear,
}: {
  keyword: string;
  role: string | null;
  organisation: string | null;
  roles: string[];
  organisations: string[];
  filtering: boolean;
  onKeyword: (value: string) => void;
  onRole: (value: string | null) => void;
  onOrganisation: (value: string | null) => void;
  onClear: () => void;
}) {
  const roleItems = filterItems("All roles", roles);
  const organisationItems = filterItems("All organisations", organisations);

  return (
    <div className="grid items-end gap-4 border-b px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="member-keyword">Keyword</Label>
        <Input
          id="member-keyword"
          value={keyword}
          onChange={(event) => onKeyword(event.target.value)}
          placeholder="Name, role, or organisation"
        />
      </div>
      <FilterSelect
        id="member-role"
        label="Role"
        value={role}
        items={roleItems}
        onChange={onRole}
      />
      <FilterSelect
        id="member-organisation"
        label="Organisation"
        value={organisation}
        items={organisationItems}
        onChange={onOrganisation}
      />
      <Button type="button" variant="outline" disabled={!filtering} onClick={onClear}>
        Clear
      </Button>
    </div>
  );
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
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select items={items} value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start">
          {items.map((item) => (
            <SelectItem key={item.label} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const columns = [
  { key: "name", label: "Name" },
  { key: "role", label: "Role" },
  { key: "organisation", label: "Organisation" },
] as const satisfies { key: SortColumn; label: string }[];

function MemberTable({ rows }: { rows: MemberRow[] }) {
  const [sort, setSort] = useState<Sort>({ column: "name", direction: "asc" });
  const ordered = sortedRows(rows, sort);

  return (
    <Table>
      <TableHeader className="bg-muted/40">
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHead key={column.key} className="h-10 px-5" aria-sort={ariaSort(sort, column.key)}>
              <SortButton column={column} sort={sort} onSort={setSort} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {ordered.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={columns.length} className="px-5 py-4 text-muted-foreground">
              No members match these filters.
            </TableCell>
          </TableRow>
        ) : (
          ordered.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="px-5 py-3 font-medium">{row.name}</TableCell>
              <TableCell className="px-5 py-3 text-muted-foreground">{row.role}</TableCell>
              <TableCell className="px-5 py-3 text-muted-foreground">{row.organisation}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function SortButton({
  column,
  sort,
  onSort,
}: {
  column: (typeof columns)[number];
  sort: Sort;
  onSort: (sort: Sort) => void;
}) {
  const active = sort.column === column.key;
  const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 px-2 font-medium text-muted-foreground"
      aria-label={`Sort by ${column.label}`}
      onClick={() => onSort(nextSort(sort, column.key))}
    >
      {column.label}
      <Icon data-icon="inline-end" />
    </Button>
  );
}

// #endregion

// =========================================================================
// #region 2. MATCHING
// A row stays when keyword, role, and organisation all agree
// =========================================================================

type MemberRow = {
  id: string;
  name: string;
  role: string;
  organisation: string;
};

type SortColumn = "name" | "role" | "organisation";
type Sort = { column: SortColumn; direction: "asc" | "desc" };

function nextSort(sort: Sort, column: SortColumn): Sort {
  if (sort.column !== column) return { column, direction: "asc" };
  return { column, direction: sort.direction === "asc" ? "desc" : "asc" };
}

function ariaSort(sort: Sort, column: SortColumn) {
  if (sort.column !== column) return "none";
  return sort.direction === "asc" ? "ascending" : "descending";
}

function sortedRows(rows: MemberRow[], sort: Sort) {
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...rows].sort(
    (left, right) =>
      left[sort.column].localeCompare(right[sort.column], "en", { sensitivity: "base" }) * direction,
  );
}

function memberRows(list: SavedListView): MemberRow[] {
  return [
    ...list.people.map((person) => ({
      id: `person:${person.id}`,
      name: person.name,
      role: person.role,
      organisation: person.organisation.name,
    })),
    ...list.organisations.map((organisation) => ({
      id: `organisation:${organisation.id}`,
      name: organisation.name,
      role: organisation.kind,
      organisation: organisation.league,
    })),
  ];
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
  return `${row.name} ${row.role} ${row.organisation}`.toLowerCase().includes(query);
}

// #endregion
