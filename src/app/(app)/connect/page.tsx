import type { Metadata } from "next";
import { ConnectScreen } from "@/features/sportbnk/connect-screen";
import { mcpUrl } from "@/features/sportbnk/mcp-url";

export const metadata: Metadata = { title: "Connect" };

export default function ConnectPage() {
  return <ConnectScreen mcpUrl={mcpUrl()} />;
}
