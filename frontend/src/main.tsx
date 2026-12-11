import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
// ฟอนต์เก็บไว้ในโปรเจกต์ (self-host) ไม่โหลดจาก Google Fonts ใช้ได้แม้เน็ตไม่ดีหรือ Wi-Fi บล็อก Google
// Vite รวมไฟล์ฟอนต์เข้าไปในเว็บให้เอง
import '@fontsource/noto-sans-thai/400.css'
import '@fontsource/noto-sans-thai/500.css'
import '@fontsource/noto-sans-thai/600.css'
import '@fontsource/noto-sans-thai/700.css'
import 'material-symbols/rounded.css'
import './index.css'
import { App } from './App.tsx'
import { ApiError } from './api/errors.ts'
import { CurrentUserProvider } from './context/CurrentUserProvider.tsx'

// ที่เก็บ cache ของข้อมูลจาก API ทั้งแอป (สร้างครั้งเดียว)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx เป็นความผิดของ request ลองซ้ำก็ได้ผลเดิม จึงไม่ลองซ้ำ
      // อย่างอื่น (5xx, เน็ตหลุด) ลองซ้ำได้ 1 ครั้ง
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) {
          return false
        }
        return failureCount < 1
      },
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <CurrentUserProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </CurrentUserProvider>
    </QueryClientProvider>
  </StrictMode>,
)
