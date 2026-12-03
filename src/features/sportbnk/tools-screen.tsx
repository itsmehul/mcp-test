import { tools } from "./tools";

export function ToolsScreen() {
  return (
    <div className="pb-10">
      <p className="text-sm tracking-[0.18em] text-muted-foreground uppercase">Tools</p>
      <h1 className="mt-3 font-heading text-5xl tracking-tight">What the server exposes</h1>
      <ul className="mt-8 divide-y divide-border border-y border-border">
        {tools.map((tool) => (
          <li key={tool.name} className="grid gap-1 py-3 sm:grid-cols-[16rem_1fr] sm:gap-6">
            <span className="font-mono text-sm">{tool.name}</span>
            <span className="text-sm text-muted-foreground">{tool.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
