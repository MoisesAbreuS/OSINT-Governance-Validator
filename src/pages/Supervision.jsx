import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { ResultadoBadge } from "@/components/VerdictBadge";
import { useToast } from "@/components/ui/use-toast";
import { label, LABELS } from "@/lib/governanceLabels";
import { Loader2, UserCheck, AlertTriangle, ArrowRight, Search } from "lucide-react";

const opt = (g) => Object.entries(LABELS[g] || {}).map(([value, lab]) => ({ value, label: lab }));
const NEEDS_COMMENT = ["rechazada", "correcciones_solicitadas"];
const BASE_QUERY = { $or: [{ "reglas_aplicadas.code": "R4" }, { "reglas_aplicadas.code": "R5" }, { resultado: "NO_APROBADO" }] };

export default function Supervision() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [forms, setForms] = useState({});
  const [saving, setSaving] = useState(null);
  const [search, setSearch] = useState("");
  const [resultadoF, setResultadoF] = useState("all");
  const [riesgoF, setRiesgoF] = useState("all");
  const [tipoF, setTipoF] = useState("all");

  const hasFilters = !!search.trim() || resultadoF !== "all" || riesgoF !== "all" || tipoF !== "all";

  const buildQuery = useCallback(() => {
    const conds = [BASE_QUERY];
    if (search.trim()) {
      const rx = { $regex: search.trim(), $options: "i" };
      conds.push({ $or: [{ analista: rx }, { objetivo: rx }] });
    }
    if (resultadoF !== "all") conds.push({ resultado: resultadoF });
    if (riesgoF !== "all") conds.push({ nivel_riesgo: riesgoF });
    if (tipoF !== "all") conds.push({ tipo_investigacion: tipoF });
    return { $and: conds };
  }, [search, resultadoF, riesgoF, tipoF]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Investigation.filter(buildQuery(), {
        sort: "-created_date", limit: 50,
        fields: ["analista", "objetivo", "nivel_riesgo", "resultado", "reglas_aplicadas", "controles_requeridos", "created_date"]
      });
      setItems(res.items || []);
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [buildQuery, toast]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const setField = (id, k, v) => setForms((f) => ({ ...f, [id]: { ...(f[id] || {}), [k]: v } }));

  const handleSave = async (inv) => {
    const f = forms[inv.id] || {};
    if (!f.supervisor || !f.decision) {
      toast({ title: "Campos requeridos", description: "Indique supervisor y decisión.", variant: "destructive" });
      return;
    }
    if (inv.resultado === "NO_APROBADO" && f.decision === "aprobada") {
      toast({ title: "No permitido", description: "Una investigación no aprobada no puede aprobarse por supervisión.", variant: "destructive" });
      return;
    }
    if (NEEDS_COMMENT.includes(f.decision) && !(f.comentario || "").trim()) {
      toast({ title: "Motivo requerido", description: "Indica el motivo de la decisión.", variant: "destructive" });
      return;
    }
    setSaving(inv.id);
    try {
      // Sección 20 — la decisión de supervisión se valida en el servidor.
      await base44.functions.invoke("registerSupervision", {
        investigacion_id: inv.id, supervisor: f.supervisor, decision: f.decision, comentario: f.comentario || ""
      });
      toast({ title: "Supervisión registrada" });
      setForms((f) => ({ ...f, [inv.id]: {} }));
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Supervisión humana</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Bandeja de investigaciones que activaron R4, R5 o cuyo resultado es NO APROBADO. La decisión de supervisión
          no modifica la evaluación automática original.
        </p>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por analista u objetivo..." className="pl-9" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Select value={resultadoF} onValueChange={setResultadoF}>
              <SelectTrigger><SelectValue placeholder="Resultado" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los resultados</SelectItem>
                {opt("resultado").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={riesgoF} onValueChange={setRiesgoF}>
              <SelectTrigger><SelectValue placeholder="Riesgo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los riesgos</SelectItem>
                {opt("nivel_riesgo").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={tipoF} onValueChange={setTipoF}>
              <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {opt("tipo_investigacion").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {loading ? "Filtrando..." : `${items.length} investigación${items.length === 1 ? "" : "es"}`}
            </p>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setResultadoF("all"); setRiesgoF("all"); setTipoF("all"); }}>
                Limpiar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <Card className="border-dashed shadow-sm">
          <CardContent className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
              <UserCheck className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {hasFilters ? "No se encontraron investigaciones con los filtros actuales." : "No hay investigaciones pendientes de revisión."}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {hasFilters ? "Prueba a cambiar o limpiar los filtros." : "Las investigaciones que requieran supervisión aparecerán aquí."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((inv) => {
            const f = forms[inv.id] || {};
            const reglas = (inv.reglas_aplicadas || []).map((r) => r.code).join(", ") || "—";
            const controles = inv.controles_requeridos || [];
            const bloqueante = inv.resultado === "NO_APROBADO";
            const decisionOptions = bloqueante ? opt("decision").filter((o) => o.value !== "aprobada") : opt("decision");
            const needsComment = NEEDS_COMMENT.includes(f.decision);
            return (
              <Card key={inv.id} className="shadow-sm">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-muted-foreground" title={inv.id}>ID {inv.id.slice(-8).toUpperCase()}</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{inv.objetivo || "Sin objetivo"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {inv.analista || "—"} · {label("nivel_riesgo", inv.nivel_riesgo)} · {new Date(inv.created_date).toLocaleDateString("es-ES")}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                        La decisión humana queda registrada junto al veredicto; no modifica el resultado automático del motor.
                      </p>
                    </div>
                    {inv.resultado && <ResultadoBadge resultado={inv.resultado} />}
                  </div>

                  {bloqueante && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
                        <p className="text-xs leading-relaxed text-rose-800">
                          Resultado bloqueante. Para habilitar esta investigación, corrige la causa (por ejemplo, realiza la EIPD del art. 35 del RGPD o documenta la base jurídica) y vuelve a evaluarla como versión nueva.
                        </p>
                      </div>
                      <Link to={`/?version_de=${inv.id}`}>
                        <Button size="sm" variant="outline" className="border-rose-300 text-rose-700 hover:bg-rose-100 hover:text-rose-800">
                          Crear versión corregida <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-secondary px-3 py-2">
                      <p className="text-muted-foreground uppercase tracking-wide text-[10px]">Reglas activadas</p>
                      <p className="text-foreground mt-0.5">{reglas}</p>
                    </div>
                    <div className="rounded-lg bg-secondary px-3 py-2">
                      <p className="text-muted-foreground uppercase tracking-wide text-[10px]">Controles</p>
                      <p className="text-foreground mt-0.5">{controles.length ? controles.map((c) => c.control).join(" · ") : "—"}</p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border p-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Supervisor *</Label>
                        <Input value={f.supervisor || ""} onChange={(e) => setField(inv.id, "supervisor", e.target.value)} placeholder="Nombre del supervisor" />
                      </div>
                      <div className="space-y-1">
                        <Label>Decisión *</Label>
                        <Select value={f.decision || ""} onValueChange={(v) => setField(inv.id, "decision", v)}>
                          <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                          <SelectContent>
                            {decisionOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {inv.resultado === "APROBADO_CON_CONTROLES" && f.decision === "aprobada" && (
                          <p className="text-[11px] text-muted-foreground">Aprobada: verificaste que el control requerido se cumplió.</p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Comentario {needsComment && <span className="text-rose-600">*</span>}</Label>
                      <Textarea value={f.comentario || ""} onChange={(e) => setField(inv.id, "comentario", e.target.value)} rows={2} placeholder="Observaciones de la revisión." />
                      {needsComment && !(f.comentario || "").trim() && (
                        <p className="text-[11px] text-rose-600">Indica el motivo de la decisión.</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <Link to={`/investigaciones/${inv.id}`} className="text-xs text-muted-foreground hover:text-primary">Ver detalle →</Link>
                      <Button size="sm" onClick={() => handleSave(inv)} disabled={saving === inv.id}>
                        {saving === inv.id ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : null}
                        Guardar supervisión
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}