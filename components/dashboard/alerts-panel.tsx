"use client"

import { AlertTriangle, Bell, TrendingUp, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Alerta } from "@/lib/types"

interface AlertsPanelProps {
  alerts: Alerta[]
}

const alertIcons = {
  atipico: AlertTriangle,
  vencimiento: Clock,
  prediccion: TrendingUp,
  tendencia: Bell,
}

const alertColors = {
  info: "text-blue-500 bg-blue-500/10",
  warning: "text-amber-500 bg-amber-500/10",
  critical: "text-red-500 bg-red-500/10",
}

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="border-b border-border p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Alertas Recientes</h3>
          <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
            {alerts.filter((a) => !a.leida).length} sin leer
          </span>
        </div>
      </div>
      <div className="max-h-[400px] overflow-y-auto scrollbar-thin">
        {alerts.map((alert) => {
          const Icon = alertIcons[alert.tipo]
          const colorClass = alertColors[alert.severidad]

          return (
            <div
              key={alert.id}
              className={cn(
                "flex items-start gap-4 border-b border-border p-4 last:border-0 transition-colors",
                !alert.leida && "bg-secondary/30",
              )}
            >
              <div className={cn("rounded-lg p-2", colorClass)}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium">{alert.titulo}</p>
                {alert.descripcion && <p className="text-sm text-muted-foreground">{alert.descripcion}</p>}
                <p className="text-xs text-muted-foreground">
                  {new Date(alert.created_at).toLocaleDateString("es-CO", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              {!alert.leida && <div className="h-2 w-2 rounded-full bg-primary" />}
            </div>
          )
        })}
        {alerts.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            <Bell className="mx-auto mb-3 h-8 w-8 opacity-50" />
            <p>No hay alertas pendientes</p>
          </div>
        )}
      </div>
    </div>
  )
}
