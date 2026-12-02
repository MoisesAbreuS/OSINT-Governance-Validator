// Explicación breve de cada fundamento normativo, para acompañar la referencia
// jurídica con una frase llana que diga qué exige. Se usa en todas las pantallas
// y en el informe PDF donde se muestra un "fundamento".

const FUNDAMENTO_HELP = {
  "RGPD art. 6(1)":
    "Toda investigación con datos personales necesita una base jurídica válida (consentimiento, interés legítimo, obligación legal…).",
  "RGPD art. 35":
    "Obliga a realizar una Evaluación de Impacto relativa a la Protección de Datos (EIPD) antes de un tratamiento de alto riesgo.",
  "RGPD art. 6":
    "Exige licitud del tratamiento: solo pueden tratarse datos personales si existe una base jurídica válida.",
  "Reglamento (UE) 2024/1689, art. 14":
    "Reglamento europeo de Inteligencia Artificial: exige supervisión humana de los sistemas de IA.",
  "ISO/IEC 27001:2022 A.5.7; NIST CSF 2.0":
    "Normas de gestión de seguridad de la información: exigen inteligencia de amenazas con revisión y control del riesgo.",
  "Requisitos mínimos verificados":
    "No se activó ninguna condición de riesgo: se cumplen los requisitos mínimos del marco de gobernanza."
};

export function fundamentoHelp(fundamento) {
  if (!fundamento) return "";
  return FUNDAMENTO_HELP[fundamento] || "";
}