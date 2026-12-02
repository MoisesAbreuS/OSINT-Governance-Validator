import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { SeverityBadge, ResultTypeBadge } from "@/components/VerdictBadge";
import { label } from "@/lib/governanceLabels";
import { fundamentoHelp } from "@/lib/fundamentoHelp";
import { Loader2, BookOpen } from "lucide-react";

export default function Rules() {
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.ValidationRule.filter({ enabled: true }, { sort: "code", limit: 100 });
        setRules(res.items || []);
      } catch (e) {
        setError(e.message || "No se pudieron cargar las reglas.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Reglas de gobernanza</h2>
        <p className="text-sm text-slate-500 mt-1">
          Conjunto normativo que el motor aplica para evaluar cada investigación OSINT registrada.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-5 py-4 flex items-start gap-3">
        <BookOpen className="h-5 w-5 text-slate-600 mt-0.5 shrink-0" />
        <p className="text-xs text-slate-600 leading-relaxed">
          Las reglas se clasifican por severidad: <strong>bloqueante</strong> detiene la investigación,
          <strong> control</strong> exige medidas adicionales y <strong>recomendación</strong> orienta sin bloquear.
          La evaluación es automatizada y no constituye garantía jurídica.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : (
        <div className="space-y-2.5">
          {rules.map((rule) => (
            <Card key={rule.id} className="border-slate-200 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="w-24 shrink-0">
                    <p className="text-xs font-mono font-semibold text-slate-700">{rule.code}</p>
                    <div className="mt-1.5"><SeverityBadge severity={rule.severity} /></div>
                    {rule.result_type && <div className="mt-1.5"><ResultTypeBadge resultType={rule.result_type} /></div>}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{rule.name}</p>
                      <span className="text-[11px] text-slate-400 uppercase tracking-wide">{label("category", rule.category)}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>
                    {rule.control_requerido && (
                      <p className="text-xs text-slate-700"><span className="font-medium">Control requerido:</span> {rule.control_requerido}</p>
                    )}
                    {rule.fundamento && (
                      <div className="text-[11px] text-slate-400">
                        <p><span className="font-medium">Fundamento:</span> {rule.fundamento}</p>
                        {fundamentoHelp(rule.fundamento) && <p className="text-slate-500">{fundamentoHelp(rule.fundamento)}</p>}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {rules.length === 0 && (
            <Card className="border-dashed border-slate-300">
              <CardContent className="py-12 text-center text-sm text-slate-500">
                No hay reglas registradas en el sistema.
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}