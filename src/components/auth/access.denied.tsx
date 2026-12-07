"use client";

import { ArrowLeft, Home, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AccessDenied() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6">
      <div className="w-full max-w-md rounded-card border border-border bg-white p-8 text-center">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl border border-brand-red-border bg-brand-red-tint text-destructive">
          <ShieldAlert className="size-8" strokeWidth={1.75} />
        </div>

        <span className="mb-3 inline-flex items-center rounded-full border border-brand-red-border bg-brand-red-tint px-3 py-1 text-xs font-semibold text-destructive">
          Error 403
        </span>

        <h1 className="text-title mb-2 text-foreground">Access Denied</h1>

        <p className="mx-auto mb-6 max-w-sm text-base leading-relaxed text-muted-foreground">
          Sorry, your current account doesn't have the necessary permissions to
          access this page.
        </p>

        <div className="mb-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/">
              <Home strokeWidth={1.75} />
              Back to Home
            </Link>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto"
          >
            <ArrowLeft strokeWidth={1.75} />
            Go Back
          </Button>
        </div>

        <p className="text-xs font-medium text-muted-foreground">
          &copy; {new Date().getFullYear()} All rights reserved.
        </p>
      </div>
    </div>
  );
}
