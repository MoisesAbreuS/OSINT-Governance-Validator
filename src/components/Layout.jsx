import React from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import { ShieldCheck, FilePlus2, ListChecks, UserCheck, ScrollText, Scale, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Registro", icon: FilePlus2 },
  { to: "/historial", label: "Historial", icon: ListChecks },
  { to: "/supervision", label: "Supervisión", icon: UserCheck },
  { to: "/auditoria", label: "Auditoría", icon: ScrollText },
  { to: "/pruebas", label: "Pruebas", icon: FlaskConical }
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar de escritorio */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-slate-200 bg-white">
        <div className="px-6 py-7 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold tracking-tight text-slate-900 leading-tight">OSINT Governance</h1>
              <p className="text-[11px] text-slate-500 tracking-wide uppercase">Validator · v1.0</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => {
            const active = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 py-4 border-t border-slate-200">
          <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2.5">
            <Scale className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-[11px] leading-relaxed text-amber-800">
              Evaluación automatizada basada en reglas de gobernanza. No constituye garantía jurídica.
            </p>
          </div>
        </div>
      </aside>

      {/* Barra superior móvil */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-900 leading-none">OSINT Governance</h1>
              <p className="text-[10px] text-slate-500 tracking-wide uppercase mt-0.5">Validator · v1.0</p>
            </div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5 -mt-1">
          {NAV.map((item) => {
            const active = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground bg-secondary"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-6 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}