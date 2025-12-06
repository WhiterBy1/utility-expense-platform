import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Bell, Clock, CheckCircle } from "lucide-react"
import type { Alerta, Factura } from "@/lib/types"
import { AlertsClient } from "@/components/alerts/alerts-client"

export default async function AlertsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: alerts } = await supabase
    .from("alertas")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const { data: facturas } = await supabase
    .from("facturas")
    .select("*")
    .eq("user_id", user.id)
    .order("periodo", { ascending: false })

  const typedAlerts = (alerts ?? []) as Alerta[]
  const typedFacturas = (facturas ?? []) as Factura[]

  const outlierFacturas = typedFacturas.filter((f) => f.es_atipico && !f.justificado)
  const existingAlertFacturaIds = new Set(typedAlerts.filter((a) => a.factura_id).map((a) => a.factura_id))
  const unreportedOutliers = outlierFacturas.filter((f) => !existingAlertFacturaIds.has(f.id))

  const unreadAlerts = typedAlerts.filter((a) => !a.leida)
  const readAlerts = typedAlerts.filter((a) => a.leida && !a.resuelta)
  const resolvedAlerts = typedAlerts.filter((a) => a.resuelta)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Alertas</h1>
        <p className="text-muted-foreground">Gestiona las alertas y notificaciones de tus servicios</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card border-red-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-red-500">
              <AlertTriangle className="h-4 w-4" />
              Sin Leer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{unreadAlerts.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-amber-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-amber-500">
              <Bell className="h-4 w-4" />
              Pendientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{readAlerts.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-blue-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-blue-500">
              <Clock className="h-4 w-4" />
              Atípicos sin Reportar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{unreportedOutliers.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-emerald-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-emerald-500">
              <CheckCircle className="h-4 w-4" />
              Resueltas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{resolvedAlerts.length}</p>
          </CardContent>
        </Card>
      </div>

      <AlertsClient
        unreadAlerts={unreadAlerts}
        readAlerts={readAlerts}
        resolvedAlerts={resolvedAlerts}
        unreportedOutliers={unreportedOutliers}
      />
    </div>
  )
}
