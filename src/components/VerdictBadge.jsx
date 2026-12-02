import React from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

const RESULTADO_CONFIG = {
  APROBADO: { label: "Aprobado", className: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2, iconClass: "text-emerald-600" },
  APROBADO_CON_CONTROLES: { label: "Aprobado con controles", className: "bg-amber-50 text-amber-700 border-amber-200", icon: AlertTriangle, iconClass: "text-amber-600" },
  NO_APROBADO: { label: "No aprobado", className: "bg-rose-50 text-rose-700 border-rose-200", icon: XCircle, iconClass: "text-rose-600" }
};

export function ResultadoBadge({ resultado, className }) {
  const cfg = RESULTADO_CONFIG[resultado];
  if (!cfg) return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium text-slate-400", className)}>Sin evaluar</span>;
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium", cfg.className, className)}>
      <Icon className={cn("h-3.5 w-3.5", cfg.iconClass)} />
      {cfg.label}
    </span>
  );
}

const ESTADO_CONFIG = {
  activo: "bg-emerald-50 text-emerald-700 border-emerald-200",
  archivado: "bg-slate-100 text-slate-500 border-slate-200"
};
const ESTADO_LABELS = { activo: "Activo", archivado: "Archivado" };

export function EstadoBadge({ estado, className }) {
  const cls = ESTADO_CONFIG[estado] || "bg-slate-100 text-slate-600 border-slate-200";
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", cls, className)}>{ESTADO_LABELS[estado] || estado || "—"}</span>;
}

const DECISION_CONFIG = {
  aprobada: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rechazada: "bg-rose-50 text-rose-700 border-rose-200",
  correcciones_solicitadas: "bg-amber-50 text-amber-700 border-amber-200"
};
const DECISION_LABELS = { aprobada: "Aprobada", rechazada: "Rechazada", correcciones_solicitadas: "Correcciones solicitadas" };

export function DecisionBadge({ decision, className }) {
  const cls = DECISION_CONFIG[decision] || "bg-slate-100 text-slate-600 border-slate-200";
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", cls, className)}>{DECISION_LABELS[decision] || decision || "—"}</span>;
}

export function RuleStatusBadge({ status, resultType }) {
  if (status === "activada") {
    const map = {
      NO_APROBADO: { label: "No aprobado", cls: "bg-rose-50 text-rose-700 border-rose-200" },
      APROBADO_CON_CONTROLES: { label: "Aprobado con controles", cls: "bg-amber-50 text-amber-700 border-amber-200" },
      APROBADO: { label: "Aprobado", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
    };
    const cfg = map[resultType] || { label: "Activada", cls: "bg-slate-100 text-slate-600 border-slate-200" };
    return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium", cfg.cls)}>{cfg.label}</span>;
  }
  const map = {
    evaluada: { label: "Evaluada", cls: "bg-slate-100 text-slate-500 border-slate-200" },
    no_evaluada: { label: "No evaluada", cls: "bg-slate-50 text-slate-400 border-slate-200" }
  };
  const cfg = map[status] || { label: status, cls: "bg-slate-100 text-slate-600 border-slate-200" };
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium", cfg.cls)}>{cfg.label}</span>;
}

export function ResultTypeBadge({ resultType }) {
  const map = {
    NO_APROBADO: { label: "No aprobado", cls: "bg-rose-50 text-rose-700 border-rose-200" },
    APROBADO_CON_CONTROLES: { label: "Aprobado con controles", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    APROBADO: { label: "Aprobado", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
  };
  const cfg = map[resultType] || { label: resultType || "—", cls: "bg-slate-100 text-slate-600 border-slate-200" };
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium", cfg.cls)}>{cfg.label}</span>;
}

export function SeverityBadge({ severity }) {
  const map = {
    bloqueante: "bg-rose-50 text-rose-700 border-rose-200",
    control: "bg-amber-50 text-amber-700 border-amber-200",
    recomendacion: "bg-slate-100 text-slate-600 border-slate-200"
  };
  const labels = { bloqueante: "Bloqueante", control: "Control", recomendacion: "Recomendación" };
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium", map[severity])}>{labels[severity]}</span>;
}