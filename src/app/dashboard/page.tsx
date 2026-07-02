import { prisma } from "@/lib/prisma"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

export default async function DashboardPage() {
  const items = await prisma.item.findMany({
    take: 50,
    include: {
      kit: {
        include: {
          section: true
        }
      }
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Inventory List</h2>
      </div>
      
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Make/Model</TableHead>
              <TableHead>Kit</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.itemCode || "N/A"}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell>{item.make} {item.model}</TableCell>
                <TableCell>{item.kit?.name}</TableCell>
                <TableCell>{item.kit?.section?.name}</TableCell>
                <TableCell>
                  <Badge variant={item.status === "Available" ? "default" : "secondary"}>
                    {item.status || "Unknown"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
