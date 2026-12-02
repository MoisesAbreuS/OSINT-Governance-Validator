import React from "react";
import { cn } from "@/lib/utils";
import { Check, Lock } from "lucide-react";

// Framework de seis fases de la investigación OSINT.
// Fases 1, 2, 5 y 6 son operativas dentro del prototipo; las fases 3 y 4 son
// externas al alcance del prototipo.
export const FRAMEWORK_PHASES = [
  { number: 1, name: "Planificación", desc: "Definición de finalidad, alcance, responsable, fuente, nivel de riesgo y base jurídica.", real: true },
  { number: 2, name: "Validación normativa", desc: "Evaluación automática mediante el motor de reglas en cascada (R1–R6).", real: true },
  { number: 3, name: "Recolección", desc: "Obtención controlada de información.", real: false, externalNote: "Fase externa al alcance del prototipo." },
  { number: 4, name: "Análisis", desc: "Procesamiento y verificación cruzada de la información recopilada.", real: false, externalNote: "Fase externa al alcance del prototipo." },
  { number: 5, name: "Supervisión humana", desc: "Revisión humana cuando el resultado de la evaluación lo requiera.", real: true },
  { number: 6, name: "Documentación", desc: "Registro de auditoría y generación/exportación del informe.", real: true }
];

const CIRCLE_STYLES = {
  completed: "bg-emerald-600 text-white border-emerald-600",
  current: "bg-primary text-primary-foreground border-primary ring-4 ring-primary/15",
  pending: "bg-white text-slate-400 border-slate-200",
  external: "bg-white text-slate-300 border-dashed border-slate-300"
};

// states: array de 6 valores ("completed" | "current" | "pending" | "external")
export default function PhaseIndicator({ states }) {
  const phases = FRAMEWORK_PHASES;
  const currentIndex = states.findIndex((s) => s === "current");
  const currentPhase = currentIndex >= 0 ? phases[currentIndex] : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">Framework de seis fases</p>
        <span className="text-[11px] text-slate-400">Indicador de progreso</span>
      </div>

      <div className="flex items-center mt-3">
        {phases.map((p, i) => {
          const s = states[i] || "pending";
          const Icon = s === "completed" ? Check : s === "external" ? Lock : null;
          return (
            <React.Fragment key={p.number}>
              {i > 0 && (
                <div className={cn("h-[3px] flex-1", states[i - 1] === "completed" ? "bg-emerald-400" : "bg-slate-200")} />
              )}
              <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold", CIRCLE_STYLES[s])}>
                {Icon ? <Icon className="h-4 w-4" /> : p.number}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div className="grid grid-cols-6 gap-1 mt-2">
        {phases.map((p, i) => (
          <div key={p.number} className="text-center">
            <p className={cn("text-[10px] leading-tight", states[i] === "current" ? "font-semibold text-primary" : "text-muted-foreground")}>
              F{p.number}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5">
        {currentPhase ? (
          <>
            <p className="text-xs font-semibold text-slate-900">
              Fase {currentPhase.number} — {currentPhase.name}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{currentPhase.desc}</p>
          </>
        ) : (
          <p className="text-xs font-semibold text-emerald-700">Fases operativas del prototipo completadas.</p>
        )}
      </div>

      <div className="mt-2 flex items-start gap-2 rounded-lg border border-dashed border-slate-200 px-3 py-2">
        <Lock className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
        <p className="text-[11px] text-slate-500 leading-relaxed">
          <span className="font-medium">Fases 3 y 4</span> (Recolección y Análisis): fase externa al alcance del prototipo.
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <LegendDot cls="bg-emerald-600" label="Completada" />
        <LegendDot cls="bg-primary" label="Actual" />
        <LegendDot cls="border-2 border-slate-200 bg-white" label="Pendiente" />
        <LegendDot cls="border-2 border-dashed border-slate-300 bg-white" label="Externa" />
      </div>
    </div>
  );
}

function LegendDot({ cls, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("inline-block h-3 w-3 rounded-full", cls)} />
      <span className="text-[11px] text-slate-500">{label}</span>
    </div>
  );
}