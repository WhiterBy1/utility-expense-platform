import { createClient } from "@/lib/supabase/server"
import { AIAnalysisPanel } from "@/components/dashboard/ai-analysis-panel"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Factura } from "@/lib/types"
import { AnalysisClientWrapper } from "@/components/analysis/analysis-client-wrapper"

export default async function AnalysisPage() {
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

  const { data: latestAnalysis } = await supabase
    .from("analisis_ai")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const typedFacturas = (facturas ?? []) as Factura[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Análisis Estadístico</h1>
        <p className="text-muted-foreground">Estadísticas descriptivas y análisis inteligente de tus datos</p>
      </div>

      <Tabs defaultValue="descriptivo" className="w-full">
        <TabsList>
          <TabsTrigger value="descriptivo">Estadística Descriptiva</TabsTrigger>
          <TabsTrigger value="ai">Análisis con IA</TabsTrigger>
        </TabsList>

        <TabsContent value="descriptivo" className="mt-6">
          <AnalysisClientWrapper facturas={typedFacturas} />
        </TabsContent>

        <TabsContent value="ai" className="mt-6">
          <AIAnalysisPanel
            analysis={latestAnalysis?.contenido}
            lastUpdated={
              latestAnalysis?.created_at ? new Date(latestAnalysis.created_at).toLocaleDateString("es-CO") : undefined
            }
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
