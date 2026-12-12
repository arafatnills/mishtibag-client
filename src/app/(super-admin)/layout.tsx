import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "System Console",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-background">{children}</div>;
}
