import { Link } from 'react-router'
import { EmptyState } from '../components/ui/States.tsx'

export function NotFoundPage() {
  return (
    <EmptyState
      title="ไม่พบหน้านี้"
      action={
        <Link to="/" className="font-medium text-brand-700 underline">
          กลับหน้าหลัก
        </Link>
      }
    />
  )
}
