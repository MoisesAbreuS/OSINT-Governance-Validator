import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Registro de una decisión de supervisión humana en el servidor (Sección 20).
// Valida supervisor, decisión (valores permitidos) y comentario. No modifica la
// evaluación automática original; crea el evento de auditoría correspondiente.

const DECISIONES = ["aprobada", "rechazada", "correcciones_solicitadas"];

function bad(msg) { return Response.json({ error: msg }, { status: 400 }); }

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const data = await req.json().catch(() => ({})) || {};
    if (!data.investigacion_id) return bad('Investigación requerida.');
    if (!data.supervisor || typeof data.supervisor !== 'string' || !data.supervisor.trim()) return bad('Supervisor obligatorio.');
    if (!data.decision || !DECISIONES.includes(data.decision)) return bad('Decisión de supervisión no permitida.');

    const inv = await base44.entities.Investigation.get(data.investigacion_id);
    if (!inv) return bad('Investigación no encontrada.');

    const comentario = typeof data.comentario === 'string' ? data.comentario : "";

    // Un resultado bloqueante (NO_APROBADO, reglas R1/R2) no puede aprobarse por
    // supervisión: solo rechazarse o solicitar correcciones y reevaluar.
    if (inv.resultado === 'NO_APROBADO' && data.decision === 'aprobada') {
      return bad('Una investigación no aprobada no puede aprobarse por supervisión. Corrige la causa del bloqueo y vuelve a evaluarla como versión nueva.');
    }
    // El motivo es obligatorio al rechazar o solicitar correcciones.
    if ((data.decision === 'rechazada' || data.decision === 'correcciones_solicitadas') && !comentario.trim()) {
      return bad('Indica el motivo de la decisión.');
    }

    await base44.entities.Supervision.create({
      investigacion_id: data.investigacion_id,
      supervisor: data.supervisor.trim(),
      fecha: new Date().toISOString(),
      decision: data.decision,
      comentario
    });
    await base44.entities.EventoAuditoria.create({
      investigacion_id: data.investigacion_id,
      tipo_evento: 'supervision',
      descripcion: `Supervisión de ${data.supervisor}: ${data.decision.replace(/_/g, ' ')}.`,
      usuario: data.supervisor
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}