import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import { Header } from "@/components/header";
import { AppProvider } from "@/components/state";
import { readWorkspaceId } from "@/lib/session";
import { getListings, getWorkspace } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Breakpoint: which deal survives being wrong?",
  description: "Pick three houses worth a closer look by how wrong their estimates can be before the deal fails.",
};

export const viewport: Viewport = { themeColor: "#12303a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [listings, workspace, cookieStore] = await Promise.all([
    getListings(),
    readWorkspaceId().then(getWorkspace),
    cookies(),
  ]);
  return (
    <html lang="en">
      <body>
        <AppProvider
          listings={listings}
          initialAssumptions={workspace.assumptions}
          initialDecisions={workspace.decisions}
          initialStrategy={cookieStore.get("strategy")?.value === "rent" ? "rent" : "flip"}
        >
          <Header />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
