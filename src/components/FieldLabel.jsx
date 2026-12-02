import React from "react";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

// Etiqueta de campo con tooltip de ayuda (Sección 18.3 — usabilidad). Muestra
// un icono de información que despliega una explicación en lenguaje sencillo,
// opcionalmente una línea de ayuda bajo la etiqueta y el asterisco de obligatorio.
export default function FieldLabel({ children, tip, help, required }) {
  return (
    <>
      <div className="flex items-center gap-1.5">
        <Label>
          {children}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </Label>
        {tip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="text-slate-400 hover:text-slate-700 focus:outline-none" aria-label="Ayuda del campo">
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs leading-relaxed">{tip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      {help && <p className="text-[11px] text-slate-500 leading-relaxed">{help}</p>}
    </>
  );
}