import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  description?: string
  // ปุ่มด้านขวา เช่น "เพิ่มห้อง"
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-ink-500">{description}</p>}
      </div>
      {actions}
    </div>
  )
}
