"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Award,
  Bot,
  Check,
  FlaskConical,
  Gauge,
  Gavel,
  Menu,
  PlayCircle,
  RotateCcw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  FileText,
  X,
} from "lucide-react";
import { BrandLockup } from "@/components/Brand";
import { Badge } from "@/components/ui/badge";
import { BASE_BUNDLE } from "@/core/bundle";
import { NAV, SITE } from "@/lib/site";
import { useWorkspace } from "./WorkspaceProvider";

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  gauge: Gauge,
  "file-text": FileText,
  scale: Scale,
  flask: FlaskConical,
  bot: Bot,
  gavel: Gavel,
  play: PlayCircle,
  sliders: SlidersHorizontal,
  award: Award,
};

const GROUPS: { label: string; items: string[] }[] = [
  { label: "Compile", items: ["/workspace", "/workspace/wording", "/workspace/rules", "/workspace/counterexamples", "/workspace/compile"] },
  { label: "Decide & test", items: ["/workspace/decisions", "/workspace/simulator", "/workspace/impact"] },
  { label: "Certify", items: ["/workspace/certificate"] },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { openCount, decisionCount, composed, resetAll, storageError, sandbox } = useWorkspace();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string) => (href === "/workspace" ? pathname === "/workspace" : pathname.startsWith(href));

  const handleReset = () => {
    if (window.confirm("Reset all recorded decisions and Impact Studio levers? This only clears this browser's demo workspace.")) {
      resetAll();
    }
  };

  const sidebar = (
    <aside className={`ws-sidebar ${mobileOpen ? "open" : ""}`} aria-label="Workspace navigation">
      <div className="flex items-center justify-between px-2">
        <Link href="/" aria-label="Rider home">
          <BrandLockup />
        </Link>
        <button type="button" className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      {/* Product card */}
      <div className="mx-1 mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Product</span>
          <Badge variant="success" className="!py-0.5 text-[10px]">
            <span className="dot dot-pulse h-1.5 w-1.5 bg-emerald-500" /> Verified compile
          </Badge>
        </div>
        <p className="font-display mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-zinc-950">Harbor Renters 2026</p>
        <p className="mt-0.5 text-[10.5px] text-zinc-500">5 forms · 31 sections · synthetic</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[9.5px] text-zinc-700">
            {composed.version.length > 30 ? `v${BASE_BUNDLE.version} + ${decisionCount} decision${decisionCount === 1 ? "" : "s"}` : `v${composed.version}`}
          </span>
        </div>
      </div>

      <nav className="mt-5 flex-1 space-y-4 px-1">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2 pb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((href) => {
                const item = NAV.find((n) => n.href === href)!;
                const Icon = ICONS[item.icon];
                const active = isActive(href);
                return (
                  <Link key={href} href={href} className={`ws-nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
                    <Icon size={15} strokeWidth={active ? 2.2 : 1.9} />
                    <span>{item.label}</span>
                    {href === "/workspace/decisions" && openCount > 0 && <span className="ws-nav-badge">{openCount}</span>}
                    {href === "/workspace/impact" && sandbox.changedLevers.length > 0 && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-500" title="Sandbox levers active" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 space-y-2 border-t border-zinc-200 px-1 pt-3">
        {storageError && <p className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10.5px] text-rose-700">{storageError}</p>}
        <div className="flex items-center justify-between gap-2">
          <a href={SITE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-950">
            GitHub <ArrowUpRight size={12} />
          </a>
          <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950">
            <RotateCcw size={11} /> Reset demo
          </button>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-bold text-white">MO</span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[12px] font-semibold text-zinc-950">Maya Okafor</p>
              <p className="truncate text-[10px] text-zinc-500">Product Counsel · demo reviewer</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 border-t border-zinc-200 pt-2 text-[10px] text-zinc-500">
            <ShieldCheck size={11} className="text-emerald-600" />
            {openCount === 0 ? (
              <span className="inline-flex items-center gap-1">All decisions recorded <Check size={10} className="text-emerald-600" /></span>
            ) : (
              <span>{openCount} open decision{openCount === 1 ? "" : "s"} · {decisionCount} recorded</span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="ws-shell">
      {sidebar}
      {mobileOpen && <div className="ws-scrim lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />}
      <div className="ws-main min-w-0">
        <div className="ws-mobile-bar no-print">
          <Link href="/workspace" aria-label="Rider workspace">
            <BrandLockup compact />
          </Link>
          <div className="flex items-center gap-2">
            {openCount > 0 && <Badge variant="warning">{openCount} open</Badge>}
            <button type="button" onClick={() => setMobileOpen(true)} className="rounded-md border border-zinc-200 bg-white p-2 text-zinc-900 shadow-sm" aria-label="Open navigation">
              <Menu size={17} />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
