"use client";
import { usePathname } from "next/navigation";
import { AppShell } from "@quilla/ui";
import type { ComponentProps } from "react";

export function Shell({ children, ...props }: ComponentProps<typeof AppShell>) {
  const pathname = usePathname();
  const active = pathname.startsWith("/studio") ? props.active : pathname;
  return (
    <AppShell {...props} active={active}>
      <div className="page">{children}</div>
    </AppShell>
  );
}
