"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { createRequisition } from "@/app/actions/requisition"

export function RequisitionForm({ items }: { items: any[] }) {
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const toggleItem = (id: string) => {
    setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedItems.length === 0) return alert("Select at least one item")
    setLoading(true)
    
    // In a real app you'd pick dates via a calendar component. For MVP using today + 7 days
    const start = new Date()
    const end = new Date()
    end.setDate(end.getDate() + 7)

    try {
      await createRequisition(selectedItems, start, end)
    } catch (error) {
      alert("Error submitting request")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex justify-between items-center sticky top-16 bg-background/95 backdrop-blur z-10 py-4 border-b">
        <h3 className="text-xl font-medium">Available Items ({items.length})</h3>
        <Button disabled={loading || selectedItems.length === 0} type="submit">
          {loading ? "Submitting..." : `Submit Request (${selectedItems.length} selected)`}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => {
          const isSelected = selectedItems.includes(item.id)
          return (
             <div 
              key={item.id} 
              onClick={() => toggleItem(item.id)}
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${isSelected ? "border-primary bg-primary/10" : "hover:border-primary/50"}`}
            >
              <div className="font-medium">{item.category} - {item.make} {item.model}</div>
              <div className="text-sm text-muted-foreground mt-1">Kit: {item.kit?.name}</div>
              <div className="text-xs text-muted-foreground mt-2">SN: {item.serialNumber || "N/A"}</div>
            </div>
          )
        })}
      </div>
    </form>
  )
}
