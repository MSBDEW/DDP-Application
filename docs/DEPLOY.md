# คู่มือติดตั้งเซิร์ฟเวอร์ (ตัวเต็มสำหรับทีม)

> **สถานะปัจจุบัน (7 ธ.ค. 2569):** ติดตั้งแล้ว — เว็บ https://ddp-application.vercel.app (Vercel ทีม MSBDEW-HOSTING) · Supabase โปรเจกต์ `ddp-application` (ap-southeast-1, ref `mgzpkyzpqoingvxdctqo`) · schema รันแล้ว
> ขั้นตอนด้านล่างใช้เมื่อต้องติดตั้งใหม่ หรือย้ายไปบัญชี/เซิร์ฟเวอร์อื่น

สถาปัตยกรรม: **เว็บ (Vercel)** ↔ **ฐานข้อมูล + Realtime (Supabase)** — พนักงานเปิดลิงก์บนมือถือหรือ PC ได้เลย ไม่ต้องติดตั้งแอป ไม่ต้องมีบัญชี Claude
ทุกการกระทำถูกเก็บเป็น "action" ในฐานข้อมูลกลาง ทุกเครื่องเล่นซ้ำด้วยกติกาเดียวกัน → ข้อมูลตรงกัน 100% และเห็นพร้อมกัน

## 1) Supabase (ฐานข้อมูล) ~5 นาที
1. สมัคร/เข้า https://supabase.com → **New project** ชื่อ `ddp-application` · Region **Southeast Asia (Singapore)** · ตั้งรหัสผ่าน DB เก็บไว้
2. เมนู **SQL Editor** → วางทั้งไฟล์ `supabase/schema.sql` → **Run**
3. เมนู **Project Settings → API** จดค่า
   - `Project URL` → ใช้เป็น `VITE_SUPABASE_URL`
   - `anon` / `publishable` key → ใช้เป็น `VITE_SUPABASE_ANON_KEY` (คีย์นี้ใส่ในเว็บได้ ปลอดภัยด้วย RLS) — **ห้ามใช้ `service_role` key**

## 2) Vercel (เว็บ) ~5 นาที
1. เข้า https://vercel.com ด้วยบัญชี GitHub → **Add New → Project** → เลือก repo `DDP-Application`
2. Framework = Vite (ตรวจอัตโนมัติ) · Build `npm test && npm run build` (ตั้งไว้ใน vercel.json แล้ว) · Output `dist`
3. ค่า Supabase อยู่ในไฟล์ `.env.production` ของ repo แล้ว (เป็นคีย์สาธารณะสำหรับเว็บ) — ถ้าเปลี่ยนโปรเจกต์ Supabase ให้แก้ไฟล์นี้หรือใส่ใน Environment Variables ของ Vercel (ค่าใน Vercel มีผลก่อน)
4. **Deploy** → ได้ลิงก์ เช่น `https://ddp-application.vercel.app` (ตั้งชื่อโดเมนเองได้ใน Settings → Domains)
5. ทุกครั้งที่ push เข้า `main` Vercel จะ build/deploy ให้อัตโนมัติ (มี Preview link ให้ทดสอบก่อนสำหรับ branch อื่น)
6. **ด่านเทสต์ก่อน deploy:** Vercel จะรันเทสต์ทั้งหมด (`npm test`) ก่อน build ทุกครั้ง ถ้าเทสต์ตกแม้ข้อเดียว deploy นั้นจะล้ม และเว็บจริงยังเป็นเวอร์ชันเดิมที่ใช้งานได้ ส่วน GitHub CI ก็รันเทสต์ + build ทุก push และทุก PR ด้วย

## 3) เปิดใช้ครั้งแรก
1. เปิดลิงก์ → เมืองว่าง → **บัญชีแรกที่สมัครจะเป็น Manager** (ล้างข้อมูลทดลองแล้ว 7 ธ.ค. 2569) → Manager อนุมัติพนักงานที่สมัครเข้ามา และแต่งตั้งหัวหน้าแผนก
2. ส่งลิงก์ให้พนักงาน → สมัครในเกม → Manager อนุมัติ
3. มือถือ: เมนูเบราว์เซอร์ → **Add to Home Screen** จะได้ไอคอนเหมือนแอป

## ตัวเลือกอื่น
- **เซิร์ฟเวอร์บริษัท (IT):** `npm run build` แล้วนำโฟลเดอร์ `dist/` ไปวางบนเว็บเซิร์ฟเวอร์ใดก็ได้ (Nginx/IIS) ยังใช้ Supabase เป็นฐานข้อมูล หรือให้ IT ติดตั้ง Supabase self-hosted
- **Claude Artifact:** build แบบไม่ใส่ env แล้ว publish — ใช้ฐานข้อมูลของ Artifact (ทุกคนต้องมีบัญชี claude.ai)
- **ทดสอบในเครื่อง:** ไม่ใส่ env หรือเติม `?local` ท้ายลิงก์ = ข้อมูลอยู่ในเบราว์เซอร์นั้นเท่านั้น

## ความปลอดภัย / ข้อควรรู้
- เกมมีระบบ login ของตัวเอง (รหัสผ่านเก็บเป็น SHA-256) เหมาะกับข้อมูลภายในทีม ไม่ควรใส่ข้อมูลลับของบริษัท
- RLS อนุญาตเว็บอ่าน/เขียนเฉพาะตารางเกม (`acts`, `snap`, `meta`) เท่านั้น
- ข้อมูลเก่ากว่า 2 ชม. ถูกพับรวมเป็น snapshot อัตโนมัติ ฐานข้อมูลจึงไม่โตเร็ว (แพ็กเกจฟรี 500 MB เพียงพอทั้ง Season)
- สำรองข้อมูล: Supabase → Database → Backups (แพ็กเกจฟรีเก็บ 7 วัน) หรือ export ตาราง `ddp_docs` เป็น CSV ทุกเดือน
