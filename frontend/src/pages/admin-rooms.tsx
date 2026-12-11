import { useState } from 'react'
import { getErrorMessage } from '../api/errors.ts'
import type { Room } from '../api/types.ts'
import { EMPTY_ROOM_FORM, type RoomFormValues } from '../components/admin/roomForm.ts'
import { RoomFormDialog } from '../components/admin/RoomFormDialog.tsx'
import { RoomTable } from '../components/admin/RoomTable.tsx'
import { Button } from '../components/ui/Button.tsx'
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx'
import { Icon } from '../components/ui/Icon.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.tsx'
import { useCurrentUserInfo } from '../hooks/useCurrentUserInfo.ts'
import { useCreateRoom, useDeactivateRoom, useRooms, useUpdateRoom } from '../hooks/useRooms.ts'
import { roomSchema, toFieldErrors } from '../lib/schemas.ts'

type FieldErrors = Partial<Record<keyof RoomFormValues, string>>

// สถานะของป๊อปอัปฟอร์ม: ปิด / เพิ่มห้อง / แก้ห้องไหน
type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; room: Room }

// แปลง Room เป็นค่าในฟอร์ม (ฟอร์มใช้ string ทั้งหมด)
function toFormValues(room: Room): RoomFormValues {
  return { ...room, capacity: String(room.capacity) }
}

export function AdminRoomsPage() {
  const { isAdmin } = useCurrentUserInfo()
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  // ห้องที่กดสวิตช์สถานะอยู่ (เปิดป๊อปอัปยืนยันเมื่อไม่เป็น null)
  const [statusTarget, setStatusTarget] = useState<Room | null>(null)

  const rooms = useRooms()
  const createRoom = useCreateRoom()
  const updateRoom = useUpdateRoom()
  const deactivateRoom = useDeactivateRoom()
  // ใช้ mutation ตามโหมดของฟอร์ม
  const saveRoom = form.mode === 'edit' ? updateRoom : createRoom

  // ซ่อนหน้าเป็นแค่ความสะดวก backend ยังตรวจสิทธิ์เองทุก request (ได้ 403 ถ้าไม่ใช่ admin)
  if (!isAdmin) {
    return <EmptyState title="หน้านี้สำหรับผู้ดูแลระบบ" description="เลือกผู้ใช้ที่เป็นผู้ดูแลจากเมนูด้านบน" />
  }

  function openForm(next: FormState) {
    setFieldErrors({})
    createRoom.reset()
    updateRoom.reset()
    setForm(next)
  }

  function handleSubmit(values: RoomFormValues) {
    const result = roomSchema.safeParse(values)
    if (!result.success) {
      setFieldErrors(toFieldErrors<keyof RoomFormValues>(result.error))
      return
    }
    setFieldErrors({})
    const close = () => setForm({ mode: 'closed' })
    if (form.mode === 'edit') {
      updateRoom.mutate({ id: form.room.id, input: result.data }, { onSuccess: close })
    } else {
      createRoom.mutate(result.data, { onSuccess: close })
    }
  }

  // สวิตช์สถานะ: ห้องเปิดอยู่ → ปิดด้วย POST /rooms/:id/deactivate · ห้องปิดอยู่ → เปิดกลับด้วย PATCH status=active
  const isDeactivating = statusTarget?.status === 'active'
  const statusMutation = isDeactivating ? deactivateRoom : updateRoom

  function closeStatusDialog() {
    setStatusTarget(null)
    deactivateRoom.reset()
    updateRoom.reset()
  }

  function confirmStatusChange() {
    if (statusTarget === null) return
    if (isDeactivating) {
      deactivateRoom.mutate(statusTarget.id, { onSuccess: closeStatusDialog })
    } else {
      const { name, building, floor, capacity } = statusTarget
      updateRoom.mutate(
        { id: statusTarget.id, input: { name, building, floor, capacity, status: 'active' } },
        { onSuccess: closeStatusDialog },
      )
    }
  }

  function renderTable() {
    if (rooms.isPending) {
      return <LoadingState label="กำลังโหลดห้อง..." />
    }
    if (rooms.isError) {
      return <ErrorState message={getErrorMessage(rooms.error)} onRetry={() => rooms.refetch()} />
    }
    if (rooms.data.length === 0) {
      return <EmptyState title="ยังไม่มีห้องประชุม" description="กดปุ่ม “เพิ่มห้อง” เพื่อเริ่ม" />
    }
    return (
      <RoomTable
        rooms={rooms.data}
        onEdit={(room) => openForm({ mode: 'edit', room })}
        onToggleStatus={(room) => {
          deactivateRoom.reset()
          updateRoom.reset()
          setStatusTarget(room)
        }}
      />
    )
  }

  return (
    <>
      <PageHeader
        title="จัดการห้องประชุม"
        actions={
          <Button onClick={() => openForm({ mode: 'create' })}>
            <Icon name="add" className="text-lg" />
            เพิ่มห้อง
          </Button>
        }
      />

      {renderTable()}

      <RoomFormDialog
        open={form.mode !== 'closed'}
        mode={form.mode === 'edit' ? 'edit' : 'create'}
        defaultValues={form.mode === 'edit' ? toFormValues(form.room) : EMPTY_ROOM_FORM}
        errors={fieldErrors}
        formError={saveRoom.isError ? getErrorMessage(saveRoom.error) : undefined}
        isSubmitting={saveRoom.isPending}
        onClose={() => setForm({ mode: 'closed' })}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={statusTarget !== null}
        title={isDeactivating ? 'ปิดใช้งานห้อง' : 'เปิดใช้งานห้อง'}
        description={
          isDeactivating
            ? `ต้องการปิดใช้งาน "${statusTarget?.name ?? ''}" ใช่หรือไม่ ห้องนี้จะจองใหม่ไม่ได้ (การจองเดิมยังอยู่)`
            : `ต้องการเปิดใช้งาน "${statusTarget?.name ?? ''}" ใช่หรือไม่ ห้องนี้จะกลับมาจองได้`
        }
        confirmLabel={isDeactivating ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
        confirmVariant={isDeactivating ? 'danger' : 'primary'}
        isPending={statusMutation.isPending}
        error={statusMutation.isError ? getErrorMessage(statusMutation.error) : undefined}
        onCancel={closeStatusDialog}
        onConfirm={confirmStatusChange}
      />
    </>
  )
}
