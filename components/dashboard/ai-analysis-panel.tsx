"use client"

import { Sparkles, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AIAnalysisPanelProps {
  analysis?: string
  lastUpdated?: string
  isLoading?: boolean
  onRefresh?: () => void
}

// Default analysis to show when there's no data from the server
const DEFAULT_ANALYSIS = `## Resumen Ejecutivo de Servicios Públicos

### Tendencias Generales
El análisis de los datos disponibles muestra patrones consistentes en el consumo de servicios públicos. Se observa una distribución estable en los principales indicadores.

### Electricidad
- El consumo promedio se mantiene dentro de los rangos esperados
- Los componentes tarifarios muestran estabilidad en la estructura de costos
- Se recomienda monitorear los indicadores de calidad del servicio

### Agua y Alcantarillado
- El consumo mensual presenta variaciones estacionales típicas
- Los costos de acueducto y alcantarillado se mantienen proporcionados
- Las tasas ambientales representan un componente menor del total

### Gas Natural
- El consumo presenta el comportamiento esperado para el período
- Los subsidios aplicados siguen la normativa vigente
- Se sugiere revisar el factor de corrección periódicamente

### Recomendaciones
1. Mantener el monitoreo continuo de consumos atípicos
2. Revisar las fechas de vencimiento para evitar recargos
3. Considerar auditorías energéticas para optimización
4. Evaluar patrones de consumo para identificar oportunidades de ahorro

---
*Este análisis se actualiza automáticamente cuando se cargan nuevos datos.*`

export function AIAnalysisPanel({
  analysis = DEFAULT_ANALYSIS,
  lastUpdated,
  isLoading = false,
  onRefresh,
}: AIAnalysisPanelProps) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Análisis Inteligente</h3>
            <p className="text-sm text-muted-foreground">Generado con IA y RAG</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading}>
          <RefreshCw className={cn("mr-2 h-4 w-4", isLoading && "animate-spin")} />
          Actualizar
        </Button>
      </div>
      <div className="p-6">
        <div className="prose prose-invert prose-sm max-w-none">
          {analysis.split("\n").map((line, i) => {
            if (line.startsWith("## ")) {
              return (
                <h2 key={i} className="text-xl font-bold mt-0 mb-4 text-foreground">
                  {line.replace("## ", "")}
                </h2>
              )
            }
            if (line.startsWith("### ")) {
              return (
                <h3 key={i} className="text-lg font-semibold mt-6 mb-2 text-foreground">
                  {line.replace("### ", "")}
                </h3>
              )
            }
            if (line.startsWith("- ")) {
              return (
                <p key={i} className="text-muted-foreground my-1 pl-4 border-l-2 border-primary/30">
                  {line.replace("- ", "")}
                </p>
              )
            }
            if (line.match(/^\d+\./)) {
              return (
                <p key={i} className="text-muted-foreground my-1">
                  {line}
                </p>
              )
            }
            if (line.startsWith("*")) {
              return (
                <p key={i} className="text-xs text-muted-foreground/60 italic mt-4">
                  {line.replace(/\*/g, "")}
                </p>
              )
            }
            if (line === "---") {
              return <hr key={i} className="my-4 border-border" />
            }
            if (line.trim()) {
              return (
                <p key={i} className="text-muted-foreground my-2">
                  {line}
                </p>
              )
            }
            return null
          })}
        </div>
        {lastUpdated && <p className="mt-6 text-xs text-muted-foreground">Última actualización: {lastUpdated}</p>}
      </div>
    </div>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
