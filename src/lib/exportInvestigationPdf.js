import { jsPDF } from "jspdf";
import { label } from "@/lib/governanceLabels";
import { fundamentoHelp } from "@/lib/fundamentoHelp";

// Genera el informe PDF completo de una investigación de gobernanza (Sección 15).
// Utilidad pura: no crea eventos de auditoría (la acción de exportar la registra
// quien la invoca). Lanza si la generación falla; la persona que llama debe
// atrapar el error y mostrar "No fue posible generar el informe PDF.".

export function exportInvestigationPdf(inv, supervisions = [], events = []) {
  const doc = new jsPDF();
  const margin = 14;
  const pageW = 210;
  let y = 18;

  const ensureSpace = (h) => {
    if (y + h > 280) { doc.addPage(); y = 18; }
  };
  const addWrapped = (text, size = 9) => {
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(String(text ?? "—"), pageW - margin * 2);
    lines.forEach((ln) => {
      ensureSpace(5);
      doc.text(ln, margin, y); y += 5;
    });
  };
  const addHeading = (text) => {
    ensureSpace(8);
    doc.setFontSize(11); doc.setFont("helvetica", "bold"); doc.setTextColor(15);
    doc.text(text, margin, y); y += 6;
    doc.setDrawColor(200); doc.setLineWidth(0.3); doc.line(margin, y - 2, pageW - margin, y - 2);
    doc.setFont("helvetica", "normal"); doc.setTextColor(60); doc.setFontSize(9);
  };
  const addRow = (lbl, val) => {
    ensureSpace(6);
    doc.setFont("helvetica", "bold"); doc.setTextColor(90); doc.setFontSize(9);
    doc.text(`${lbl}:`, margin, y);
    doc.setFont("helvetica", "normal"); doc.setTextColor(30);
    const lines = doc.splitTextToSize(String(val ?? "—"), pageW - margin * 2 - 38);
    doc.text(lines, margin + 38, y);
    y += Math.max(6, lines.length * 5);
  };

  // Encabezado
  doc.setFontSize(17); doc.setFont("helvetica", "bold"); doc.setTextColor(15);
  doc.text("OSINT Governance Validator", margin, y); y += 7;
  doc.setFontSize(10); doc.setFont("helvetica", "normal"); doc.setTextColor(120);
  doc.text("Prototipo Académico v1.0", margin, y); y += 9;
  doc.setDrawColor(15); doc.setLineWidth(0.6); doc.line(margin, y - 3, pageW - margin, y - 3);
  doc.setTextColor(30);

  // Identificación
  addHeading("Identificación");
  const fecha = inv.created_date ? new Date(inv.created_date) : new Date();
  addRow("ID del registro", inv.id || "—");
  addRow("Fecha", fecha.toLocaleDateString("es-ES"));
  addRow("Hora", fecha.toLocaleTimeString("es-ES"));
  addRow("Marca temporal", inv.created_date || fecha.toISOString());

  // Responsable
  addHeading("Responsable");
  addRow("Analista responsable", inv.analista || "—");

  // Investigación
  addHeading("Investigación");
  addRow("Tipo", label("tipo_investigacion", inv.tipo_investigacion));
  addRow("Objetivo", inv.objetivo || "—");
  addRow("Fuente", label("fuente", inv.fuente));

  // Parámetros de evaluación
  addHeading("Parámetros de evaluación");
  addRow("Nivel de riesgo", label("nivel_riesgo", inv.nivel_riesgo));
  addRow("Datos personales", inv.datos_personales ? "Sí" : "No");
  addRow("Proceso automatizado", inv.automatizado ? "Sí" : "No");
  addRow("Base jurídica documentada", inv.base_juridica_documentada ? "Sí" : "No");
  addRow("Descripción de base jurídica", inv.base_juridica_descripcion || "—");

  // Resultado
  addHeading("Resultado");
  const resText = inv.resultado || "Sin evaluar";
  const resColor = inv.resultado === "APROBADO" ? [21, 128, 61] : inv.resultado === "APROBADO_CON_CONTROLES" ? [180, 120, 20] : inv.resultado === "NO_APROBADO" ? [185, 28, 28] : [90, 90, 90];
  ensureSpace(10);
  doc.setFillColor(...resColor); doc.roundedRect(margin, y - 1, 110, 9, 1.5, 1.5, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
  doc.text(resText, margin + 4, y + 5);
  doc.setTextColor(30); doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  y += 12;

  // Reglas aplicadas
  addHeading("Reglas aplicadas");
  const reglas = inv.reglas_aplicadas || [];
  if (reglas.length === 0) {
    addRow("Reglas", "Ninguna regla activada.");
  } else {
    reglas.forEach((r) => {
      addRow(`${r.code} — Motivo`, r.name + (r.condition_text ? `. ${r.condition_text}.` : ""));
      addRow("Fundamento normativo", r.fundamento || "—");
      if (fundamentoHelp(r.fundamento)) addRow("Qué significa", fundamentoHelp(r.fundamento));
      y += 1;
    });
  }

  // Controles requeridos
  addHeading("Controles requeridos");
  const controles = inv.controles_requeridos || [];
  if (controles.length === 0) {
    addRow("Controles", "Sin controles requeridos.");
  } else {
    controles.forEach((c, i) => {
      const control = typeof c === "string" ? c : c.control;
      addRow(`Control ${i + 1}`, control);
      if (typeof c === "object") {
        addRow("Regla origen", `${c.regla} — ${c.regla_nombre}`);
        addRow("Fundamento", c.fundamento || "—");
        if (fundamentoHelp(c.fundamento)) addRow("Qué significa", fundamentoHelp(c.fundamento));
      }
      y += 1;
    });
  }

  // Supervisión
  addHeading("Supervisión");
  if (!supervisions.length) {
    addRow("Supervisión", "Sin supervisiones registradas.");
  } else {
    supervisions.forEach((s) => {
      addRow("Supervisor", s.supervisor || "—");
      addRow("Fecha", s.fecha ? new Date(s.fecha).toLocaleString("es-ES") : "—");
      addRow("Decisión", label("decision", s.decision));
      addRow("Comentario", s.comentario || "—");
      y += 1;
    });
  }

  // Auditoría
  addHeading("Auditoría");
  if (!events.length) {
    addRow("Trazabilidad", "Sin eventos de auditoría registrados.");
  } else {
    addRow("Eventos registrados", String(events.length));
    events.slice(0, 12).forEach((ev) => {
      addRow(`[${ev.tipo_evento}] ${ev.created_date ? new Date(ev.created_date).toLocaleString("es-ES") : ""}`, ev.descripcion || "—");
    });
  }

  // Pie
  ensureSpace(12);
  y += 4;
  doc.setDrawColor(200); doc.setLineWidth(0.3); doc.line(margin, y, pageW - margin, y); y += 5;
  doc.setFontSize(8); doc.setTextColor(120); doc.setFont("helvetica", "italic");
  addWrapped("Este resultado corresponde a una evaluación automatizada basada en las reglas del framework y no constituye una garantía jurídica.", 8);

  doc.save(`informe-gobernanza-${(inv.id || "").slice(0, 8)}.pdf`);
}