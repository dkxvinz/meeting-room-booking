import { Icon } from './Icon.tsx'

type PaginationProps = {
  // ตรงกับ meta จาก API
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const buttonClass =
    'grid size-10 place-items-center rounded-full bg-white ring-1 ring-ink-200 hover:bg-ink-100 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <nav aria-label="เปลี่ยนหน้า" className="flex items-center justify-between gap-4">
      <p className="text-sm text-ink-500">ทั้งหมด {total} รายการ</p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="หน้าก่อนหน้า"
          className={buttonClass}
        >
          <Icon name="chevron_left" />
        </button>
        <span className="min-w-20 text-center text-sm" aria-current="page">
          หน้า {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="หน้าถัดไป"
          className={buttonClass}
        >
          <Icon name="chevron_right" />
        </button>
      </div>
    </nav>
  )
}
