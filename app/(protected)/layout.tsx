import type React from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SidebarNav } from "@/components/ui/sidebar-nav"
import { TopBar } from "@/components/ui/top-bar"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) {
    redirect("/auth/login")
  }

  // Get unread alerts count
  const { count: alertCount } = await supabase
    .from("alertas")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("leida", false)

  return (
    <div className="min-h-screen bg-background">
      <SidebarNav />
      <div className="pl-64">
        <TopBar alertCount={alertCount ?? 0} userEmail={user.email} />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
