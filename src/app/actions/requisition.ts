"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

export async function createRequisition(itemIds: string[], startDate: Date, endDate: Date) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error("Unauthorized")

  await prisma.requisition.create({
    data: {
      userId: session.user.id,
      startDate,
      endDate,
      status: "PENDING",
      items: {
        create: itemIds.map(id => ({ itemId: id }))
      }
    }
  })

  revalidatePath("/dashboard/requisitions")
  redirect("/dashboard/requisitions")
}

export async function updateRequisitionStatus(id: string, status: "APPROVED" | "REJECTED" | "RETURNED") {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized")
  }

  await prisma.requisition.update({
    where: { id },
    data: { status }
  })

  // If approved, maybe update the status of the item itself to "Checked Out"
  if (status === "APPROVED") {
    const req = await prisma.requisition.findUnique({
      where: { id },
      include: { items: true }
    })
    
    if (req) {
      const itemIds = req.items.map((i: any) => i.itemId)
      await prisma.item.updateMany({
        where: { id: { in: itemIds } },
        data: { status: "Checked Out" }
      })
    }
  }

  // If returned, update item status to "Available"
  if (status === "RETURNED") {
    const req = await prisma.requisition.findUnique({
      where: { id },
      include: { items: true }
    })
    
    if (req) {
      const itemIds = req.items.map((i: any) => i.itemId)
      await prisma.item.updateMany({
        where: { id: { in: itemIds } },
        data: { status: "Available" }
      })
    }
  }

  revalidatePath("/dashboard/requisitions")
}
