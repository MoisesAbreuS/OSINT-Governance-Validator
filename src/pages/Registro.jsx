import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { label, LABELS } from "@/lib/governanceLabels";
import PhaseIndicator from "@/components/PhaseIndicator";
import { Loader2, ShieldCheck, BookOpen, RotateCcw, ListChecks, ExternalLink, Info, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { fundamentoHelp } from "@/lib/fundamentoHelp";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import FieldLabel from "@/components/FieldLabel";

const EMPTY = {
  analista: "", tipo_investigacion: "", objetivo: "", fuente: "", nivel_riesgo: "bajo",
  datos_personales: false, automatizado: false, base_juridica_documentada: false, base_juridica_descripcion: ""
};
const opt = (g) => Object.entries(LABELS[g]).map(([value, lab]) => ({ value, label: lab }));

const BANNER = {
  APROBADO: {
    left: "border-l-emerald-500", text: "text-emerald-700", iconBg: "bg-emerald-100", iconColor: "text-emerald-600",
    Icon: CheckCircle2, label: "APROBADO",
    phrase: "Puede proceder. No se detectaron controles obligatorios adicionales."
  },
  APROBADO_CON_CONTROLES: {
    left: "border-l-amber-500", text: "text-amber-700", iconBg: "bg-amber-100", iconColor: "text-amber-600",
    Icon: AlertTriangle, label: "APROBADO CON CONTROLES",
    phrase: "Puede proceder con los siguientes controles."
  },
  NO_APROBADO: {
    left: "border-l-rose-500", text: "text-rose-700", iconBg: "bg-rose-100", iconColor: "text-rose-600",
    Icon: XCircle, label: "NO APROBADO",
    phrase: "No puede proceder: corrija la causa del bloqueo (por ejemplo, una EIPD previa) y vuelva a evaluarla como versión nueva."
  }
};

function Indicator({ label: lbl, value }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-4">
        <p className="text-2xl font-semibold text-slate-900 leading-none">{value}</p>
        <p className="text-xs text-slate-500 mt-1.5">{lbl}</p>
      </CardContent>
    </Card>
  );
}

function SwitchRow({ title, value, onChange, help, tip }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-slate-800">{title}</p>
          {tip && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="text-slate-400 hover:text-slate-700 focus:outline-none" aria-label="Ayuda del parámetro">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs"><p className="text-xs leading-relaxed">{tip}</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{help}</p>
      </div>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}

export default function Registro() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [indicators, setIndicators] = useState({ total: 0, APROBADO: 0, APROBADO_CON_CONTROLES: 0, NO_APROBADO: 0 });
  const [loadingInd, setLoadingInd] = useState(true);
  const [versionDe, setVersionDe] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vd = params.get("version_de");
    if (vd) {
      setVersionDe(vd);
      base44.entities.Investigation.get(vd).then((inv) => {
        if (inv) setForm({
          analista: inv.analista || "", tipo_investigacion: inv.tipo_investigacion || "", objetivo: inv.objetivo || "",
          fuente: inv.fuente || "", nivel_riesgo: inv.nivel_riesgo || "bajo",
          datos_personales: !!inv.datos_personales, automatizado: !!inv.automatizado,
          base_juridica_documentada: !!inv.base_juridica_documentada, base_juridica_descripcion: inv.base_juridica_descripcion || ""
        });
      }).catch(() => toast({ title: "No se pudo cargar la versión anterior", variant: "destructive" }));
    }
  }, []);

  const loadIndicators = async () => {
    setLoadingInd(true);
    try {
      let totalRes = await base44.entities.Investigation.count({});
      // Sección 16 — datos de demostración automáticos en el primer inicio.
      if (totalRes === 0) {
        try { await base44.functions.invoke("seedDemoData"); } catch (e) { /* ignore */ }
        totalRes = await base44.entities.Investigation.count({});
      }
      const aggRes = await base44.entities.Investigation.aggregate({ groupBy: "resultado" });
      const rows = aggRes.rows || [];
      const c = (r) => (rows.find((x) => x.resultado === r) || {}).count || 0;
      setIndicators({ total: totalRes, APROBADO: c("APROBADO"), APROBADO_CON_CONTROLES: c("APROBADO_CON_CONTROLES"), NO_APROBADO: c("NO_APROBADO") });
    } catch (e) { /* ignore */ }
    finally { setLoadingInd(false); }
  };
  useEffect(() => { loadIndicators(); }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const requiredFilled = !!(form.analista && form.tipo_investigacion && form.objetivo && form.fuente);
  const phase1Complete = requiredFilled;
  const phase2Complete = !!resultado;
  const phaseStates = [
    phase1Complete ? "completed" : "current",
    !phase1Complete ? "pending" : phase2Complete ? "completed" : "current",
    "external",
    "external",
    phase1Complete && phase2Complete ? "current" : "pending",
    "pending"
  ];

  const handleValidar = async () => {
    if (!requiredFilled) {
      toast({ title: "Campos obligatorios", description: "Complete analista, tipo, objetivo y fuente.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      // Sección 20 — creación y evaluación validadas en el servidor. El cliente
      // no determina resultado/reglas/controles; los calcula el motor backend.
      const res = await base44.functions.invoke("createInvestigation", { ...form, version_de: versionDe || null });
      setResultado({ evaluation: res.data.evaluation, id: res.data.id, version: res.data.version });
      await loadIndicators();
      toast({ title: "Evaluación completada", description: "El motor de gobernanza ejecutó la validación." });
    } catch (e) {
      toast({ title: "No se pudo validar", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const resetResultado = () => {
    setResultado(null);
    setForm(EMPTY);
    setVersionDe(null);
    if (window.location.search) navigate("/", { replace: true });
  };

  const ev = resultado?.evaluation;
  const banner = ev ? BANNER[ev.resultado] : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Registro de investigación OSINT</h2>
        <p className="text-sm text-slate-500 mt-1">Control previo de gobernanza: registre y valide antes de ejecutar.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicator label="Total de investigaciones" value={indicators.total} />
        <Indicator label="Aprobadas" value={indicators.APROBADO} />
        <Indicator label="Con controles" value={indicators.APROBADO_CON_CONTROLES} />
        <Indicator label="No aprobadas" value={indicators.NO_APROBADO} />
      </div>

      {versionDe && !resultado && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Editando una investigación validada: al validar se creará una <strong>nueva versión</strong> con nuevo ID y nueva fecha, conservando el registro anterior (Sección 8).
        </div>
      )}

      {!resultado ? (
        <>
          <PhaseIndicator states={phaseStates} />

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Datos de la investigación</CardTitle>
              <CardDescription className="text-xs">Pase el cursor sobre el icono de información de cada campo para ver su guía. Los campos con * son obligatorios.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <FieldLabel required tip="Persona que solicita y ejecuta la investigación OSINT. Queda registrada como responsable en la trazabilidad de la evaluación.">Analista responsable</FieldLabel>
                <Input value={form.analista} onChange={(e) => set("analista", e.target.value)} placeholder="Nombre de la persona que solicita y ejecuta la investigación" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <FieldLabel required tip="Categoría que mejor describe el propósito de la investigación. Determina el contexto y la proporcionalidad del análisis.">Tipo de investigación</FieldLabel>
                  <Select value={form.tipo_investigacion} onValueChange={(v) => set("tipo_investigacion", v)}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>{opt("tipo_investigacion").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <FieldLabel required tip="Origen principal de la información que se analizará (redes sociales, foros, repositorios, dark web, etc.).">Fuente de información principal</FieldLabel>
                  <Select value={form.fuente} onValueChange={(v) => set("fuente", v)}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>{opt("fuente").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <FieldLabel required tip="Finalidad específica y limitada de la investigación. Una finalidad clara es un requisito del principio de limitación de fines (RGPD art. 5(1)(b))." help="Ejemplo correcto: «Detectar suplantación de marca en cuentas públicas». Evite finalidades vagas como «investigar a una persona».">Objetivo de la investigación</FieldLabel>
                <Textarea value={form.objetivo} onChange={(e) => set("objetivo", e.target.value)} rows={3} placeholder="Declaración de finalidad de la investigación." />
              </div>
              <div className="space-y-1.5">
                <FieldLabel required tip="Estimación del riesgo para los derechos y libertades de las personas. Riesgo alto combinado con datos personales activa la regla R2 (EIPD previa)." help="Bajo: sin impacto apreciable · Medio: impacto limitado · Alto: impacto significativo (con datos personales exige EIPD).">Nivel de riesgo estimado</FieldLabel>
                <Select value={form.nivel_riesgo} onValueChange={(v) => set("nivel_riesgo", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{opt("nivel_riesgo").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Parámetros del motor de reglas</CardTitle>
              <CardDescription className="text-xs">Determinan las reglas que el motor activa en cascada (Fase 2).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <SwitchRow title="¿Se recopilan datos personales?" value={form.datos_personales} onChange={(v) => set("datos_personales", v)} help="Activa las validaciones relativas al tratamiento de datos personales." tip="Marque «Sí» si la investigación recopila o trata datos que identifican a una persona. Activa R2 (riesgo alto) o R3 (riesgo no alto)." />
              <SwitchRow title="¿Proceso automatizado?" value={form.automatizado} onChange={(v) => set("automatizado", v)} help="Activa el requisito de supervisión humana cuando exista procesamiento automatizado." tip="Marque «Sí» si existe toma de decisiones o perfilado automatizado. Activa la regla R4 (supervisión humana del análisis)." />
              <SwitchRow title="¿Existe base jurídica documentada?" value={form.base_juridica_documentada} onChange={(v) => set("base_juridica_documentada", v)} help="La ausencia de base jurídica documentada bloquea automáticamente la investigación mediante la regla R1." tip="Marque «Sí» solo si existe una base jurídica documentada (interés legítimo, obligación legal, consentimiento, etc.). Si no, la regla R1 bloquea la investigación de inmediato." />
              <div className="space-y-1.5 pl-1">
                <Label>Descripción de la base jurídica (opcional)</Label>
                <Input value={form.base_juridica_descripcion} onChange={(e) => set("base_juridica_descripcion", e.target.value)} placeholder="Ej. Interés legítimo, obligación legal, consentimiento..." />
                <p className="text-[11px] text-slate-400">Orientación: Interés legítimo · Obligación legal · Consentimiento · Ejecución contractual.</p>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <Link to="/reglas" className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" /> Ver marco de reglas R1–R6
            </Link>
            <Button onClick={handleValidar} disabled={saving} size="lg">
              {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-1.5" />}
              Validar investigación
            </Button>
          </div>
        </>
      ) : (
        <div className="space-y-5">
          <Card className={cn("overflow-hidden border-l-4 shadow-sm", banner.left)}>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", banner.iconBg)}>
                  <banner.Icon className={cn("h-6 w-6", banner.iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Resultado general · Versión {resultado.version}
                  </p>
                  <p className={cn("mt-0.5 text-2xl font-bold font-heading", banner.text)}>{banner.label}</p>
                  <p className="mt-1 text-sm text-foreground/80">{banner.phrase}</p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <p className="text-sm font-semibold font-heading text-foreground">Reglas activadas</p>
                {ev.reglas_aplicadas.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Ninguna regla activada.</p>
                ) : ev.reglas_aplicadas.map((r) => (
                  <div key={r.code} className="rounded-lg border border-border bg-secondary/40 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-mono font-medium text-muted-foreground">{r.code}</p>
                      <p className="text-sm font-medium text-foreground">{r.name}</p>
                    </div>
                    <dl className="mt-1.5 space-y-0.5 text-xs">
                      <div className="flex gap-1"><dt className="w-20 shrink-0 text-muted-foreground">Descripción:</dt><dd className="text-foreground/80">{r.description}</dd></div>
                      <div className="flex gap-1"><dt className="w-20 shrink-0 text-muted-foreground">Condición:</dt><dd className="text-foreground/80">{r.condition_text}</dd></div>
                      <div className="flex gap-1"><dt className="w-20 shrink-0 text-muted-foreground">Fundamento:</dt><dd className="text-foreground/80">{r.fundamento}{fundamentoHelp(r.fundamento) && <span className="block text-muted-foreground">{fundamentoHelp(r.fundamento)}</span>}</dd></div>
                    </dl>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-base">Controles requeridos</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {ev.controles_requeridos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin controles requeridos.</p>
              ) : ev.controles_requeridos.map((c, i) => (
                <div key={i} className="rounded-lg border border-border px-3 py-2.5">
                  <p className="text-sm font-medium text-foreground">{c.control}</p>
                  <dl className="mt-1.5 space-y-0.5 text-xs">
                    <div className="flex gap-1"><dt className="w-20 shrink-0 text-muted-foreground">Regla origen:</dt><dd className="text-foreground/80">{c.regla} — {c.regla_nombre}</dd></div>
                    <div className="flex gap-1"><dt className="w-20 shrink-0 text-muted-foreground">Fundamento:</dt><dd className="text-foreground/80">{c.fundamento}{fundamentoHelp(c.fundamento) && <span className="block text-muted-foreground">{fundamentoHelp(c.fundamento)}</span>}</dd></div>
                  </dl>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Este resultado corresponde a una evaluación automatizada basada en las reglas del framework y no constituye una garantía jurídica.
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={resetResultado}><RotateCcw className="h-4 w-4 mr-1.5" /> Registrar nueva</Button>
            <Link to="/historial"><Button variant="outline"><ListChecks className="h-4 w-4 mr-1.5" /> Ver en historial</Button></Link>
            <Link to={`/investigaciones/${resultado.id}`}><Button variant="outline"><ExternalLink className="h-4 w-4 mr-1.5" /> Ver detalle</Button></Link>
          </div>
        </div>
      )}
    </div>
  );
}