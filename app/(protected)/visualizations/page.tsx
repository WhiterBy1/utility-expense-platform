import { createClient } from "@/lib/supabase/server"
import { ChartBuilder } from "@/components/visualizations/chart-builder"
import type { Factura } from "@/lib/types"

export default async function VisualizationsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: facturas } = await supabase
    .from("facturas")
    .select("*")
    .eq("user_id", user.id)
    .order("periodo", { ascending: true })

  const typedFacturas = (facturas ?? []) as Factura[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Visualizaciones</h1>
        <p className="text-muted-foreground">Crea gráficas personalizadas para analizar tus datos de consumo</p>
      </div>

      <ChartBuilder facturas={typedFacturas} />
    </div>
  )
}
