import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "BriefReady — Requirement Understanding & Validation Platform",
  description:
    "Turn informal client requests into structured, validated project briefs by surfacing ambiguities, missing decisions, contradictions, and market insights.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans bg-canvas text-ink antialiased">
        <WorkspaceProvider>
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
