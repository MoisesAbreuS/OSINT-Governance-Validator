// Etiquetas legibles en español para los enumerados del framework de gobernanza.

export const LABELS = {
  tipo_investigacion: {
    analisis_amenazas: "Análisis de amenazas",
    investigacion_fraude: "Investigación de fraude",
    monitoreo_reputacion: "Monitoreo de reputación",
    inteligencia_competitiva: "Inteligencia competitiva",
    ciberseguridad: "Ciberseguridad",
    otros: "Otros"
  },
  fuente: {
    redes_sociales: "Redes sociales",
    dark_web: "Dark web",
    foros: "Foros",
    repositorios: "Repositorios",
    otros: "Otros"
  },
  nivel_riesgo: {
    bajo: "Bajo",
    medio: "Medio",
    alto: "Alto"
  },
  resultado: {
    APROBADO: "Aprobado",
    APROBADO_CON_CONTROLES: "Aprobado con controles",
    NO_APROBADO: "No aprobado"
  },
  estado: {
    activo: "Activo",
    archivado: "Archivado"
  },
  decision: {
    aprobada: "Aprobada",
    rechazada: "Rechazada",
    correcciones_solicitadas: "Correcciones solicitadas"
  },
  category: {
    legalidad: "Legalidad",
    minimizacion: "Minimización",
    proporcion: "Proporcionalidad",
    transparencia: "Transparencia",
    seguridad: "Seguridad",
    responsabilidad: "Responsabilidad"
  },
  severity: {
    bloqueante: "Bloqueante",
    control: "Control",
    recomendacion: "Recomendación"
  },
  result_type: {
    NO_APROBADO: "No aprobado",
    APROBADO_CON_CONTROLES: "Aprobado con controles",
    APROBADO: "Aprobado"
  },
  rule_status: {
    activada: "Activada",
    evaluada: "Evaluada",
    no_evaluada: "No evaluada"
  }
};

export function label(group, value) {
  if (!value) return "—";
  return (LABELS[group] && LABELS[group][value]) || value;
}