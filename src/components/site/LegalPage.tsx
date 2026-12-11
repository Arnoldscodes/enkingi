import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const LEGAL_UPDATED = "11 December 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {LEGAL_UPDATED}</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
      <Link to="/contact" className="mt-10 block text-sm text-primary">
        Contact eNkingi
      </Link>
    </div>
  );
}
