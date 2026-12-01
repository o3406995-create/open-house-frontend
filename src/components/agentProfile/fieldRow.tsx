import type { ReactNode } from "react"
import { Label } from "@/components/ui/label"

interface FieldRowProps {
  id: string
  label: string
  help?: string
  error?: string | undefined
  children: ReactNode
}

// A box of a form with its label, a line of help under it, and the message about it when there is one
export default function FieldRow({ id, label, help, error, children }: FieldRowProps) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1.5">{children}</div>
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}
