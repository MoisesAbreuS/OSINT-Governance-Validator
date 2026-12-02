import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/use-toast";
import { ResultadoBadge, EstadoBadge, DecisionBadge, ResultTypeBadge } from "@/components/VerdictBadge";
import { label, LABELS } from "@/lib/governanceLabels";
import { exportInvestigationPdf } from "@/lib/exportInvestigationPdf";
import { fundamentoHelp } from "@/lib/fundamentoHelp";
import { Loader2, ShieldCheck, FileDown, ScrollText, ArrowLeft, UserCheck, Archive, GitBranch } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

function Field({ label: lbl, value }) {
  return (
    <div>
      <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">{lbl}</p>
      <p className="text-sm text-slate-800 mt-0.5 whitespace-pre-wrap">{value || "—"}</p>
    </div>
  );
}

const opt = (group) => Object.entries(LABELS[group]).map(([value, lab]) => ({ value, label: lab }));

export default function InvestigationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [inv, setInv] = useState(null);
  const [events, setEvents] = useState([]);
  const [supervisions, setSupervisions] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [supForm, setSupForm] = useState({ supervisor: "", decision: "", comentario: "" });
  const [savingSup, setSavingSup] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [investigation, evRes, supRes] = await Promise.all([
        base44.entities.Investigation.get(id),
        base44.entities.EventoAuditoria.filter({ investigacion_id: id }, { sort: "-created_date", limit: 50 }),
        base44.entities.Supervision.filter({ investigacion_id: id }, { sort: "-created_date", limit: 50 })
      ]);
      setInv(investigation);
      setEvents(evRes.items || []);
      setSupervisions(supRes.items || []);
    } catch (e) {
      toast({ title: "Error", description: e.message || "No se pudo cargar la investigación.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleNewVersion = () => {
    navigate(`/?version_de=${id}`);
  };

  const handleArchive = async () => {
    setArchiving(true);
    try {
      const nuevo = inv.estado === "archivado" ? "activo" : "archivado";
      await base44.entities.Investigation.update(id, { estado: nuevo });
      await base44.entities.EventoAuditoria.create({
        investigacion_id: id, tipo_evento: "cambio_estado",
        descripcion: `Estado cambiado a "${label("estado", nuevo)}".`, usuario: inv.analista
      });
      toast({ title: "Estado actualizado" });
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setArchiving(false);
    }
  };

  const handleAddSupervision = async () => {
    if (!supForm.supervisor || !supForm.decision) {
      toast({ title: "Campos requeridos", description: "Indique supervisor y decisión.", variant: "destructive" });
      return;
    }
    setSavingSup(true);
    try {
      // Sección 20 — la decisión de supervisión se valida en el servidor.
      await base44.functions.invoke("registerSupervision", {
        investigacion_id: id, supervisor: supForm.supervisor, decision: supForm.decision, comentario: supForm.comentario
      });
      setSupForm({ supervisor: "", decision: "", comentario: "" });
      toast({ title: "Supervisión registrada" });
      await load();
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSavingSup(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      exportInvestigationPdf(inv, supervisions, events);
      await base44.entities.EventoAuditoria.create({
        investigacion_id: id, tipo_evento: "exportacion",
        descripcion: "Exportación del informe de gobernanza en PDF.", usuario: inv.analista
      });
      toast({ title: "Informe generado", description: "El PDF se descargó correctamente." });
      await load();
    } catch (e) {
      toast({ title: "No fue posible generar el informe PDF", description: e.message, variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (!inv) {
    return <div className="text-center py-20 text-slate-500">Investigación no encontrada.</div>;
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-slate-500">
        <ArrowLeft className="h-4 w-4 mr-1" /> Volver
      </Button>

      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {inv.version > 1 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                <GitBranch className="h-3 w-3" /> Versión {inv.version}
              </span>
            )}
            {inv.is_latest === false && (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-400">Versión histórica</span>
            )}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 leading-snug">{inv.objetivo || "Investigación OSINT"}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {inv.analista || "Sin analista"} · {label("tipo_investigacion", inv.tipo_investigacion)} · {new Date(inv.created_date).toLocaleDateString("es-ES")}
          </p>
          <div className="flex items-center gap-2 mt-3">
            <EstadoBadge estado={inv.estado} />
            {inv.resultado && <ResultadoBadge resultado={inv.resultado} />}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleNewVersion}>
            <GitBranch className="h-4 w-4 mr-1.5" /> Crear nueva versión
          </Button>
          <Button variant="outline" size="sm" onClick={handleArchive} disabled={archiving}>
            {archiving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Archive className="h-4 w-4 mr-1.5" />}
            {inv.estado === "archivado" ? "Reactivar" : "Archivar"}
          </Button>
          <Button size="sm" onClick={handleExport} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FileDown className="h-4 w-4 mr-1.5" />}
            Exportar PDF
          </Button>
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Parámetros registrados</CardTitle>
          <CardDescription className="text-xs">Datos sometidos al control previo de gobernanza.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Analista responsable" value={inv.analista} />
            <Field label="Tipo de investigación" value={label("tipo_investigacion", inv.tipo_investigacion)} />
          </div>
          <Separator />
          <Field label="Objetivo (finalidad)" value={inv.objetivo} />
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Fuente de información" value={label("fuente", inv.fuente)} />
            <Field label="Nivel de riesgo" value={label("nivel_riesgo", inv.nivel_riesgo)} />
          </div>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Datos personales" value={inv.datos_personales ? "Sí" : "No"} />
            <Field label="Proceso automatizado" value={inv.automatizado ? "Sí" : "No"} />
            <Field label="Base jurídica documentada" value={inv.base_juridica_documentada ? "Sí" : "No"} />
          </div>
          {inv.base_juridica_descripcion && <Field label="Descripción de la base jurídica" value={inv.base_juridica_descripcion} />}
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-700" /> Resultado de la evaluación
          </CardTitle>
          <CardDescription className="text-xs">Resultado, reglas activadas y controles requeridos por el motor de gobernanza. Esta evaluación es inmutable (Sección 8).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Resultado global:</span>
            <ResultadoBadge resultado={inv.resultado} />
          </div>
          {inv.reglas_aplicadas && inv.reglas_aplicadas.length > 0 ? (
            <div className="space-y-2.5">
              {inv.reglas_aplicadas.map((r) => (
                <div key={r.code} className="rounded-md border border-slate-100 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-mono font-medium text-slate-700">{r.code}</p>
                    <p className="text-sm font-medium text-slate-900">{r.name}</p>
                    <span className="ml-auto"><ResultTypeBadge resultType={r.result_type} /></span>
                  </div>
                  <dl className="mt-1.5 space-y-0.5 text-xs">
                    <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Descripción:</dt><dd className="text-slate-700">{r.description}</dd></div>
                    <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Condición:</dt><dd className="text-slate-700">{r.condition_text}</dd></div>
                    <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Fundamento:</dt><dd className="text-slate-700">{r.fundamento}{fundamentoHelp(r.fundamento) && <span className="block text-slate-500">{fundamentoHelp(r.fundamento)}</span>}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-4 text-center">Esta investigación aún no ha sido evaluada.</p>
          )}
          {inv.controles_requeridos && inv.controles_requeridos.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Controles requeridos</p>
                {inv.controles_requeridos.map((c, i) => (
                  <div key={i} className="rounded-md border border-slate-100 px-3 py-2">
                    <p className="text-sm font-medium text-slate-900">{c.control}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Regla origen: {c.regla} — {c.regla_nombre} · Fundamento: {c.fundamento}</p>
                    {fundamentoHelp(c.fundamento) && <p className="text-[11px] text-slate-500 mt-0.5">{fundamentoHelp(c.fundamento)}</p>}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-slate-700" /> Supervisión humana (Fase 5)
            </CardTitle>
            <CardDescription className="text-xs">La decisión de supervisión no modifica la evaluación automática.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 rounded-md border border-slate-100 p-3">
              <div className="space-y-1.5">
                <Label>Supervisor *</Label>
                <Input value={supForm.supervisor} onChange={(e) => setSupForm((s) => ({ ...s, supervisor: e.target.value }))} placeholder="Nombre del supervisor" />
              </div>
              <div className="space-y-1.5">
                <Label>Decisión *</Label>
                <Select value={supForm.decision} onValueChange={(v) => setSupForm((s) => ({ ...s, decision: v }))}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent>
                    {opt("decision").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Comentario</Label>
                <Textarea value={supForm.comentario} onChange={(e) => setSupForm((s) => ({ ...s, comentario: e.target.value }))} rows={2} placeholder="Observaciones de la revisión." />
              </div>
              <Button size="sm" onClick={handleAddSupervision} disabled={savingSup}>
                {savingSup ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : null}
                Registrar supervisión
              </Button>
            </div>
            {supervisions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Sin supervisiones registradas.</p>
            ) : (
              <div className="space-y-2.5">
                {supervisions.map((s) => (
                  <div key={s.id} className="border-l-2 border-slate-200 pl-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">{s.supervisor}</p>
                      <DecisionBadge decision={s.decision} />
                    </div>
                    {s.comentario && <p className="text-xs text-slate-500 mt-0.5">{s.comentario}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">{s.fecha ? new Date(s.fecha).toLocaleString("es-ES") : ""}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-slate-700" /> Eventos de auditoría
            </CardTitle>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Sin eventos registrados.</p>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 text-sm border-l-2 border-slate-200 pl-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800">{ev.tipo_evento}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{ev.descripcion}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{ev.usuario ? `Usuario: ${ev.usuario} · ` : ""}{new Date(ev.created_date).toLocaleString("es-ES")}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}