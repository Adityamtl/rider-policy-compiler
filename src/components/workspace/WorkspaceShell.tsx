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
  const { openCount, decisionCount, composed, resetAll, storageError } = useWorkspace();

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
          <BrandLockup tone="light" />
        </Link>
        <button type="button" className="rounded-lg p-2 text-[#eae4d7] hover:bg-white/10 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      {/* Product switcher */}
      <div className="mx-1 mt-4 rounded-xl border border-white/10 bg-white/[0.055] p-3">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#eae4d7]/45">Product</span>
          <span className="inline-flex items-center gap-1.5 text-[9.5px] font-bold text-[#a8dfc3]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7bd3a9]" /> Verified compile
          </span>
        </div>
        <p className="font-display mt-1.5 text-[18px] font-medium leading-tight text-[#fbf7ee]">Harbor Renters 2026</p>
        <p className="mt-0.5 text-[10.5px] text-[#eae4d7]/55">5 forms · 31 sections · synthetic</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/15 px-1.5 py-0.5 font-mono text-[9.5px] text-[#d8e7dc]">
            {composed.version.length > 30 ? `v${BASE_BUNDLE.version} + ${decisionCount} decision${decisionCount === 1 ? "" : "s"}` : `v${composed.version}`}
          </span>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-4 px-2">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-1.5 pb-2 text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#eae4d7]/38">{group.label}</p>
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
                    {href === "/workspace/impact" && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#d9a441]" title="Sandbox levers active" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 space-y-2 border-t border-white/10 px-1 pt-3">
        {storageError && <p className="rounded-lg bg-[#7a2b1f]/40 px-2 py-1.5 text-[10.5px] text-[#f4c8be]">{storageError}</p>}
        <div className="flex items-center justify-between gap-2">
          <a href={SITE.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-[#eae4d7]/55 hover:text-[#fbf7ee]">
            GitHub <ArrowUpRight size={12} />
          </a>
          <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-[#eae4d7]/55 hover:bg-white/5 hover:text-[#fbf7ee]">
            <RotateCcw size={11} /> Reset demo
          </button>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/15 p-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#d9a441] text-[11px] font-extrabold text-[#2a1a03]">MO</span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[12px] font-bold text-[#fbf7ee]">Maya Okafor</p>
              <p className="truncate text-[10px] text-[#eae4d7]/50">Product Counsel · demo reviewer</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2 text-[10px] text-[#eae4d7]/50">
            <ShieldCheck size={11} className="text-[#7bd3a9]" />
            {openCount === 0 ? (
              <span className="inline-flex items-center gap-1">All decisions recorded <Check size={10} className="text-[#7bd3a9]" /></span>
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
            <BrandLockup tone="light" compact />
          </Link>
          <div className="flex items-center gap-2">
            {openCount > 0 && <span className="pill pill-amber">{openCount} open</span>}
            <button type="button" onClick={() => setMobileOpen(true)} className="rounded-lg border border-white/15 p-2 text-[#f3efe6]" aria-label="Open navigation">
              <Menu size={17} />
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
