# DDP Application — HAVI Solution DDP City

**เปิดเล่น:** https://ddp-application.vercel.app (มือถือ / PC) · ฐานข้อมูล Supabase `ddp-application` (Singapore) · Deploy อัตโนมัติจาก branch `main`

เกมเมือง 3 มิติสำหรับขับเคลื่อน **DDP FY2027 (4DX: WIG · Lead Measure · Scoreboard · Weekly WIG Meeting)** ของ 4 หน่วยงาน
Solution · System Admin · Assets Control · Inventory & System — เป้ากำไร 80 ล้านบาท · Season 1 ธ.ค. 2569 – 30 ก.ย. 2570

- พนักงานบันทึก LM เองทุกวัน → ได้เหรียญ/อิฐ → ทีมสร้างเมือง ขึ้นเลเวล
- ประชุม WIG วันศุกร์ 16:00 ในลานกลาง (จอ GOOD/BAD, มอบรางวัล, พลุ, อีโมจิ)
- เล่นได้ทั้ง **มือถือและ PC** ข้อมูลกลางชุดเดียว อัปเดตสดทุกเครื่อง
- บทบาท: Manager · หัวหน้าแผนก · พนักงาน · ผู้สังเกตการณ์ (ผู้บริหาร / ทีม DDP)

## โครงสร้าง
| โฟลเดอร์ | เนื้อหา |
|---|---|
| `src/game` | กติกาเกมทั้งหมด (reducer `applyAction`, คะแนน, GOOD/BAD, เลเวล, สรุปรายเดือน) + unit tests |
| `src/data` | ที่เก็บข้อมูล: `SharedStore` (action log + snapshot), `SupabaseDb` (เซิร์ฟเวอร์จริง), `LocalStore` (ทดสอบในเครื่อง) |
| `src/three` | ฉาก 3 มิติ (React Three Fiber) |
| `src/ui` | หน้าจอ / เมนู |
| `src/audio` | เสียงประกอบและเพลง (สังเคราะห์ด้วย Web Audio ไม่มีไฟล์เพลง) |
| `supabase/schema.sql` | ตารางฐานข้อมูล + สิทธิ์ (รันครั้งเดียว) |
| `docs/` | คู่มือติดตั้ง · คู่มือใช้งาน · Checklist ทดสอบ Full loop · Spec |

## เริ่มใช้งานเร็ว (นักพัฒนา)
```bash
npm ci
npm run dev          # http://localhost:5173  (ไม่มี .env.local = โหมดข้อมูลในเครื่อง)
npm test             # unit tests
npm run build        # ได้โฟลเดอร์ dist/ สำหรับ deploy
```
ระบบจริงเริ่มจากเมืองว่าง: **บัญชีแรกที่สมัครจะเป็น Manager** · ข้อมูลตัวอย่าง (`dew` / `1234`, `nok` / `1234`) มีเฉพาะโหมดทดลอง `?local`

## Deploy ตัวเต็ม
ดู [docs/DEPLOY.md](docs/DEPLOY.md) — Supabase (ฐานข้อมูล + realtime) + Vercel (เว็บ) ใช้แพ็กเกจฟรีได้

## คู่มือ
- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — วิธีใช้งานสำหรับ Manager / หัวหน้า / พนักงาน / ผู้สังเกตการณ์
- [docs/FULL_LOOP_TEST.md](docs/FULL_LOOP_TEST.md) — Checklist ทดสอบทั้งระบบก่อนปล่อยจริง
- [docs/SPEC.md](docs/SPEC.md) — Spec และประวัติการปรับทุกเวอร์ชัน
