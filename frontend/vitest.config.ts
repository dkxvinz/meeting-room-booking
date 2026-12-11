import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// แยกจาก vite.config.ts: ใช้ config เดิมทั้งหมด (plugin react, tailwind) แล้วเพิ่มส่วนของ test
// vite.config.ts เป็นฟังก์ชัน (อ่าน .env ตาม mode) จึงเรียกก่อน แล้วค่อยรวม
export default defineConfig((env) =>
  mergeConfig(
    viteConfig(env),
    defineConfig({
      test: {
        // jsdom = browser จำลอง เพราะ test ไม่ได้เปิด browser จริง
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
      },
    }),
  ),
)
