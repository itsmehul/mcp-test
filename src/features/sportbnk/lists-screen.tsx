import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type SavedListSummary = {
  id: string;
  name: string;
  people: number;
  organisations: number;
};

export function ListsScreen({ saved }: { saved: SavedListSummary[] }) {
  return (
    <div className="flex flex-col gap-8 pb-10">
      <div>
        <p className="text-eyebrow text-muted-foreground">Lists</p>
        <h1 className="mt-2 font-heading text-display-md">Saved lists</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Lists an agent saved for this account. Contact details stay hidden.
        </p>
      </div>

      {saved.length === 0 ? (
        <Card className="gap-0 py-0 hover:border-border hover:bg-card">
          <CardHeader className="px-5 py-4">
            <CardTitle>No lists yet</CardTitle>
            <CardDescription>Ask an agent to save a search and it will show up here.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {saved.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </div>
      )}
    </div>
  );
}

function ListCard({ list }: { list: SavedListSummary }) {
  const members = list.people + list.organisations;
  return (
    <Card className="relative gap-0 py-0 hover:bg-muted/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
      <CardHeader className="px-5 py-4">
        <CardTitle>
          <Link
            href={`/lists/${list.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {list.name}
          </Link>
        </CardTitle>
        <CardDescription>
          {list.people} people, {list.organisations} organisations
        </CardDescription>
        <CardAction>
          <Badge>{members}</Badge>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
