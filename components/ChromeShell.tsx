"use client";

import React, { useCallback, useState } from "react";
import { AgentDrawer } from "./AgentDrawer";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function ChromeShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logCount, setLogCount] = useState(0);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader logCount={logCount} onOpenLog={() => setDrawerOpen(true)} />
      <main className="flex-1 w-full">{children}</main>
      <SiteFooter onOpenLog={() => setDrawerOpen(true)} />
      <AgentDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        onCountChange={setLogCount}
      />
    </div>
  );
}
