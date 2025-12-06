import { createClient } from "@/lib/supabase/server"
import { KPICard } from "@/components/dashboard/kpi-card"
import { ConsumptionChart } from "@/components/dashboard/consumption-chart"
import { RecentBillsTable } from "@/components/dashboard/recent-bills-table"
import { AlertsPanel } from "@/components/dashboard/alerts-panel"
import { formatCurrency } from "@/lib/utils/statistics"
import { DollarSign, Zap, AlertTriangle, Calendar } from "lucide-react"
import type { Factura, Alerta } from "@/lib/types"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Fetch facturas
  const { data: facturas } = await supabase
    .from("facturas")
    .select("*")
    .eq("user_id", user.id)
    .order("periodo", { ascending: false })
    .limit(100)

  // Fetch alerts
  const { data: alerts } = await supabase
    .from("alertas")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10)

  const typedFacturas = (facturas ?? []) as Factura[]
  const typedAlerts = (alerts ?? []) as Alerta[]

  // Calculate KPIs
  const currentMonth = new Date().toISOString().slice(0, 7)
  const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7)

  const currentMonthTotal = typedFacturas
    .filter((f) => f.periodo === currentMonth)
    .reduce((sum, f) => sum + f.total_a_pagar, 0)

  const lastMonthTotal = typedFacturas
    .filter((f) => f.periodo === lastMonth)
    .reduce((sum, f) => sum + f.total_a_pagar, 0)

  const changePercent = lastMonthTotal > 0 ? ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 : 0

  const totalConsumoKwh = typedFacturas
    .filter((f) => f.tipo_servicio === "electricidad")
    .reduce((sum, f) => sum + (f.consumo_kwh ?? 0), 0)

  const atipicosCount = typedFacturas.filter((f) => f.es_atipico).length

  const proximosVencer = typedFacturas.filter((f) => {
    if (!f.fecha_vencimiento) return false
    const vencimiento = new Date(f.fecha_vencimiento)
    const today = new Date()
    const diffDays = Math.ceil((vencimiento.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    return diffDays >= 0 && diffDays <= 7
  }).length

  // Prepare chart data
  const chartData = typedFacturas
    .reduce(
      (acc, factura) => {
        const existing = acc.find((d) => d.periodo === factura.periodo)
        if (existing) {
          existing[factura.tipo_servicio] = (existing[factura.tipo_servicio] || 0) + factura.total_a_pagar
        } else {
          acc.push({
            periodo: factura.periodo,
            [factura.tipo_servicio]: factura.total_a_pagar,
          })
        }
        return acc
      },
      [] as Array<{ periodo: string; [key: string]: number | string }>,
    )
    .sort((a, b) => (a.periodo as string).localeCompare(b.periodo as string))
    .slice(-12)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Resumen general de tus servicios públicos</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Este Mes"
          value={formatCurrency(currentMonthTotal)}
          change={changePercent}
          changeLabel="vs mes anterior"
          icon={DollarSign}
          iconColor="text-emerald-500"
          iconBgColor="bg-emerald-500/10"
        />
        <KPICard
          title="Consumo Eléctrico"
          value={`${totalConsumoKwh.toFixed(0)} kWh`}
          icon={Zap}
          iconColor="text-amber-500"
          iconBgColor="bg-amber-500/10"
        />
        <KPICard
          title="Atípicos Detectados"
          value={atipicosCount.toString()}
          icon={AlertTriangle}
          iconColor="text-red-500"
          iconBgColor="bg-red-500/10"
        />
        <KPICard
          title="Próximos a Vencer"
          value={proximosVencer.toString()}
          icon={Calendar}
          iconColor="text-blue-500"
          iconBgColor="bg-blue-500/10"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart - spans 2 columns */}
        <div className="lg:col-span-2">
          <ConsumptionChart data={chartData} />
        </div>

        {/* Alerts Panel */}
        <div>
          <AlertsPanel alerts={typedAlerts} />
        </div>
      </div>

      <div>
        <RecentBillsTable facturas={typedFacturas.slice(0, 10)} />
      </div>
    </div>
  )
}
