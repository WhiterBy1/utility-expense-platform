import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import {
  Zap,
  Droplets,
  Flame,
  Wifi,
  ArrowRight,
  BarChart3,
  Brain,
  Upload,
  Shield,
  TrendingDown,
  AlertTriangle,
} from "lucide-react"

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">FluxControl</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/login">
              <Button variant="ghost">Iniciar Sesión</Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button>Comenzar Gratis</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-24">
        {/* Background grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a20_1px,transparent_1px),linear-gradient(to_bottom,#27272a20_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/90 to-background" />

        {/* Glow effects */}
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-4 py-1.5 text-sm">
              <Brain className="h-4 w-4 text-primary" />
              <span>Potenciado por Inteligencia Artificial</span>
            </div>
            <h1 className="text-balance text-5xl font-bold tracking-tight md:text-7xl">
              Gestiona tus{" "}
              <span className="bg-gradient-to-r from-primary via-amber-400 to-primary bg-clip-text text-transparent">
                servicios públicos
              </span>{" "}
              con inteligencia
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl">
              Transforma tus facturas en información estratégica. Detecta anomalías, predice consumos y optimiza costos
              con nuestra plataforma impulsada por IA.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/auth/sign-up">
                <Button size="lg" className="gap-2 px-8">
                  Comenzar Ahora
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button size="lg" variant="outline" className="px-8 bg-transparent">
                  Ver Demo
                </Button>
              </Link>
            </div>
          </div>

          {/* Service Icons */}
          <div className="mt-20 flex justify-center gap-8">
            {[
              { icon: Zap, label: "Electricidad", color: "text-amber-500", bg: "bg-amber-500/10" },
              { icon: Droplets, label: "Agua", color: "text-blue-500", bg: "bg-blue-500/10" },
              { icon: Flame, label: "Gas", color: "text-red-500", bg: "bg-red-500/10" },
              { icon: Wifi, label: "Telecomunicaciones", color: "text-violet-500", bg: "bg-violet-500/10" },
            ].map((service) => (
              <div key={service.label} className="flex flex-col items-center gap-2">
                <div className={`rounded-2xl ${service.bg} p-4`}>
                  <service.icon className={`h-8 w-8 ${service.color}`} />
                </div>
                <span className="text-sm text-muted-foreground">{service.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Todo lo que necesitas para controlar tus gastos
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
              Una plataforma integral que transforma la manera en que gestionas tus servicios públicos
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Upload,
                title: "Carga Inteligente",
                description:
                  "Sube facturas en PDF, imágenes o JSON. Nuestro sistema OCR extrae automáticamente toda la información.",
              },
              {
                icon: BarChart3,
                title: "Visualizaciones Avanzadas",
                description: "Dashboards personalizables con gráficos interactivos para analizar consumos y costos.",
              },
              {
                icon: Brain,
                title: "Análisis con IA",
                description: "Sistema RAG que genera reportes estadísticos y recomendaciones accionables.",
              },
              {
                icon: AlertTriangle,
                title: "Detección de Anomalías",
                description: "Identifica automáticamente consumos atípicos y alertas de vencimiento.",
              },
              {
                icon: TrendingDown,
                title: "Predicción de Consumos",
                description: "Algoritmos predictivos que anticipan tus gastos futuros para mejor planificación.",
              },
              {
                icon: Shield,
                title: "Seguridad Total",
                description: "Tus datos están protegidos con encriptación de nivel empresarial y RLS.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-8 transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">{feature.title}</h3>
                <p className="mt-2 text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-8 rounded-3xl border border-border bg-card p-12 md:grid-cols-4">
            {[
              { value: "30%", label: "Reducción promedio en costos" },
              { value: "5min", label: "Para cargar facturas" },
              { value: "24/7", label: "Monitoreo continuo" },
              { value: "99.9%", label: "Disponibilidad garantizada" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-4xl font-bold text-primary md:text-5xl">{stat.value}</div>
                <div className="mt-2 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/20 via-background to-amber-500/10 p-12 text-center md:p-20">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a10_1px,transparent_1px),linear-gradient(to_bottom,#27272a10_1px,transparent_1px)] bg-[size:32px_32px]" />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Comienza a optimizar tus gastos hoy</h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Únete a empresas que ya están ahorrando en sus servicios públicos con FluxControl
              </p>
              <div className="mt-8">
                <Link href="/auth/sign-up">
                  <Button size="lg" className="gap-2 px-8">
                    Crear cuenta gratis
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">FluxControl</span>
            </div>
            <p className="text-sm text-muted-foreground">2024 FluxControl. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
