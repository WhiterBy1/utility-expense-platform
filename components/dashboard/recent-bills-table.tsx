"use client"

import { formatCurrency } from "@/lib/utils/statistics"
import { SERVICE_LABELS, SERVICE_COLORS, type Factura } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Zap, Droplets, Flame, Wifi, AlertTriangle } from "lucide-react"

interface RecentBillsTableProps {
  facturas: Factura[]
}

const serviceIcons = {
  electricidad: Zap,
  agua_alcantarillado: Droplets,
  gas: Flame,
  telecomunicaciones: Wifi,
}

export function RecentBillsTable({ facturas }: RecentBillsTableProps) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="border-b border-border p-6">
        <h3 className="text-lg font-semibold">Últimas Facturas</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-sm text-muted-foreground">
              <th className="px-6 py-3 font-medium">Servicio</th>
              <th className="px-6 py-3 font-medium">Período</th>
              <th className="px-6 py-3 font-medium">Proveedor</th>
              <th className="px-6 py-3 font-medium text-right">Consumo</th>
              <th className="px-6 py-3 font-medium text-right">Total</th>
              <th className="px-6 py-3 font-medium text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
            {facturas.map((factura) => {
              const Icon = serviceIcons[factura.tipo_servicio]
              const colors = SERVICE_COLORS[factura.tipo_servicio]
              const consumo = factura.consumo_kwh ?? factura.consumo_m3 ?? 0
              const unit = factura.tipo_servicio === "electricidad" ? "kWh" : "m³"

              return (
                <tr
                  key={factura.id}
                  className="border-b border-border last:border-0 hover:bg-secondary/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={cn("rounded-lg p-2", colors.bg)} style={{ color: colors.primary }}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-medium">{SERVICE_LABELS[factura.tipo_servicio]}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{factura.periodo}</td>
                  <td className="px-6 py-4 text-muted-foreground">{factura.proveedor}</td>
                  <td className="px-6 py-4 text-right font-mono">
                    {consumo.toFixed(2)} {unit}
                  </td>
                  <td className="px-6 py-4 text-right font-semibold">{formatCurrency(factura.total_a_pagar)}</td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center">
                      {factura.es_atipico ? (
                        <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-500">
                          <AlertTriangle className="h-3 w-3" />
                          Atípico
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-500">
                          Normal
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {facturas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  No hay facturas registradas. Comienza cargando tus documentos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
