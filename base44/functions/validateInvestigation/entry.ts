import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { evaluateInvestigation } from '../../shared/governanceRules.ts';

// Motor de gobernanza OSINT — evaluación en cascada R1–R6 (Sección 5).
// Ejecuta la validación en el servidor para que las reglas no sean manipulables
// desde el cliente. Modos:
//   - { params }           -> evaluación en modo previsualización (sin persistencia)
//   - { investigation_id }  -> persiste la evaluación SOLO si la investigación aún
//                             no fue evaluada (Sección 8 — inmutabilidad). Las
//                             evaluaciones históricas nunca se sobrescriben: para
//                             modificar una investigación validada se crea una
//                             nueva versión (nuevo ID, nueva fecha) desde el cliente.

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json();
    const { params, investigation_id } = body;

    let evalParams = params;
    let investigation = null;

    if (investigation_id) {
      investigation = await base44.entities.Investigation.get(investigation_id);
      if (!investigation) {
        return Response.json({ error: 'Investigación no encontrada' }, { status: 404 });
      }
      // Sección 8 — inmutabilidad: no sobrescribir una evaluación histórica.
      if (investigation.resultado) {
        return Response.json({
          evaluation: {
            resultado: investigation.resultado,
            reglas_aplicadas: investigation.reglas_aplicadas || [],
            controles_requeridos: investigation.controles_requeridos || [],
            reglas: [],
            input: {
              base_juridica_documentada: investigation.base_juridica_documentada,
              datos_personales: investigation.datos_personales,
              nivel_riesgo: investigation.nivel_riesgo,
              automatizado: investigation.automatizado
            },
            immutable: true
          }
        });
      }
      evalParams = {
        base_juridica_documentada: investigation.base_juridica_documentada,
        datos_personales: investigation.datos_personales,
        nivel_riesgo: investigation.nivel_riesgo,
        automatizado: investigation.automatizado
      };
    }

    if (!evalParams) {
      return Response.json({ error: 'Parámetros de investigación requeridos' }, { status: 400 });
    }

    const evaluation = evaluateInvestigation(evalParams);

    if (investigation) {
      await base44.entities.Investigation.update(investigation_id, {
        resultado: evaluation.resultado,
        reglas_aplicadas: evaluation.reglas_aplicadas,
        controles_requeridos: evaluation.controles_requeridos
      });

      await base44.entities.EventoAuditoria.create({
        investigacion_id: investigation_id,
        tipo_evento: 'validacion',
        descripcion:
          `Evaluación en cascada ejecutada. Resultado: ${evaluation.resultado}. ` +
          `Reglas activadas: ${evaluation.reglas_aplicadas.map((r) => r.code).join(', ') || 'ninguna'}.`,
        usuario: user.email
      });
    }

    return Response.json({ evaluation });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}