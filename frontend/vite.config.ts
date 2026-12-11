import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // อ่านค่าจาก .env (ไม่มีไฟล์ก็ได้ ใช้ค่า default) prefix "" = อ่านทุกตัว ไม่เฉพาะ VITE_
  // ค่านี้ใช้ใน dev server เท่านั้น ไม่ถูกส่งไปในโค้ดหน้าเว็บ
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.API_PROXY_TARGET || "http://localhost:8080";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // หน้าเว็บเรียก /api/v1/... ที่ origin เดียวกัน แล้ว Vite ส่งต่อไป backend (ไม่ติด CORS)
      proxy: {
        "/api/v1": apiTarget,
      },
    },
  };
});
