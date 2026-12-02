import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ResultadoBadge, DecisionBadge } from "@/components/VerdictBadge";
import { useToast } from "@/components/ui/use-toast";
import { label, LABELS } from "@/lib/governanceLabels";
import { exportInvestigationPdf } from "@/lib/exportInvestigationPdf";
import { fundamentoHelp } from "@/lib/fundamentoHelp";
import { Search, Loader2, FolderSearch, Eye, BookOpen, ShieldCheck, UserCheck, FileDown } from "lucide-react";

const opt = (g) => Object.entries(LABELS[g] || {}).map(([value, lab]) => ({ value, label: lab }));
const FIELDS = ["analista", "tipo_investigacion", "fuente", "nivel_riesgo", "resultado", "created_date", "objetivo", "reglas_aplicadas", "controles_requeridos", "version", "is_latest"];

export default function Historial() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [resultadoF, setResultadoF] = useState("all");
  const [fuenteF, setFuenteF] = useState("all");
  const [nivelF, setNivelF] = useState("all");
  const [tipoF, setTipoF] = useState("all");
  const [dialog, setDialog] = useState(null);
  const [supervisions, setSupervisions] = useState([]);
  const [loadingSup, setLoadingSup] = useState(false);

  const buildQuery = useCallback(() => {
    const q = {};
    if (search.trim()) { const rx = { $regex: search.trim(), $options: "i" }; q.$or = [{ analista: rx }, { objetivo: rx }]; }
    if (resultadoF !== "all") q.resultado = resultadoF;
    if (fuenteF !== "all") q.fuente = fuenteF;
    if (nivelF !== "all") q.nivel_riesgo = nivelF;
    if (tipoF !== "all") q.tipo_investigacion = tipoF;
    return q;
  }, [search, resultadoF, fuenteF, nivelF, tipoF]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Investigation.filter(buildQuery(), { sort: "-created_date", limit: 25, fields: FIELDS });
      setItems(res.items || []);
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (e) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [buildQuery, toast]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const res = await base44.entities.Investigation.filter(buildQuery(), { sort: "-created_date", limit: 25, cursor, fields: FIELDS });
      setItems((p) => [...p, ...(res.items || [])]);
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (e) { /* noop */ }
    finally { setLoadingMore(false); }
  };

  const openDialog = async (type, inv) => {
    setDialog({ type, inv });
    if (type === "supervision") {
      setLoadingSup(true);
      try {
        const r = await base44.entities.Supervision.filter({ investigacion_id: inv.id }, { sort: "-created_date", limit: 50 });
        setSupervisions(r.items || []);
      } catch (e) { setSupervisions([]); }
      finally { setLoadingSup(false); }
    }
  };

  const handlePdf = async (inv) => {
    try {
      const [supRes, evRes] = await Promise.all([
        base44.entities.Supervision.filter({ investigacion_id: inv.id }, { sort: "-created_date", limit: 50 }),
        base44.entities.EventoAuditoria.filter({ investigacion_id: inv.id }, { sort: "-created_date", limit: 50 })
      ]);
      exportInvestigationPdf(inv, supRes.items || [], evRes.items || []);
      await base44.entities.EventoAuditoria.create({ investigacion_id: inv.id, tipo_evento: "exportacion", descripcion: "Exportación del informe de gobernanza en PDF.", usuario: inv.analista });
      toast({ title: "PDF generado" });
    } catch (e) {
      toast({ title: "No fue posible generar el informe PDF", description: e.message, variant: "destructive" });
    }
  };

  const Actions = ({ inv }) => (
    <div className="flex flex-wrap gap-1.5">
      <Button size="sm" variant="ghost" asChild><Link to={`/investigaciones/${inv.id}`}><Eye className="h-3.5 w-3.5 mr-1" />Detalle</Link></Button>
      <Button size="sm" variant="ghost" onClick={() => openDialog("reglas", inv)}><BookOpen className="h-3.5 w-3.5 mr-1" />Reglas</Button>
      <Button size="sm" variant="ghost" onClick={() => openDialog("controles", inv)}><ShieldCheck className="h-3.5 w-3.5 mr-1" />Controles</Button>
      <Button size="sm" variant="ghost" onClick={() => openDialog("supervision", inv)}><UserCheck className="h-3.5 w-3.5 mr-1" />Superv.</Button>
      <Button size="sm" variant="ghost" onClick={() => handlePdf(inv)}><FileDown className="h-3.5 w-3.5 mr-1" />PDF</Button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Historial</h2>
        <p className="text-sm text-slate-500 mt-1">Registro de todas las investigaciones sometidas a gobernanza.</p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por analista u objetivo..." className="pl-9" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Select value={resultadoF} onValueChange={setResultadoF}>
              <SelectTrigger><SelectValue placeholder="Resultado" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los resultados</SelectItem>
                {opt("resultado").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={fuenteF} onValueChange={setFuenteF}>
              <SelectTrigger><SelectValue placeholder="Fuente" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las fuentes</SelectItem>
                {opt("fuente").map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={nivelF} onValueChange={setNivelF}>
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
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-slate-300"><CardContent className="py-16 text-center"><FolderSearch className="h-10 w-10 text-slate-300 mx-auto mb-3" /><p className="text-sm text-slate-500">No se encontraron investigaciones con los filtros actuales.</p></CardContent></Card>
      ) : (
        <>
          {/* Escritorio: tabla */}
          <div className="hidden md:block">
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">Analista</th>
                      <th className="text-left px-4 py-3 font-medium">Tipo</th>
                      <th className="text-left px-4 py-3 font-medium">Fuente</th>
                      <th className="text-left px-4 py-3 font-medium">Riesgo</th>
                      <th className="text-left px-4 py-3 font-medium">Resultado</th>
                      <th className="text-left px-4 py-3 font-medium">Fecha</th>
                      <th className="text-left px-4 py-3 font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{inv.analista || "—"}{inv.version > 1 && <span className="ml-1 text-[10px] text-slate-400">v{inv.version}</span>}</td>
                        <td className="px-4 py-3 text-slate-600">{label("tipo_investigacion", inv.tipo_investigacion)}</td>
                        <td className="px-4 py-3 text-slate-600">{label("fuente", inv.fuente)}</td>
                        <td className="px-4 py-3 text-slate-600">{label("nivel_riesgo", inv.nivel_riesgo)}</td>
                        <td className="px-4 py-3">{inv.resultado ? <ResultadoBadge resultado={inv.resultado} /> : <span className="text-xs text-slate-400">Sin evaluar</span>}</td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{new Date(inv.created_date).toLocaleDateString("es-ES")}</td>
                        <td className="px-4 py-3"><Actions inv={inv} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>

          {/* Móvil: tarjetas */}
          <div className="md:hidden space-y-3">
            {items.map((inv) => (
              <Card key={inv.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{inv.analista || "—"} {inv.version > 1 && <span className="text-[10px] text-slate-400">v{inv.version}</span>}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{label("tipo_investigacion", inv.tipo_investigacion)} · {label("fuente", inv.fuente)} · {label("nivel_riesgo", inv.nivel_riesgo)}</p>
                      {inv.objetivo && <p className="text-xs text-slate-600 mt-1 line-clamp-2">{inv.objetivo}</p>}
                    </div>
                    <div className="shrink-0">{inv.resultado ? <ResultadoBadge resultado={inv.resultado} /> : <span className="text-xs text-slate-400">Sin evaluar</span>}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400">{new Date(inv.created_date).toLocaleDateString("es-ES")}</p>
                  </div>
                  <Actions inv={inv} />
                </CardContent>
              </Card>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" size="sm" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : null}
                Cargar más
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialog?.type === "reglas" && "Reglas activadas"}
              {dialog?.type === "controles" && "Controles requeridos"}
              {dialog?.type === "supervision" && "Supervisión"}
            </DialogTitle>
          </DialogHeader>
          {dialog?.inv && (
            <div className="space-y-3">
              <div className="rounded-md bg-slate-50 px-3 py-2">
                <p className="text-xs text-slate-400">Investigación</p>
                <p className="text-sm font-medium text-slate-900">{dialog.inv.objetivo || "—"}</p>
                <p className="text-xs text-slate-500">{dialog.inv.analista || "—"} · {new Date(dialog.inv.created_date).toLocaleDateString("es-ES")}</p>
              </div>

              {dialog.type === "reglas" && (
                (dialog.inv.reglas_aplicadas || []).length === 0 ? (
                  <p className="text-sm text-slate-500">Ninguna regla activada.</p>
                ) : (dialog.inv.reglas_aplicadas || []).map((r) => (
                  <div key={r.code} className="border border-slate-100 rounded-md px-3 py-2">
                    <p className="text-sm font-medium text-slate-900"><span className="font-mono text-xs text-slate-500 mr-1">{r.code}</span>{r.name}</p>
                    <dl className="mt-1 space-y-0.5 text-xs">
                      <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Descripción:</dt><dd className="text-slate-700">{r.description}</dd></div>
                      <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Condición:</dt><dd className="text-slate-700">{r.condition_text}</dd></div>
                      <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Fundamento:</dt><dd className="text-slate-700">{r.fundamento}{fundamentoHelp(r.fundamento) && <span className="block text-slate-500">{fundamentoHelp(r.fundamento)}</span>}</dd></div>
                    </dl>
                  </div>
                ))
              )}

              {dialog.type === "controles" && (
                (dialog.inv.controles_requeridos || []).length === 0 ? (
                  <p className="text-sm text-slate-500">Sin controles requeridos.</p>
                ) : (dialog.inv.controles_requeridos || []).map((c, i) => (
                  <div key={i} className="border border-slate-100 rounded-md px-3 py-2">
                    <p className="text-sm font-medium text-slate-900">{c.control}</p>
                    <dl className="mt-1 space-y-0.5 text-xs">
                      <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Regla origen:</dt><dd className="text-slate-700">{c.regla} — {c.regla_nombre}</dd></div>
                      <div className="flex gap-1"><dt className="text-slate-400 w-20 shrink-0">Fundamento:</dt><dd className="text-slate-700">{c.fundamento}{fundamentoHelp(c.fundamento) && <span className="block text-slate-500">{fundamentoHelp(c.fundamento)}</span>}</dd></div>
                    </dl>
                  </div>
                ))
              )}

              {dialog.type === "supervision" && (
                loadingSup ? (
                  <div className="flex justify-center py-8 text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /></div>
                ) : supervisions.length === 0 ? (
                  <p className="text-sm text-slate-500">Sin supervisiones registradas.</p>
                ) : supervisions.map((s) => (
                  <div key={s.id} className="border-l-2 border-slate-200 pl-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">{s.supervisor}</p>
                      <DecisionBadge decision={s.decision} />
                    </div>
                    {s.comentario && <p className="text-xs text-slate-500 mt-0.5">{s.comentario}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">{s.fecha ? new Date(s.fecha).toLocaleString("es-ES") : ""}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}