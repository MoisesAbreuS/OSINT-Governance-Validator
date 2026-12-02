// Motor de reglas de gobernanza OSINT — evaluación en cascada R1–R6.
// Framework académico v2.0 — evaluación automatizada, no garantía jurídica.
// Única fuente de verdad para la lógica de validación; importada por la función
// backend para que las reglas no sean manipulables desde el cliente.
//
// Comportamiento (Sección 5):
//   - R1 se evalúa primero. Si se activa, el resultado es NO APROBADO, se
//     registran R1 y su control, y la evaluación termina (R2–R6 no se evalúan).
//   - Si R1 no se activa, se evalúan R2, R3, R4 y R5 (todas). Varias reglas
//     pueden activarse simultáneamente y generar múltiples controles.
//   - Si R2 se activa, el resultado global es NO APROBADO (aunque otras reglas
//     también apliquen).
//   - Si ninguna regla de NO APROBADO se activa pero existe R3, R4 o R5, el
//     resultado es APROBADO CON CONTROLES.
//   - Si ninguna regla R1–R5 se activa, se aplica R6 y el resultado es APROBADO.

export const GOVERNANCE_RULES = [
  {
    code: "R1",
    name: "Base jurídica documentada",
    description: "Toda investigación OSINT debe documentar una base jurídica que respalde su realización.",
    condition_text: "No existe base jurídica documentada",
    category: "legalidad",
    severity: "bloqueante",
    result_type: "NO_APROBADO",
    control_requerido: "Documentar base jurídica antes de proceder",
    fundamento: "RGPD art. 6(1)",
    condition: (v) => !v.base_juridica_documentada
  },
  {
    code: "R2",
    name: "Datos personales con riesgo alto",
    description: "El tratamiento de datos personales con nivel de riesgo alto requiere una evaluación de impacto en la privacidad previa.",
    condition_text: "Se recopilan datos personales y el nivel de riesgo es alto",
    category: "seguridad",
    severity: "bloqueante",
    result_type: "NO_APROBADO",
    control_requerido: "Realizar EIPD previa",
    fundamento: "RGPD art. 35",
    condition: (v) => v.datos_personales && v.nivel_riesgo === "alto"
  },
  {
    code: "R3",
    name: "Datos personales sin riesgo alto",
    description: "El tratamiento de datos personales con nivel de riesgo no alto se aprueba con controles de proporcionalidad.",
    condition_text: "Se recopilan datos personales y el nivel de riesgo no es alto",
    category: "legalidad",
    severity: "control",
    result_type: "APROBADO_CON_CONTROLES",
    control_requerido: "Verificación de base jurídica y proporcionalidad",
    fundamento: "RGPD art. 6",
    condition: (v) => v.datos_personales && v.nivel_riesgo !== "alto"
  },
  {
    code: "R4",
    name: "Análisis automatizado",
    description: "Las decisiones basadas en tratamiento automatizado requieren supervisión humana del análisis.",
    condition_text: "Existe procesamiento automatizado",
    category: "responsabilidad",
    severity: "control",
    result_type: "APROBADO_CON_CONTROLES",
    control_requerido: "Supervisión humana del análisis automatizado",
    fundamento: "Reglamento (UE) 2024/1689, art. 14",
    condition: (v) => v.automatizado
  },
  {
    code: "R5",
    name: "Riesgo alto sin datos personales",
    description: "Las investigaciones de riesgo alto que no involucran datos personales requieren revisión manual de resultados.",
    condition_text: "El nivel de riesgo es alto y no se recopilan datos personales",
    category: "seguridad",
    severity: "control",
    result_type: "APROBADO_CON_CONTROLES",
    control_requerido: "Revisión manual de resultados",
    fundamento: "ISO/IEC 27001:2022 A.5.7; NIST CSF 2.0",
    condition: (v) => v.nivel_riesgo === "alto" && !v.datos_personales
  },
  {
    code: "R6",
    name: "Requisitos mínimos verificados",
    description: "Ninguna condición anterior fue activada; los requisitos mínimos del framework se cumplen.",
    condition_text: "Ninguna regla anterior se activa (requisitos mínimos verificados)",
    category: "legalidad",
    severity: "recomendacion",
    result_type: "APROBADO",
    control_requerido: "Sin controles adicionales",
    fundamento: "Requisitos mínimos verificados",
    condition: () => true
  }
];

function ruleSummary(rule) {
  return {
    code: rule.code,
    name: rule.name,
    description: rule.description,
    condition_text: rule.condition_text,
    result_type: rule.result_type,
    control_requerido: rule.control_requerido,
    fundamento: rule.fundamento
  };
}

export function evaluateInvestigation(params) {
  const p = params || {};
  const input = {
    base_juridica_documentada: !!p.base_juridica_documentada,
    datos_personales: !!p.datos_personales,
    nivel_riesgo: p.nivel_riesgo || "bajo",
    automatizado: !!p.automatizado
  };

  const r1 = GOVERNANCE_RULES[0];
  const r6 = GOVERNANCE_RULES[5];
  const middle = GOVERNANCE_RULES.slice(1, 5); // R2, R3, R4, R5

  let resultado;
  let appliedRules;
  let r1Stopped;

  if (!input.base_juridica_documentada) {
    // R1 se activa: cortocircuita la cascada.
    resultado = "NO_APROBADO";
    appliedRules = [r1];
    r1Stopped = true;
  } else {
    r1Stopped = false;
    const activatedMiddle = middle.filter((rule) => rule.condition(input));
    if (activatedMiddle.some((r) => r.code === "R2")) {
      resultado = "NO_APROBADO";
      appliedRules = activatedMiddle;
    } else if (activatedMiddle.length > 0) {
      resultado = "APROBADO_CON_CONTROLES";
      appliedRules = activatedMiddle;
    } else {
      resultado = "APROBADO";
      appliedRules = [r6];
    }
  }

  const reglas_aplicadas = appliedRules.map(ruleSummary);
  const controles_requeridos = appliedRules
    .filter((r) => r.result_type !== "APROBADO")
    .map((r) => ({
      control: r.control_requerido,
      regla: r.code,
      regla_nombre: r.name,
      fundamento: r.fundamento
    }));

  // Vista completa de las seis reglas con su estado (para previsualización).
  const reglas = GOVERNANCE_RULES.map((rule) => {
    let status;
    if (r1Stopped) {
      status = rule.code === "R1" ? "activada" : "no_evaluada";
    } else if (rule.code === "R1") {
      status = "evaluada";
    } else {
      status = appliedRules.some((r) => r.code === rule.code) ? "activada" : "evaluada";
    }
    return {
      ...ruleSummary(rule),
      category: rule.category,
      severity: rule.severity,
      status
    };
  });

  return { resultado, reglas_aplicadas, controles_requeridos, reglas, input };
}