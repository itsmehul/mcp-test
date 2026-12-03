export function ConnectScreen({ mcpUrl }: { mcpUrl: string }) {
  return (
    <div className="max-w-xl pb-10">
      <p className="text-sm tracking-[0.18em] text-muted-foreground uppercase">Connect</p>
      <h1 className="mt-3 font-heading text-5xl tracking-tight">Endpoint</h1>
      <p className="mt-6 font-mono text-sm break-all">{mcpUrl}</p>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">
        The catalog holds fictional contacts at real clubs, leagues, and brands. Create a key on
        the Keys page and send it as a bearer token.
      </p>
    </div>
  );
}
