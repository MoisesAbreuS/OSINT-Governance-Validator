import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { evaluateInvestigation } from '../../shared/governanceRules.ts';

// Datos ficticios de demostración (Sección 16). Se ejecuta una sola vez: si ya
// existen investigaciones, no hace nada. Crea exactamente 10 investigaciones
// (3 APROBADO, 4 APROBADO CON CONTROLES, 3 NO APROBADO — 2 por R2 y 1 por R1),
// 2 decisiones de supervisión y los eventos de auditoría coherentes.

const DEMO = [
  // 3 APROBADO (base jurídica, sin datos personales, sin automatización -> R6)
  { analista: "Ana Torres", tipo_investigacion: "inteligencia_competitiva", objetivo: "Identificar nuevos competidores en el sector logístico a partir de fuentes públicas.", fuente: "repositorios", nivel_riesgo: "bajo", datos_personales: false, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Interés legítimo" },
  { analista: "Luis Méndez", tipo_investigacion: "monitoreo_reputacion", objetivo: "Monitorar menciones públicas de la marca en redes abiertas.", fuente: "redes_sociales", nivel_riesgo: "bajo", datos_personales: false, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Obligación legal" },
  { analista: "Carla Ruiz", tipo_investigacion: "analisis_amenazas", objetivo: "Analizar foros públicos para detectar posibles amenazas genéricas.", fuente: "foros", nivel_riesgo: "medio", datos_personales: false, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Interés legítimo" },
  // 4 APROBADO CON CONTROLES
  { analista: "Pedro Salas", tipo_investigacion: "investigacion_fraude", objetivo: "Verificar indicios de fraude en perfiles públicos con datos personales de riesgo medio.", fuente: "redes_sociales", nivel_riesgo: "medio", datos_personales: true, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Interés legítimo" },
  { analista: "Marta Díaz", tipo_investigacion: "ciberseguridad", objetivo: "Correlacionar indicadores de compromiso públicos mediante procesamiento automatizado.", fuente: "repositorios", nivel_riesgo: "bajo", datos_personales: false, automatizado: true, base_juridica_documentada: true, base_juridica_descripcion: "Obligación legal" },
  { analista: "Jorge Vera", tipo_investigacion: "analisis_amenazas", objetivo: "Revisar contenido de dark web sobre infraestructura corporativa (riesgo alto).", fuente: "dark_web", nivel_riesgo: "alto", datos_personales: false, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Interés legítimo" },
  { analista: "Sofía Lara", tipo_investigacion: "monitoreo_reputacion", objetivo: "Analizar sentimiento automatizado sobre directivos con datos personales de riesgo medio.", fuente: "foros", nivel_riesgo: "medio", datos_personales: true, automatizado: true, base_juridica_documentada: true, base_juridica_descripcion: "Consentimiento" },
  // 3 NO APROBADO (2 por R2, 1 por R1)
  { analista: "Diego Peña", tipo_investigacion: "investigacion_fraude", objetivo: "Investigar sospecha de fraude con datos personales de riesgo alto.", fuente: "redes_sociales", nivel_riesgo: "alto", datos_personales: true, automatizado: false, base_juridica_documentada: true, base_juridica_descripcion: "Interés legítimo" },
  { analista: "Elena Cruz", tipo_investigacion: "analisis_amenazas", objetivo: "Procesar amenazas con datos personales de riesgo alto mediante análisis automatizado.", fuente: "dark_web", nivel_riesgo: "alto", datos_personales: true, automatizado: true, base_juridica_documentada: true, base_juridica_descripcion: "Obligación legal" },
  { analista: "Pablo Mora", tipo_investigacion: "otros", objetivo: "Recolección exploratoria sin base jurídica documentada.", fuente: "otros", nivel_riesgo: "bajo", datos_personales: false, automatizado: false, base_juridica_documentada: false, base_juridica_descripcion: "" }
];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const existing = await base44.entities.Investigation.count({});
    if (existing > 0) return Response.json({ seeded: false, count: existing });

    const created = [];
    for (const d of DEMO) {
      const inv = await base44.entities.Investigation.create({
        ...d, estado: 'activo', version: 1, parent_id: null, is_latest: true
      });
      const ev = evaluateInvestigation(d);
      await base44.entities.Investigation.update(inv.id, {
        resultado: ev.resultado,
        reglas_aplicadas: ev.reglas_aplicadas,
        controles_requeridos: ev.controles_requeridos
      });
      await base44.entities.EventoAuditoria.create({
        investigacion_id: inv.id, tipo_evento: 'creacion',
        descripcion: `Investigación registrada por ${d.analista}. Tipo: ${d.tipo_investigacion}.`,
        usuario: d.analista
      });
      await base44.entities.EventoAuditoria.create({
        investigacion_id: inv.id, tipo_evento: 'validacion',
        descripcion: `Evaluación en cascada ejecutada. Resultado: ${ev.resultado}. Reglas: ${ev.reglas_aplicadas.map((r) => r.code).join(', ') || 'ninguna'}.`,
        usuario: d.analista
      });
      created.push({ id: inv.id, analista: d.analista });
    }

    // 2 decisiones de supervisión (Jorge Vera -> R5, Diego Peña -> R2).
    if (created[5]) {
      await base44.entities.Supervision.create({
        investigacion_id: created[5].id, supervisor: 'Sup. Castillo',
        fecha: new Date().toISOString(), decision: 'aprobada',
        comentario: 'Revisión manual de resultados completada.'
      });
      await base44.entities.EventoAuditoria.create({
        investigacion_id: created[5].id, tipo_evento: 'supervision',
        descripcion: 'Supervisión de Sup. Castillo: aprobada.', usuario: 'Sup. Castillo'
      });
    }
    if (created[7]) {
      await base44.entities.Supervision.create({
        investigacion_id: created[7].id, supervisor: 'Sup. Ramírez',
        fecha: new Date().toISOString(), decision: 'correcciones_solicitadas',
        comentario: 'Requerir EIPD previa antes de proceder.'
      });
      await base44.entities.EventoAuditoria.create({
        investigacion_id: created[7].id, tipo_evento: 'supervision',
        descripcion: 'Supervisión de Sup. Ramírez: correcciones solicitadas.', usuario: 'Sup. Ramírez'
      });
    }

    return Response.json({ seeded: true, count: DEMO.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}