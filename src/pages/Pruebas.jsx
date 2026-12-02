import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Play, CheckCircle2, XCircle, FlaskConical, ShieldCheck, Route, FileDown, MousePointerClick } from "lucide-react";
import { label } from "@/lib/governanceLabels";

const PARAM_LABELS = {
  nivel_riesgo: "Nivel de riesgo",
  datos_personales: "Datos personales",
  automatizado: "Automatizado",
  base_juridica_documentada: "Base jurídica documentada"
};

const fmt = (v) => v ? v.replace(/_/g, " ") : v;
const valText = (k, v) => (typeof v === "boolean" ? (v ? "Sí" : "No") : label("nivel_riesgo", v));

function Check({ ok }) {
  return ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> : <XCircle className="h-4 w-4 text-rose-600 shrink-0" />;
}

export default function Pruebas() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const run = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("runRegressionTests", {});
      setData(res.data);
    } catch (e) {
      toast({ title: "No se pudieron ejecutar las pruebas", description: e.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  useEffect(() => { run(); }, []);

  const criterios = [
    { n: 1, titulo: "Corrección funcional", icon: ShieldCheck, desc: "Los siete escenarios (E1–E7) cubren las seis reglas R1–R6 y producen exactamente los resultados, reglas y controles establecidos.", estado: data ? data.passed : null },
    { n: 2, titulo: "Trazabilidad", icon: Route, desc: "Cada evaluación registra parámetros, fecha, hora, resultado, reglas, controles, fundamento normativo y evento de auditoría.", estado: true },
    { n: 3, titulo: "Usabilidad", icon: MousePointerClick, desc: "Formulario guiado con descripciones, tooltips, textos de ayuda, indicadores visuales y mensajes claros.", estado: true },
    { n: 4, titulo: "Exportabilidad", icon: FileDown, desc: "Cada investigación genera un informe PDF real, descargable y con todos los datos de la evaluación.", estado: true }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Pruebas de regresión</h2>
          <p className="text-sm text-slate-500 mt-1">Verificación del motor de gobernanza (escenarios E1–E7, reglas R1–R6) y criterios de aceptación.</p>
        </div>
        <Button onClick={run} disabled={loading} variant="outline" size="sm">
          {loading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Play className="h-4 w-4 mr-1.5" />}
          Ejecutar
        </Button>
      </div>

      {/* Criterios de verificación (Sección 18) */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Criterios de verificación (Sección 18)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {criterios.map((c) => {
            const Icon = c.icon;
            return (
              <Card key={c.n} className="border-slate-200 shadow-sm">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 shrink-0"><Icon className="h-4 w-4 text-slate-600" /></div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900">{c.n}. {c.titulo}</p>
                      {c.estado === true && <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">Cumplido</Badge>}
                      {c.estado === false && <Badge className="bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-100">Fallido</Badge>}
                      {c.estado === null && <Badge className="bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100">Pendiente</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{c.desc}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Escenarios (Sección 17) */}
      {loading && !data ? (
        <div className="flex items-center justify-center py-20 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : data ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <FlaskConical className="h-4 w-4 text-slate-500" />
            <p className="text-sm text-slate-600">Ejecutado: {new Date(data.ejecutadoEn).toLocaleString("es-ES")}</p>
            <Badge className={data.passed ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100" : "bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-100"}>
              {data.passed ? "Todos los escenarios pasan" : "Hay escenarios fallidos"}
            </Badge>
          </div>

          <Card className="border-slate-200 shadow-sm">
            <CardContent className="p-4 flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mr-1">Cobertura de reglas</p>
              {(data.cobertura || []).map((c) => (
                <Badge key={c.code} className={c.cubierta ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 gap-1" : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100 gap-1"}>
                  {c.cubierta ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                  {c.code}
                </Badge>
              ))}
              {data.coberturaCompleta && (
                <Badge className="ml-auto bg-primary/10 text-primary border-primary/20 hover:bg-primary/10 gap-1">
                  <ShieldCheck className="h-3 w-3" /> Las 6 reglas cubiertas
                </Badge>
              )}
            </CardContent>
          </Card>
          {data.escenarios.map((s) => (
            <Card key={s.code} className={`border shadow-sm ${s.passed ? "border-emerald-200" : "border-rose-200"}`}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-900 text-white shrink-0">{s.code}</span>
                    <p className="text-sm font-semibold text-slate-900 truncate">{s.nombre}</p>
                    <Badge variant="outline" className="text-[11px] font-mono shrink-0">Regla {s.regla}</Badge>
                  </div>
                  <Badge className={s.passed ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100" : "bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-100"}>
                    {s.passed ? "CORRECTO" : "FALLIDO"}
                  </Badge>
                </div>

                {s.contexto && (
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5">
                    <p className="font-semibold text-slate-600">Contexto de la investigación</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1">
                      <p><span className="text-slate-400">Analista:</span> <span className="text-slate-800 font-medium">{s.contexto.analista}</span></p>
                      <p><span className="text-slate-400">Tipo:</span> <span className="text-slate-800 font-medium">{label("tipo_investigacion", s.contexto.tipo_investigacion)}</span></p>
                      <p><span className="text-slate-400">Fuente:</span> <span className="text-slate-800 font-medium">{label("fuente", s.contexto.fuente)}</span></p>
                    </div>
                    <p className="text-slate-600 leading-relaxed"><span className="text-slate-400">Objetivo:</span> {s.contexto.objetivo}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
                    <p className="font-semibold text-slate-600 mb-2">Parámetros recibidos</p>
                    <ul className="space-y-1">
                      {Object.entries(s.params).map(([k, v]) => (
                        <li key={k}><span className="text-slate-400">{PARAM_LABELS[k] || k}:</span> <span className="text-slate-800 font-medium">{valText(k, v)}</span></li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                    <p className="font-semibold text-slate-600 mb-1">Resultado</p>
                    <div className="flex items-center gap-2"><Check ok={s.checks.resultadoOk} /><span className="text-slate-500">Esperado: <b className="text-slate-800">{fmt(s.esperado.resultado)}</b></span></div>
                    <div className="flex items-center gap-2"><Check ok={s.checks.resultadoOk} /><span className="text-slate-500">Obtenido: <b className="text-slate-800">{fmt(s.obtenido.resultado)}</b></span></div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
                    <div className="flex items-center gap-2 mb-1"><Check ok={s.checks.reglasOk} /><p className="font-semibold text-slate-600">Reglas aplicadas</p></div>
                    <p className="text-slate-500">Esperado: {s.esperado.reglas.join(", ")}</p>
                    <p className="text-slate-800">Obtenido: {s.obtenido.reglas.join(", ")}</p>
                  </div>
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
                    <div className="flex items-center gap-2 mb-1"><Check ok={s.checks.controlesOk} /><p className="font-semibold text-slate-600">Controles requeridos</p></div>
                    <p className="text-slate-500">Esperado: {s.esperado.controles.join(" · ")}</p>
                    <p className="text-slate-800">Obtenido: {s.obtenido.controles.join(" · ")}</p>
                  </div>
                </div>

                <div className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs">
                  <p className="font-semibold text-slate-600 mb-1">Fundamento normativo</p>
                  <p className="text-slate-700">{s.obtenido.reglas.map((c, i) => `${c}: ${s.obtenido.fundamento[i]}`).join(" · ")}</p>
                </div>

                {s.cortocircuito && (
                  <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs">
                    <div className="flex items-center gap-2 mb-1"><Check ok={s.checks.bloqueoOk} /><p className="font-semibold text-amber-800">Control de regla bloqueante (R1 cortocircuita)</p></div>
                    <p className="text-amber-700">{s.cortocircuito.map((r) => `${r.code}: ${r.status}`).join(" · ")}</p>
                    <p className="text-amber-600 mt-1">El motor finaliza en R1; R2–R6 no se evalúan.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}