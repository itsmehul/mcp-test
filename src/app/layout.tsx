import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Public_Sans } from "next/font/google";
import { connection } from "next/server";
import { currentSession } from "@/features/auth/session";
import { SiteHeader } from "@/features/cellar/site-header";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Public_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-code",
});

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Cellar Index",
    template: "%s · Cellar Index",
  },
  description:
    "Query a local Open Brewery DB catalog over MCP. Each account starts with credits.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const session = await currentSession();

  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col pr-6 pb-16 pl-14 sm:pr-10 sm:pl-16">
          <SiteHeader email={session?.user.email} />
          <main className="flex flex-1 flex-col">{children}</main>
        </div>
      </body>
    </html>
  );
}
