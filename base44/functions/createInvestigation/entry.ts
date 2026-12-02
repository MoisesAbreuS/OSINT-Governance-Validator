import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { evaluateInvestigation } from '../../shared/governanceRules.ts';

// Creación + validación de una investigación OSINT en el servidor (Sección 20).
// Valida campos obligatorios, valores permitidos de selectores y booleanos;
// ignora cualquier resultado/reglas/controles enviados por el cliente (esos
// tres campos los determina exclusivamente el motor). Crea el registro, ejecuta
// la evaluación en cascada, persiste resultado/reglas/controles y registra los
// eventos de auditoría. Soporta versionado (version_de).

const TIPO = ["analisis_amenazas", "investigacion_fraude", "monitoreo_reputacion", "inteligencia_competitiva", "ciberseguridad", "otros"];
const FUENTE = ["redes_sociales", "dark_web", "foros", "repositorios", "otros"];
const RIESGO = ["bajo", "medio", "alto"];

function bad(msg) { return Response.json({ error: msg }, { status: 400 }); }
function isBool(v) { return v === true || v === false; }

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const data = await req.json().catch(() => ({})) || {};

    // Validación de campos obligatorios y valores permitidos.
    if (!data.analista || typeof data.analista !== 'string' || !data.analista.trim()) return bad('Analista responsable obligatorio.');
    if (!data.tipo_investigacion || !TIPO.includes(data.tipo_investigacion)) return bad('Tipo de investigación no permitido.');
    if (!data.objetivo || typeof data.objetivo !== 'string' || !data.objetivo.trim()) return bad('Objetivo obligatorio.');
    if (!data.fuente || !FUENTE.includes(data.fuente)) return bad('Fuente de información no permitida.');
    const nivel_riesgo = data.nivel_riesgo || 'bajo';
    if (!RIESGO.includes(nivel_riesgo)) return bad('Nivel de riesgo no permitido.');
    if (!isBool(data.datos_personales)) return bad('Datos personales debe ser booleano.');
    if (!isBool(data.automatizado)) return bad('Proceso automatizado debe ser booleano.');
    if (!isBool(data.base_juridica_documentada)) return bad('Base jurídica documentada debe ser booleano.');

    // Versionado (inmutabilidad — Sección 8).
    let version = 1, parentId = null;
    if (data.version_de) {
      const parent = await base44.entities.Investigation.get(data.version_de);
      if (!parent) return bad('Investigación de origen no encontrada.');
      version = (parent.version || 1) + 1;
      parentId = parent.id;
    }

    // Sección 20 — resultado/reglas/controles NUNCA se aceptan del cliente.
    const created = await base44.entities.Investigation.create({
      analista: data.analista.trim(),
      tipo_investigacion: data.tipo_investigacion,
      objetivo: data.objetivo.trim(),
      fuente: data.fuente,
      nivel_riesgo,
      datos_personales: !!data.datos_personales,
      automatizado: !!data.automatizado,
      base_juridica_documentada: !!data.base_juridica_documentada,
      base_juridica_descripcion: data.base_juridica_descripcion || "",
      estado: "activo",
      version,
      parent_id: parentId,
      is_latest: true
    });

    if (parentId) {
      await base44.entities.Investigation.update(parentId, { is_latest: false });
    }

    // Evaluación determinada exclusivamente por el servidor (motor en cascada).
    const evaluation = evaluateInvestigation({
      base_juridica_documentada: !!data.base_juridica_documentada,
      datos_personales: !!data.datos_personales,
      nivel_riesgo,
      automatizado: !!data.automatizado
    });
    await base44.entities.Investigation.update(created.id, {
      resultado: evaluation.resultado,
      reglas_aplicadas: evaluation.reglas_aplicadas,
      controles_requeridos: evaluation.controles_requeridos
    });

    const descripcion = parentId
      ? `Nueva versión ${version} creada a partir de ${parentId.slice(0, 8)}.`
      : `Investigación registrada por ${data.analista}. Tipo: ${data.tipo_investigacion}.`;
    await base44.entities.EventoAuditoria.create({
      investigacion_id: created.id, tipo_evento: parentId ? 'nueva_version' : 'creacion', descripcion, usuario: data.analista
    });
    await base44.entities.EventoAuditoria.create({
      investigacion_id: created.id, tipo_evento: 'validacion',
      descripcion: `Evaluación en cascada ejecutada. Resultado: ${evaluation.resultado}. Reglas: ${evaluation.reglas_aplicadas.map((r) => r.code).join(', ') || 'ninguna'}.`,
      usuario: data.analista
    });

    return Response.json({ id: created.id, version, evaluation });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}