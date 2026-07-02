import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function Home() {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <div className="flex flex-col items-center space-y-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight">PHX Inventory Management</h1>
        <p className="text-zinc-500 dark:text-zinc-400 max-w-md">
          Track equipment for PHX, MGX, Stylefix, and Academia Fotografia.
        </p>
        <Button asChild size="lg">
          <Link href="/api/auth/signin">Log In with Google</Link>
        </Button>
      </div>
    </div>
  )
}
