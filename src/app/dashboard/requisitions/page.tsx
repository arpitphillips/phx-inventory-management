import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { updateRequisitionStatus } from "@/app/actions/requisition"

export default async function RequisitionsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/")

  const isAdmin = session.user?.role === "ADMIN"

  const requisitions = await prisma.requisition.findMany({
    where: isAdmin ? {} : { userId: session.user.id },
    include: {
      user: true,
      items: {
        include: { item: true }
      }
    },
    orderBy: { createdAt: "desc" }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Requisitions</h2>
        <Button asChild>
          <Link href="/dashboard/requisitions/new">New Request</Link>
        </Button>
      </div>

      <div className="grid gap-4">
        {requisitions.map((req) => (
          <div key={req.id} className="p-6 border rounded-lg shadow-sm bg-card flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold">{isAdmin ? req.user.name : "My Request"}</span>
                <span className="text-muted-foreground text-sm">
                  {new Date(req.createdAt).toLocaleDateString()}
                </span>
                <Badge variant={req.status === "PENDING" ? "secondary" : req.status === "APPROVED" ? "default" : "destructive"}>
                  {req.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                Duration: {req.startDate ? new Date(req.startDate).toLocaleDateString() : 'N/A'} - {req.endDate ? new Date(req.endDate).toLocaleDateString() : 'N/A'}
              </p>
              <ul className="text-sm list-disc list-inside">
                {req.items.map(reqItem => (
                  <li key={reqItem.itemId}>
                    {reqItem.item.make} {reqItem.item.model} ({reqItem.item.category})
                  </li>
                ))}
              </ul>
            </div>
            
            {isAdmin && req.status === "PENDING" && (
              <div className="flex gap-2">
                <form action={async () => {
                  "use server"
                  await updateRequisitionStatus(req.id, "APPROVED")
                }}>
                  <Button variant="default">Approve</Button>
                </form>
                <form action={async () => {
                  "use server"
                  await updateRequisitionStatus(req.id, "REJECTED")
                }}>
                  <Button variant="destructive">Reject</Button>
                </form>
              </div>
            )}
            
            {isAdmin && req.status === "APPROVED" && (
              <form action={async () => {
                  "use server"
                  await updateRequisitionStatus(req.id, "RETURNED")
                }}>
                <Button variant="secondary">Mark Returned</Button>
              </form>
            )}
          </div>
        ))}

        {requisitions.length === 0 && (
          <p className="text-muted-foreground py-8 text-center">No requisitions found.</p>
        )}
      </div>
    </div>
  )
}
