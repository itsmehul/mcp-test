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
import { tools } from "./tools";

export function ToolsScreen() {
  return (
    <div className="flex flex-col gap-8 pb-10">
      <div>
        <p className="text-eyebrow text-muted-foreground">Tools</p>
        <h1 className="mt-2 font-heading text-display-md">What the server exposes</h1>
      </div>

      <Card className="gap-0 py-0 hover:border-border hover:bg-card">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>MCP tools</CardTitle>
          <CardDescription>Every tool an agent can call with a key.</CardDescription>
          <CardAction>
            <Badge>{tools.length}</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="px-5 py-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-64">Name</TableHead>
                <TableHead>What it does</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tools.map((tool) => (
                <TableRow key={tool.name}>
                  <TableCell className="align-top font-mono text-xs">{tool.name}</TableCell>
                  <TableCell className="whitespace-normal text-muted-foreground">
                    {tool.detail}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
