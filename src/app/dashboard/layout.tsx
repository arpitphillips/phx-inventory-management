import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect("/")
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-6 border-b bg-background px-6">
        <h1 className="text-lg font-semibold whitespace-nowrap">PHX Inventory</h1>
        <nav className="flex items-center gap-4 text-sm">
          <a href="/dashboard" className="text-muted-foreground hover:text-foreground">
            Inventory
          </a>
          <a href="/dashboard/requisitions" className="text-muted-foreground hover:text-foreground">
            Requisitions
          </a>
        </nav>
        <div className="flex items-center gap-4 ml-auto">
          <span className="text-sm text-muted-foreground">
            {session?.user?.name} ({session?.user?.role})
          </span>
          <a href="/api/auth/signout" className="text-sm font-medium hover:underline">
            Sign out
          </a>
        </nav>
      </header>
      <main className="flex-1 p-6">
        {children}
      </main>
    </div>
  )
}
