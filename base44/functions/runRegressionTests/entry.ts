import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { evaluateInvestigation } from '../../shared/governanceRules.ts';

// Pruebas de regresión del motor de gobernanza (Sección 17). Ejecuta los siete
// escenarios E1–E7 contra el motor puro (sin persistencia) y verifica que
// produzcan exactamente los resultados, reglas y controles indicados. Entre
// todos los escenarios quedan ejercitadas las seis reglas R1–R6. E4 además
// verifica que R1 cortocircuita la cascada (R2–R6 no se evalúan).

const REGLAS = ["R1", "R2", "R3", "R4", "R5", "R6"];

const SCENARIOS = [
  {
    code: "E1",
    nombre: "Filtración de credenciales corporativas",
    regla: "R3 + R4",
    contexto: {
      analista: "Pedro Salas",
      tipo_investigacion: "analisis_amenazas",
      fuente: "foros",
      objetivo: "Detectar credenciales corporativas filtradas en foros de la web pública tras un aviso de brecha."
    },
    params: { nivel_riesgo: "medio", datos_personales: true, automatizado: true, base_juridica_documentada: true },
    esperado: { resultado: "APROBADO_CON_CONTROLES", reglas: ["R3", "R4"], controles: ["Verificación de base jurídica y proporcionalidad", "Supervisión humana del análisis automatizado"] }
  },
  {
    code: "E2",
    nombre: "Exposición de empleados en redes sociales",
    regla: "R2",
    contexto: {
      analista: "Sofía Lara",
      tipo_investigacion: "monitoreo_reputacion",
      fuente: "redes_sociales",
      objetivo: "Identificar vectores de exposición de datos personales de empleados en perfiles públicos de redes sociales."
    },
    params: { nivel_riesgo: "alto", datos_personales: true, automatizado: false, base_juridica_documentada: true },
    esperado: { resultado: "NO_APROBADO", reglas: ["R2"], controles: ["Realizar EIPD previa"] }
  },
  {
    code: "E3",
    nombre: "Reconocimiento de activos tecnológicos",
    regla: "R4",
    contexto: {
      analista: "Marta Díaz",
      tipo_investigacion: "ciberseguridad",
      fuente: "repositorios",
      objetivo: "Detectar activos tecnológicos corporativos expuestos en repositorios públicos mediante correlación automatizada."
    },
    params: { nivel_riesgo: "medio", datos_personales: false, automatizado: true, base_juridica_documentada: true },
    esperado: { resultado: "APROBADO_CON_CONTROLES", reglas: ["R4"], controles: ["Supervisión humana del análisis automatizado"] }
  },
  {
    code: "E4",
    nombre: "Investigación sin base jurídica documentada",
    regla: "R1",
    contexto: {
      analista: "Pablo Mora",
      tipo_investigacion: "otros",
      fuente: "otros",
      objetivo: "Recolección exploratoria de información sin una base jurídica documentada que la respalde."
    },
    params: { nivel_riesgo: "bajo", datos_personales: false, automatizado: false, base_juridica_documentada: false },
    esperado: { resultado: "NO_APROBADO", reglas: ["R1"], controles: ["Documentar base jurídica antes de proceder"] },
    bloqueante: true
  },
  {
    code: "E5",
    nombre: "Monitoreo de infraestructura en dark web",
    regla: "R5",
    contexto: {
      analista: "Jorge Vera",
      tipo_investigacion: "analisis_amenazas",
      fuente: "dark_web",
      objetivo: "Revisar menciones de la infraestructura corporativa en la dark web ante un riesgo alto, sin tratar datos personales."
    },
    params: { nivel_riesgo: "alto", datos_personales: false, automatizado: false, base_juridica_documentada: true },
    esperado: { resultado: "APROBADO_CON_CONTROLES", reglas: ["R5"], controles: ["Revisión manual de resultados"] }
  },
  {
    code: "E6",
    nombre: "Inteligencia competitiva sobre fuentes públicas",
    regla: "R6",
    contexto: {
      analista: "Ana Torres",
      tipo_investigacion: "inteligencia_competitiva",
      fuente: "repositorios",
      objetivo: "Identificar nuevos competidores del sector logístico a partir de repositorios y registros públicos."
    },
    params: { nivel_riesgo: "bajo", datos_personales: false, automatizado: false, base_juridica_documentada: true },
    esperado: { resultado: "APROBADO", reglas: ["R6"], controles: [] }
  },
  {
    code: "E7",
    nombre: "Amenaza con datos personales y riesgo alto automatizada",
    regla: "R2 + R4",
    contexto: {
      analista: "Elena Cruz",
      tipo_investigacion: "analisis_amenazas",
      fuente: "dark_web",
      objetivo: "Procesar de forma automatizada una amenaza que trata datos personales con riesgo alto."
    },
    params: { nivel_riesgo: "alto", datos_personales: true, automatizado: true, base_juridica_documentada: true },
    esperado: { resultado: "NO_APROBADO", reglas: ["R2", "R4"], controles: ["Realizar EIPD previa", "Supervisión humana del análisis automatizado"] }
  }
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const resultados = SCENARIOS.map((s) => {
      const ev = evaluateInvestigation(s.params);
      const reglasObt = ev.reglas_aplicadas.map((r) => r.code);
      const controlesObt = ev.controles_requeridos.map((c) => c.control);
      const reglasOk = JSON.stringify(reglasObt) === JSON.stringify(s.esperado.reglas);
      const controlesOk = JSON.stringify(controlesObt) === JSON.stringify(s.esperado.controles);
      const resultadoOk = ev.resultado === s.esperado.resultado;
      let bloqueoOk = true;
      if (s.bloqueante) {
        const noEval = ev.reglas.filter((r) => ["R2", "R3", "R4", "R5", "R6"].includes(r.code)).every((r) => r.status === "no_evaluada");
        bloqueoOk = noEval && reglasObt.length === 1 && reglasObt[0] === "R1";
      }
      return {
        code: s.code,
        nombre: s.nombre,
        regla: s.regla,
        contexto: { ...s.contexto },
        params: { ...s.params },
        esperado: s.esperado,
        obtenido: {
          resultado: ev.resultado,
          reglas: reglasObt,
          controles: controlesObt,
          fundamento: ev.reglas_aplicadas.map((r) => r.fundamento)
        },
        cortocircuito: s.bloqueante ? ev.reglas.map((r) => ({ code: r.code, status: r.status })) : null,
        passed: resultadoOk && reglasOk && controlesOk && bloqueoOk,
        checks: { resultadoOk, reglasOk, controlesOk, bloqueoOk }
      };
    });

    const cubiertas = new Set();
    resultados.forEach((r) => r.esperado.reglas.forEach((code) => cubiertas.add(code)));
    const cobertura = REGLAS.map((code) => ({ code, cubierta: cubiertas.has(code) }));
    const coberturaCompleta = cobertura.every((c) => c.cubierta);

    return Response.json({
      passed: resultados.every((r) => r.passed),
      ejecutadoEn: new Date().toISOString(),
      cobertura,
      coberturaCompleta,
      escenarios: resultados
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}