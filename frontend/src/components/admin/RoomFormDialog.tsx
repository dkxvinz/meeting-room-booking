import { useState } from 'react'
import type { FormEvent } from 'react'
import type { RoomFormValues } from './roomForm.ts'
import { Button } from '../ui/Button.tsx'
import { SelectField, TextField } from '../ui/Field.tsx'
import { Modal } from '../ui/Modal.tsx'

type RoomFormDialogProps = {
  open: boolean
  // create = เพิ่มห้อง, edit = แก้ไขห้อง (เปลี่ยนหัวข้อและปุ่ม)
  mode: 'create' | 'edit'
  defaultValues: RoomFormValues
  errors?: Partial<Record<keyof RoomFormValues, string>>
  formError?: string
  isSubmitting?: boolean
  onSubmit: (values: RoomFormValues) => void
  onClose: () => void
}

export function RoomFormDialog({ open, mode, onClose, ...formProps }: RoomFormDialogProps) {
  return (
    <Modal open={open} title={mode === 'create' ? 'เพิ่มห้องประชุม' : 'แก้ไขห้องประชุม'} onClose={onClose}>
      {/* Modal แสดงเนื้อหาเฉพาะตอนเปิด ฟอร์มจึงเริ่มจาก defaultValues ใหม่ทุกครั้ง */}
      <RoomForm mode={mode} onClose={onClose} {...formProps} />
    </Modal>
  )
}

type RoomFormProps = Omit<RoomFormDialogProps, 'open'>

function RoomForm({
  mode,
  defaultValues,
  errors = {},
  formError,
  isSubmitting = false,
  onSubmit,
  onClose,
}: RoomFormProps) {
  const [values, setValues] = useState(defaultValues)

  function update<K extends keyof RoomFormValues>(key: K, value: RoomFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-100">
          {formError}
        </p>
      )}
      <TextField
        label="ชื่อห้อง"
        value={values.name}
        maxLength={100}
        onChange={(e) => update('name', e.target.value)}
        error={errors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="อาคาร"
          value={values.building}
          maxLength={100}
          onChange={(e) => update('building', e.target.value)}
          error={errors.building}
        />
        <TextField
          label="ชั้น"
          value={values.floor}
          maxLength={10}
          onChange={(e) => update('floor', e.target.value)}
          error={errors.floor}
        />
      </div>
      <TextField
        label="ความจุ (คน)"
        type="number"
        min={1}
        max={1000}
        inputMode="numeric"
        value={values.capacity}
        onChange={(e) => update('capacity', e.target.value)}
        error={errors.capacity}
      />
      <SelectField
        label="สถานะ"
        value={values.status}
        onChange={(e) => update('status', e.target.value === 'inactive' ? 'inactive' : 'active')}
        error={errors.status}
      >
        <option value="active">เปิดใช้งาน</option>
        <option value="inactive">ปิดใช้งาน</option>
      </SelectField>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
          ยกเลิก
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'กำลังบันทึก...' : mode === 'create' ? 'เพิ่มห้อง' : 'บันทึกการแก้ไข'}
        </Button>
      </div>
    </form>
  )
}
