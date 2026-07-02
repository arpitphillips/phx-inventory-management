import { prisma } from "@/lib/prisma"
import { RequisitionForm } from "./RequisitionForm"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function NewRequisitionPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect("/")

  const items = await prisma.item.findMany({
    where: { status: "Available" },
    include: { kit: true },
    take: 150
  })

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">New Requisition</h2>
      <p className="text-muted-foreground">Select the equipment you need to borrow.</p>
      
      <RequisitionForm items={items} />
    </div>
  )
}
