import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ScrollText } from "lucide-react";

const TIPOS = ["creacion", "validacion", "supervision", "cambio_estado", "exportacion", "nueva_version"];

const tipoLabel = (t) => {
  const map = {
    creacion: "Creación",
    validacion: "Evaluación",
    supervision: "Supervisión",
    cambio_estado: "Cambio de estado",
    exportacion: "Exportación PDF",
    nueva_version: "Nueva versión"
  };
  return map[t] || t;
};

export default function AuditLog() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [tipoFilter, setTipoFilter] = useState("all");
  const [invFilter, setInvFilter] = useState("all");
  const [fechaFilter, setFechaFilter] = useState("");
  const [investigations, setInvestigations] = useState([]);
  const invMap = new Map(investigations.map((i) => [i.id, i]));

  const loadInvestigations = useCallback(async () => {
    try {
      const res = await base44.entities.Investigation.filter({}, { sort: "-created_date", limit: 100, fields: ["analista", "objetivo"] });
      setInvestigations(res.items || []);
    } catch (e) { setInvestigations([]); }
  }, []);

  useEffect(() => { loadInvestigations(); }, [loadInvestigations]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = {};
      if (tipoFilter !== "all") q.tipo_evento = tipoFilter;
      if (invFilter !== "all") q.investigacion_id = invFilter;
      if (fechaFilter) {
        const start = new Date(fechaFilter + "T00:00:00").toISOString();
        const end = new Date(fechaFilter + "T23:59:59.999").toISOString();
        q.created_date = { $gte: start, $lt: end };
      }
      const res = await base44.entities.EventoAuditoria.filter(q, { sort: "-created_date", limit: 30 });
      setItems(res.items || []);
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (e) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [tipoFilter, invFilter, fechaFilter]);

  useEffect(() => { load(); }, [load]);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const q = {};
      if (tipoFilter !== "all") q.tipo_evento = tipoFilter;
      if (invFilter !== "all") q.investigacion_id = invFilter;
      if (fechaFilter) {
        const start = new Date(fechaFilter + "T00:00:00").toISOString();
        const end = new Date(fechaFilter + "T23:59:59.999").toISOString();
        q.created_date = { $gte: start, $lt: end };
      }
      const res = await base44.entities.EventoAuditoria.filter(q, { sort: "-created_date", limit: 30, cursor });
      setItems((prev) => [...prev, ...(res.items || [])]);
      setCursor(res.next_cursor);
      setHasMore(res.has_more);
    } catch (e) { /* noop */ }
    finally { setLoadingMore(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Auditoría</h2>
        <p className="text-sm text-slate-500 mt-1">
          Registro de auditoría automático e inmutable. Los eventos no pueden editarse, eliminarse ni sobrescribirse.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Investigación</Label>
              <Select value={invFilter} onValueChange={setInvFilter}>
                <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las investigaciones</SelectItem>
                  {investigations.map((i) => <SelectItem key={i.id} value={i.id}>{(i.analista || "—") + " · " + (i.objetivo || "Sin objetivo").slice(0, 30)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Fecha</Label>
              <Input type="date" value={fechaFilter} onChange={(e) => setFechaFilter(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tipo de evento</Label>
              <Select value={tipoFilter} onValueChange={setTipoFilter}>
                <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  {TIPOS.map((t) => <SelectItem key={t} value={t}>{tipoLabel(t)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {(invFilter !== "all" || fechaFilter || tipoFilter !== "all") && (
            <button onClick={() => { setInvFilter("all"); setFechaFilter(""); setTipoFilter("all"); }} className="text-xs text-slate-500 hover:text-slate-900">Limpiar filtros</button>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-slate-300">
          <CardContent className="py-16 text-center">
            <ScrollText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">No hay eventos de auditoría con los filtros actuales.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((ev) => {
            const inv = ev.investigacion_id ? invMap.get(ev.investigacion_id) : null;
            return (
              <Card key={ev.id} className="border-slate-200 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 shrink-0">
                        <ScrollText className="h-4 w-4 text-slate-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{tipoLabel(ev.tipo_evento)}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{ev.descripcion}</p>
                        {ev.investigacion_id && (
                          <Link to={`/investigaciones/${ev.investigacion_id}`} className="text-xs text-slate-500 hover:text-slate-900 mt-1 inline-block">
                            {inv ? `${inv.analista || "—"} · ${(inv.objetivo || "Sin objetivo").slice(0, 40)}` : `Investigación ${ev.investigacion_id.slice(0, 8)}`} →
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-[11px] text-slate-400">{new Date(ev.created_date).toLocaleString("es-ES")}</p>
                      {ev.usuario && <p className="text-[11px] text-slate-400 mt-0.5">{ev.usuario}</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button onClick={loadMore} disabled={loadingMore} className="text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50">
                {loadingMore ? "Cargando..." : "Cargar más eventos"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}