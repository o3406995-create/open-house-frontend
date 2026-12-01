interface ContactItemProps {
  label: string
  value: string
  // A link when there is one; the value is plain text when there is not
  href?: string | null
  // A page of another site: opened in a new tab, which gets no hold on this one
  external?: boolean
}

export default function ContactItem({ label, value, href = null, external = false }: ContactItemProps) {
  return (
    <div className="flex gap-2 text-sm">
      <dt className="w-32 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-slate-900">
        {href ? (
          <a
            href={href}
            className="text-blue-600 hover:underline"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  )
}
