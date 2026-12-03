import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export function ListsScreen({ saved }: { saved: SavedListView[] }) {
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
        saved.map((list) => <ListCard key={list.id} list={list} />)
      )}
    </div>
  );
}

function ListCard({ list }: { list: SavedListView }) {
  const members = list.organisations.length + list.people.length;
  return (
    <Card className="gap-0 py-0 hover:border-border hover:bg-card">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle>{list.name}</CardTitle>
        <CardDescription>
          {list.people.length} people, {list.organisations.length} organisations
        </CardDescription>
        <CardAction>
          <Badge>{members}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="px-5 py-2">
        {members === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">This list is empty.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Organisation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.people.map((person) => (
                <TableRow key={person.id}>
                  <TableCell>{person.name}</TableCell>
                  <TableCell className="text-muted-foreground">{person.role}</TableCell>
                  <TableCell className="text-muted-foreground">{person.organisation.name}</TableCell>
                </TableRow>
              ))}
              {list.organisations.map((organisation) => (
                <TableRow key={organisation.id}>
                  <TableCell>{organisation.name}</TableCell>
                  <TableCell className="text-muted-foreground">{organisation.kind}</TableCell>
                  <TableCell className="text-muted-foreground">{organisation.league}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
