# HAVI Solution DDP City — Design Spec & Engineering Prompt (v2)

> สรุปภาษาไทยสำหรับคุณดิว
> - เกมสร้างเมือง 3D ชื่อ **HAVI Solution DDP City** รวม 4 แผนกไว้ในเมืองเดียว จุดเด่นบนสุดคือ **หอคอย/ป้ายเป้า 80 ล้าน** ถัดลงมาเป็น **บิลบอร์ดกลางเมือง** แสดงคะแนนแต่ละแผนกและชื่อพนักงานที่มีวินัย ด้านหน้าเป็น **ลานเวทีวันศุกร์** เข้าเกมแล้วเห็นเมืองหลักก่อน แล้วกดเข้าโซนแผนกตัวเองได้
> - เล่นได้ทั้ง PC และมือถือ มีแจ้งเตือน LM รายวัน และแจ้งเตือน LM รายสัปดาห์ก่อนประชุมวันศุกร์ 16.00 น.
> - ประชุมวันศุกร์: ทุกคนเข้าเกมมาที่ลานกลางเมือง ส่ง Emoji เชียร์/ปรบมือได้ แผนกที่อิฐเยอะซื้อพลุได้ ส่วนเสียงคุยผ่าน MS Teams โดยแชร์จอเกม
> - Manager ทั้ง 4 แผนกคือคุณดิว
> - สมัครสมาชิกเองในเกมด้วย Username/Password + ชื่อ นามสกุล ชื่อในเกม ไม่ต้องขออนุมัติ IT
> - พนักงานกด LM บนมือถือภายใน 10 วินาที ได้ **เหรียญส่วนตัว** และ **อิฐทีม** ทันที
> - อิฐทีมใช้สร้างและ**ตกแต่งโซนแผนก** เหรียญส่วนตัวใช้แต่งตัวละครและแลกของรางวัลจริงกับแผนก
> - ทุกวันศุกร์ 16.00 น. ลานเวทีขึ้นจอยักษ์สรุป LM 4 แผนก คะแนนรายบุคคล Quest จาก Manager และ**แท่นรางวัล**ผู้ชนะ
> - ข้อความภาษาอังกฤษด้านล่างคือ Prompt สำหรับนำไปใช้กับ Claude Code ได้ทันที
> - ข้อที่มีป้าย **[Ray's call]** คือสิ่งที่เรย์ตัดสินใจแทนไว้ก่อน แก้ได้ทุกข้อ

---

## 0. Role and how to use this prompt

Act as a lead game designer and full-stack engineer. Build **HAVI Solution DDP City**, a Thai-first, mobile-first 3D web game that HAVI Thailand's four departments play together throughout FY2027 to run DDP (4 Disciplines of Execution). Attach the FY2027 WIG PowerPoint and the 2024 DDP training PDF and check every WIG/LM definition against them.

Work in this order: design doc → implementation plan → build Phase 1 → test on a mid-range Android phone and a desktop → report. Do not start Phase 2 until Phase 1 is accepted.

## 1. Why this game exists (intent)

1. **Frontline staff** must *want* to do their Lead Measures every day. Every player logs their own LM in the game (decided by the owner, for participation and fun).
2. **Executives** must be able to see, at a glance, the whole organization moving toward the FY2027 profit target of **THB 80,000,000**.
3. The fun is **the team seeing its own district grow**. The city is the scoreboard.

**Non-goals (Phase 1):** free real-time walking around the whole city, voice or text chat (voice runs on MS Teams), system integrations with App WIN / WMS / SOA / PRS, native app store apps.

**Anti-goals (failure even if it works):**
- Players can farm rewards without doing real work (cosmetic taps, movement, logins earn nothing).
- The game shows business success that the verified numbers do not support.
- Logging an LM takes more than ~10 seconds or needs the 3D scene to finish loading.
- The Friday meeting runs longer than 15–20 minutes because of the game.

## 2. FY2027 business configuration (unchanged from v1)

- Profit target THB 80M · Period 1 Dec 2026 – 30 Sep 2027 · WIG meeting every Friday 16:00 Asia/Bangkok.
- Keep three separate records: **verified profit**, **department WIG results**, **player LM activity**. Game rewards never claim that a WIG or profit was achieved.

| Department / district | WIG (from → to) | Lead Measures | WIG source |
|---|---|---|---|
| **Solution Department** | Proposal delivery time 7 → 5 days, every customer | LM1 Review To-do in App WIN daily · LM2 Update projects weekly | App WIN |
| **System Admin** | WMS×SOA order-run errors 15 → 5 cases | LM1 Verify E-POD shipment interface daily · LM2 Check outstanding orders in Plan Shipment daily · LM3 Check RN goods-receipt docs before Accounting · LM4 Check Runwave when WMS≠SOA item data | Count sheet |
| **Assets Control** | Empty Loscam pallets 1,500 → 1,350 per day | LM1 Count daily; return/transfer when >1,350 · LM2 Send pallets to affiliates or Loscam Bang Na · LM3 Separate unusable pallets for repair | Stock count, PRS |
| **Inventory & System** | Stock accuracy 98.00% → 99.99% | LM1 SOA×WMS stock check daily · LM2 BMS×WMS transaction check daily | HAVI Stock Accuracy KPI |

Preload 4 WIGs and 11 LMs with their source slide. Show both action and outcome (e.g. pallet count done *and* stock still above 1,350). For Solution, show each proposal's delivery time and highlight cases over 5 days, not only the average.

## 3. The world

**City layout.** One stylized low-poly isometric city, viewed from above (tap to zoom/pan, no free walking on mobile).
- **Entry view (decided by the owner):** every session opens on the main city; the player taps their own department zone to enter it.
- **Top focal point: Profit Tower / 80M sign** (decided by the owner) — the tallest element, framed at the top of the opening shot, rises floor by floor with *verified* profit vs THB 80M. Shows "รอข้อมูลผลกำไรจริง" when no actual is entered.
- **Below it, city-centre LM Billboard** (decided by the owner) — a giant animated billboard showing each department's score (LM completion with numerator/denominator) and the names of the most disciplined players (longest streaks / highest LM completion), with a live ticker of new completions.
- **Centre-front: Friday Stage Plaza** — big screen, stage, winners' podium (§6).
- **Four districts**, one per department, each with its own landmark and look:
  - Solution → design studio / proposal tower
  - System Admin → control centre with screens
  - Assets Control → pallet yard with forklifts
  - Inventory & System → smart warehouse
- Each district has **5 levels** (bare lot → landmark). Levels are bought with **team bricks** (§5).
- **WIG weather [Ray's call]:** a district's sky/lighting reflects its latest WIG trend (clear = on track, cloudy = flat, storm = worse). This keeps the outcome visible without mixing it with the reward economy.

**Season structure [Ray's call].** 10 monthly seasons (Dec → Sep). Each season unlocks a new decoration set and a city event (e.g. Songkran in April). Buildings persist across seasons; monthly leaderboards reset.

**Art direction.** Modern stylized low-poly, soft shadows, deep navy night sky with cyan and violet accents (kept from v1), warm light on characters' faces, bold readable Thai typography (e.g. IBM Plex Sans Thai / Noto Sans Thai). Small satisfying animations: coin burst, brick flying to the district, building "pop" when upgraded.

## 4. Player experience (mobile, portrait)

**Sign up → choose department → choose avatar → choose one active LM.**
- Self-registration inside the game (decided by the owner): username + password, first name, last name, in-game display name. No company SSO. Passwords hashed; password reset by the department manager or org admin.
- **[Ray's call]** A new account joins its chosen department as *pending* until that department's manager approves it, so outsiders or duplicate accounts cannot earn rewards.
- **Avatar (decided by the owner, 2026-12-06):** chibi body, 8 hairstyles + hair colours, skin tones, eyes, mouths, mustache/beard, hats, face items, back items and suits. The preview auto-rotates and can be dragged. The player's own avatar spins in a badge on the HUD at all times, and the avatar can be changed at any time from the HUD.
- **Fun costume shop:** special items (traffic-cone hat, pallet hat, chicken hat, durian hat, sunglasses, clown nose, hero cape, angel wings, banana suit, crown, halo) are bought with **personal coins**; basic items are free.
- **Closing panels:** tapping any empty spot in the city closes whatever panel is open (in a zone view it returns to the city; in the meeting it hides/shows the summary panel).
- **LM selection (decided by the owner, 2026-12-06):** each player takes **at least 2 LMs** of their department (a department with only 1 LM takes 1); more is allowed. Each LM pays separately. The department board shows LM coverage so managers see gaps.

**Home screen (the 10-second loop).** Loads the 2D HUD first, 3D city behind it later:
```
┌──────────────────────────┐
│ 🔥 Streak 7 วัน   🪙 340  🧱 ทีม 1,280 │
│ ภารกิจวันนี้: ตรวจ E-POD ทุก Order │
│ [   ✅ ทำแล้ววันนี้   ]           │
│ Quest จาก Manager: ครบ 5 วัน +50🪙  │
│ ──── เมืองของทีม (3D) ────       │
└──────────────────────────┘
```
- Completion LM = one tap. Quantity LM = number pad in the configured unit. Weekly/event LMs follow their own due rules ("ไม่ถึงกำหนด", "ไม่มีเหตุการณ์วันนี้").
- After logging: coin + brick animation flies to the player's district; streak flame grows.
- States: recorded / pending sync / not due. Works offline and syncs once (idempotent).

**My district (department zone).** See teammates' avatars, their LM and today's status; spend team bricks (§5) and place decorations.

## 5. Rewards economy (two wallets)

Every accepted LM occurrence pays into **two wallets at once** (decided by the owner):

| Wallet | Owner | Earned from | Spent on |
|---|---|---|---|
| **🪙 Coins (personal)** | player | own LM completions, streaks, personal quests | avatar items, personal decor in own district, **real prizes from the department catalogue** |
| **🧱 Bricks (team)** | department | every member's LM completions, team quests, **weekly WIG improvement bonus** | district level-ups and **zone decorations** (fountains, trees, lights, murals, team flag, vehicles) |

Pilot values **[Ray's call, configurable]:** 1 accepted LM occurrence = 10 coins + 10 bricks; streak bonus +5 coins at 5/10/20 days; team bonus when ≥90% of the team logged all due LMs that week; WIG weekly improvement = large brick bonus set by the org admin. Daily cap: each LM pays once per due occurrence.

**Decorations.** A shop of district items in tiers (common → landmark). Who decides team purchases **[Ray's call]:** any member can propose, the department manager confirms; purchases show on the Friday stage ("ทีม Asset ซื้อน้ำพุใหม่!").

**Real prizes.** Each manager publishes a prize catalogue with coin prices and stock; redemption needs manager approval and is logged.

**Integrity.** Movement, presence and cosmetics never earn. Managers can review and reverse an entry (audit: who, old value, new value, when). A district whose LM logging is high but WIG is not moving shows that clearly on the meeting board.

## 6. Friday Stage Show (16:00, in the city-centre plaza)

**Joining (decided by the owner):** every participant opens the game (PC or phone) and taps the city-centre plaza zone to join the meeting. Their avatar appears in the plaza crowd (real-time presence, Phase 1). The host (Dew) shares the game screen in **MS Teams**; all voice happens in Teams, not in the game.

**Attendance check-in (decided by the owner):** joining the plaza records meeting attendance per player (on time if joined by 16:00 **[Ray's call: up to 16:05]**, late, absent). Attendance shows on the manager board, and on-time attendance pays a small coin + brick reward **[Ray's call: 5 coins + 5 bricks]**.

**Live reactions (decided by the owner):** during the meeting players send emoji reactions (cheer 📣, clap 👏, fire 🔥, heart ❤️) that float above their avatar and on the big screen, rate-limited to avoid spam. A department can spend **team bricks** to launch **fireworks** in its colour over the stage, with its name on the screen — a show of team pride. Reactions earn nothing; fireworks only cost bricks.

The host controls the show from a PC; phones follow the same show and hold each player's commitment form.

1. **Big screen — LM summary of all 4 departments** (completion rate with numerator/denominator, streak leaders).
2. **Individual scores** per department (rank, LM %, streak, quests done).
3. **WIG check** — each district's WIG baseline, target, latest actual, trend, source.
4. **Quests from managers** — shown as quest cards: title, condition, reward (coins/bricks/real prize), deadline. Completed quests get a stamp animation.
5. **Podium** — winners step onto the podium with confetti. **[Ray's call]:** weekly MVP per department on Fridays; at month end, one monthly champion per department (4 total) per the published rules; ties resolved by tie-break policy.
6. **DDP accountability (3 steps, from v1):** account for last week's commitment → review scoreboard and capture a lesson/issue → commit 1–2 actions for next week (owner, due date). Commitments reappear automatically next Friday. Keep LM assignment and weekly commitments as separate records.

Target running time: ≤15 minutes, with a timer on screen.

## 7. Manager & admin controls

- **Roles:** Dew is the manager of all four departments and the org admin in Phase 1; the role model still supports one manager per department later.
- Department manager: LM settings, working calendar, reminder time, scoring rules (draft/published), quests, prize catalogue, approving redemptions and team purchases, corrections.
- Org admin: roles, cross-department settings, verified profit and WIG actuals entry, reward values.
- **Reminders (decided by the owner):** daily LMs get a reminder each workday if not yet logged **[Ray's call: 15:00, configurable]**; weekly LMs get a reminder on Friday before the 16:00 meeting **[Ray's call: 13:00 and 15:30]** so everyone updates before the meeting. Only send when the LM is due and not done; respect workdays and consent; tapping opens the action. Use web push (installed PWA on Android/iOS, browser on PC) with an in-app banner fallback.
- Asia/Bangkok for work dates, contests and reminders; UTC in storage.
- Historical contest results stay reproducible after rule changes.

## 8. Technical direction

- **Stack [Ray's call]:** TypeScript, React, React Three Fiber + drei, Vite, installable PWA that works on both PC browsers and phones (decided by the owner); Postgres with auth, row-level security and realtime (e.g. Supabase). The owner confirmed no IT approval is needed for cloud hosting.
- **Performance budget:** HUD interactive < 2 s on 4G; 3D city loads progressively; ≤ ~150k triangles on mobile, instanced meshes, compressed textures (KTX2) and Draco/meshopt GLB; 30 fps on mid-range Android, 60 fps desktop; automatic 2D fallback for weak devices.
- Server-enforced: one effective completion per occurrence (double tap, retries, offline, two devices), manager scope, employee can write only their own activity, audit trail for corrections, awards, redemptions and financial entries.
- Demo data isolated from production.

## 9. Delivery phases

**Phase 1 — Pilot (one city, all 4 departments):** self sign-up with manager approval, Profit Tower + LM Billboard, plaza presence with emoji reactions and fireworks, LM reminders (web push), avatar presets, LM logging with wallets and streaks, city with 4 districts (levels + decoration shop), manager quests and prize catalogue, Friday Stage Show with podium and 3-step meeting, manager board, audit, Thai user guide.

**Phase 2:** free walking around the city, richer avatar editor, data imports from App WIN / count sheet / PRS / KPI file, seasonal events.

## 10. Acceptance scenarios (Phase 1)

1. All 4 departments, 4 WIGs and 11 LMs appear in one city; a player can activate only one LM.
2. A player logs an LM on a phone in ≤ 10 s before the 3D scene finishes loading; coins and bricks update once, even with a double tap or offline retry.
3. Bricks spent on a decoration appear in the district on a second device without reload.
4. A completed pallet count shows alongside a WIG value above 1,350; a late proposal stays visible when the average meets 5 days; missing profit shows "รอข้อมูลผลกำไรจริง".
5. (v0.26.5, Dew 18 Dec) Quests are removed. Nobody creates quests or special events in the game, not even the Manager. Special events (activities that encourage play) are designed case by case by Dew with อีวี่ and only อีวี่ adds them, in code (src/game/events.ts). Each shows on the board (category กิจกรรมพิเศษ, never in the meeting) with rules from its start day to its end day; length is set per event. The Manager gets a reminder when no event for more than 2 months (60 days) or engagement drops significantly (7-day avg −10 pts or below 60%).
6. Two players on a PC and a phone join the plaza and see each other's avatars; an emoji reaction from one appears on the other within ~1 s; a department buys fireworks with bricks and both screens show them once.
7. A player who joins the plaza before 16:05 is recorded as on time and rewarded once; one who never joins is recorded absent.
8. A weekly LM still open on Friday triggers one reminder before 16:00; a logged one triggers none.
9. Friday Stage Show shows LM summary, individual scores, quests and the podium; a commitment made this Friday reappears next Friday.
10. Monthly close twice → one finalized champion per department; later rule changes keep history.
11. A coin prize redemption needs manager approval and leaves an audit record.

## 11. Decisions still open (draft until confirmed)

| Area | Question |
|---|---|
| Launch | Pilot start date and which team pilots first |
| Prizes | Monthly prize budget per department and catalogue items |
| Reward values | Coin/brick amounts, streak rules, WIG bonus size |
| WIG definitions | Proposal start/stop & business days; definition of one error case; pallet cut-off time; stock accuracy formula (carried over from v1) |
| Scoring | Absences, late joiners, LM changes, tie-breaks |

## 12. Update 2026-12-06 (feedback round 2, built in prototype v0.3)

**Scoring (pilot defaults proposed by Ray, awaiting Dew's confirmation).** Points = personal coins earned.
| Source | Points |
|---|---|
| Daily LM | 10 per LM per day |
| Every 5 consecutive workdays with a daily LM | +20 |
| Weekly LM logged before Friday 16:00 / after | 15 / 10 |
| Every 4 consecutive weeks with the weekly LM | +30 |
| Meeting: early (before 15:55) / on time (to 16:05) / late | 15 / 10 / 3 (+5 team bricks unless late) |
| Attended every Friday meeting of the month | +50 |
| Reaction during the meeting | +1 each, max 10 per meeting |
| Weekly #1 player in each department (at "close week") | +50 |
| Department with the highest average points per member that week | +100 team bricks |

- **Department score = average points per member** (fair across departments of different size).
- **Zone level multiplies every LM reward for that team:** Lv1 ×1.0, Lv2 ×1.1, Lv3 ×1.2, Lv4 ×1.35, Lv5 ×1.5 — the team chooses between upgrading (more points) and decorating (looks).
- **Meeting host (decided by Dew):** the Manager sets a meeting host for each round; the host sets the department order and reveals one department at a time on the stage screen for everyone; the host can mark issues presented/resolved and close the week.
- **Board page:** tapping the city billboard opens a full-screen board — overview of all 4 departments (average points/member, LM %, WIG, 10-workday continuity strip, per-LM coverage) and an individual leaderboard (points, daily streak, weekly streak, meetings attended).
- **Issue log:** players record a problem + proposed fix; the zone shows a ⚠️ marker until resolved; issues are presented in the meeting and kept as records.
- **City surroundings:** sketch-style wireframe skyline, trees and cranes around the districts.

## 13. ฉาก ท้องฟ้า และฤดูกาล (Round 3, v0.4 — 2026-12-06)
- ตึกโครงลวด เครน และภูเขาย้ายไปเป็นฉากหลัง (ไกลหลังหอกำไร) ไม่บังการซูมเข้าแต่ละโซน ต้นไม้อยู่เฉพาะด้านหลังและด้านข้างไกล
- เมฆลอยเคลื่อนช้า ๆ (หน้าฝนเมฆมากขึ้นและสีเทา)
- เวลาไทย (Asia/Bangkok): 06:00–18:00 กลางวัน (ดวงอาทิตย์ ฟ้าสว่าง), 18:01–05:59 กลางคืน (ดวงจันทร์ ดาว ไฟเมือง)
- ฤดูกาล: หน้าหนาว ม.ค.–ก.พ. และ พ.ย.–ธ.ค. มีหิมะตก ยอดเขาขาว ต้นไม้ปกหิมะ; หน้าร้อน มี.ค.–มิ.ย. แดดจัด ฟ้าอุ่น; หน้าฝน ก.ค.–ต.ค. ฝนตก เมฆครึ้ม ฟ้าแลบตอนกลางคืน
- แถบเป้ากำไรแสดงชิปสภาพอากาศ (☀️/🌙 + ฤดู); เมนู → "ดูตัวอย่างฤดูกาลและเวลา" ให้ลองดูแต่ละแบบได้ (เฉพาะเครื่องตัวเอง)

## 14. ป้ายชื่อ ของตกแต่ง เทศกาล และเลเวล (Round 4–5, v0.4.1–v0.5 — 2026-12-06)
- ตัวละครทุกตัวมีป้าย "Lv + ชื่อในเกม" เหนือหัว (ของตัวเองเป็นป้ายทองมี ⭐); แท่นรางวัลมีป้ายอันดับ 1/2/3 ด้านหน้า
- ของตกแต่งโซน 18 แบบ ปลดล็อกตามเลเวลเขต (อัปด้วยอิฐทีม): Lv1 ดอกไม้ ต้นไม้ ม้านั่ง เสาไฟ ธง · Lv2 กองพาเลท ซุ้มกาแฟ โฟล์คลิฟท์ · Lv3 ซุ้มดอกไม้ ป้ายนีออน น้ำพุ โซลาร์ · Lv4 ลานโดรน รถบรรทุก HAVI รูปปั้นแชมป์ · Lv5 บอลลูน ถ้วยทองยักษ์ ชิงช้าสวรรค์ (ร้านแสดงของที่ยังล็อกพร้อม "🔒 ปลดล็อก LvX")
- เทศกาลที่ลานกลาง: คริสต์มาส 1 ธ.ค.–6 ม.ค. ต้นคริสต์มาสใหญ่ (ไฟกะพริบ ลูกบอล ดาวหมุน) ตุ๊กตาหิมะ กล่องของขวัญ; โครงรองรับสงกรานต์ 10–17 เม.ย. (ยังไม่มีของตกแต่ง)
- Easter egg: ซานต้าขี่เลื่อนบินผ่านฟ้าทุก 45 วินาที กดโดนได้อิฐฟรี 20 ก้อนเข้าทีม วันละ 1 ครั้งต่อคน
- เลเวลตัวละคร: EXP = คะแนนที่ได้สะสมทั้งหมด (ไม่ลดเมื่อใช้จ่าย) + 20 EXP ต่อวันที่ทำ LM รายวันครบ; Lv ถัดไปใช้ 100, 150, 200 … EXP
- ระดับทีม (แยกจากเลเวลเขต): EXP จากอันดับบนบอร์ดกลางของแต่ละสัปดาห์ที่ปิดแล้ว (ที่ 1/2/3/4 = 100/60/40/20) + ความพร้อมเพรียงในการประชุม (ครบ 100% = 80, +20 ถ้าไม่มีใครสาย; ≥80% = 40; ≥50% = 10); 200 EXP ต่อเลเวล

## 15. Manager บนเวที ตำแหน่งยืน และทีมช่วยกัน (Round 6, v0.6 — 2026-12-06)
- Manager ยืนบนเวทีลานประชุมเสมอ (ข้างไมค์ ซ้ายแท่นรางวัล); ผู้ดำเนินการประชุมของรอบขึ้นเวทีด้านขวาเมื่อเข้าประชุม; คนอื่นยืนแถวหน้าเวที
- ของตกแต่งในโซนใช้ช่องวางที่กำหนด ไม่ทับอาคารและแถวยืนของทีม: ของเล็กอยู่ด้านข้าง/หลังบนลานโซน ของใหญ่ (ชิงช้าสวรรค์ บอลลูน รถบรรทุก ถ้วย รูปปั้น โดรน) อยู่ด้านนอกฝั่งไกลจากกลางเมือง; ต้นคริสต์มาส/ตุ๊กตาหิมะ อยู่ข้างเวที ไม่ทับแถวคน
- ระดับทีมปลดล็อกรางวัลทั้งทีม: Lv1 ป้ายระดับทีม · Lv2 ฉายาทีม (ทีมสามัคคี) · Lv3 ธงทีมบนหอกำไร · Lv4 วงแสงรอบโซน · Lv5 มงกุฎทองเหนือโซน (ฉายา: เริ่มต้น/สามัคคี/พร้อมเพรียง/แกร่ง/ตำนาน)
- ทีมช่วยกัน: ปุ่ม 🔔 สะกิดเพื่อนร่วมทีมที่ยังทำ LM รายวันไม่ครบ (วันละครั้งต่อคน) เพื่อนเห็นแถบแจ้งเตือนในการ์ดภารกิจ ถ้าเพื่อนทำครบวันนั้น ผู้สะกิดได้ +5 เหรียญ

## 16. พิธีมอบรางวัลบนเวที (Round 7, v0.7 — 2026-12-06)
- เหตุผลจาก Dew: ให้ทุกคนเห็นว่าหัวหน้ามาร่วมประชุมทุกครั้ง และให้ Manager เป็นคนมอบรางวัลบนเวที
- ระหว่างประชุม แท็บ Quest มีปุ่ม "🏅 มอบบนเวที" (เฉพาะ Manager) เลือกผู้รับ (คนที่อยู่ในประชุมขึ้นก่อน มี 🎤)
- เมื่อมอบ: ผู้รับขึ้นยืนบนเวทีข้าง Manager มีวงแสงและสปอตไลต์ ป้ายประกาศ "🏅 Manager มอบรางวัลให้ …" + ชื่อ Quest และพลุทอง 4 ลูก ประมาณ 7 วินาที ทุกคนในลานเห็นพร้อมกัน; ผู้รับได้เหรียญ/อิฐตาม Quest
- ป้ายชื่อ Manager แสดง 👑 แทนเลเวล

## 17. v0.8 (6 ธ.ค. 2569) — Scoreboard Good/Bad, เลเวล 15/10, บ้านจริง + Grid, ไฟกลางคืน, Daily list, ประกาศรายเดือน
1. **ผู้ดำเนินรายการ**: Manager เลือกครั้งเดียวเป็นค่า Default ใช้ทุกการประชุมจนกว่าจะเปลี่ยน
2. **จอหน้าเวที** ยกสูงบนเสา (ขอบล่าง ~3 ม.) คนบนเวทีไม่บัง แสดง DDP Scoreboard แบบบอร์ดจริง: ตราประทับ 👍 GOOD / 👎 BAD
   - คนหนึ่งวัน = GOOD เมื่อทำ LM รายวันที่เลือกครบ, BAD เมื่อพลาด · แผนก = GOOD เมื่อไม่มีใครพลาดเลย (มีเคสพลาด = BAD)
   - มุมมอง: ภาพรวม 4 แผนก × จ.–ศ. หรือรายคนของแผนก, เลือกสัปดาห์ ◀▶ (ผู้ดำเนินรายการ/Manager คุม, ค่าอัตโนมัติ = แผนกที่กำลังนำเสนอ)
   - ป้ายด้านบน = สรุปตลอดกิจกรรม (1 ธ.ค. 69 → วันนี้): 👍/👎 ต่อแผนก, % GOOD, เลเวลทีม, กำไรเทียบ 80M
3. **เลเวล**: ตัวละคร 15 Lv (ปลดชุดทีละขั้น Lv1–15, EXP รวมเต็ม 11,000) · ทีม 10 Lv (EXP 13,500, ใช้ค่าเฉลี่ยต่อคนเพื่อความยุติธรรมทุกขนาดทีม) ปรับให้ทีมที่วินัยดีถึง Lv สุดท้ายราว ส.ค. 70 · เลเวลโซน = เลเวลทีม (เลิกใช้อิฐอัปเกรด อิฐใช้ซื้อของแต่ง)
   - บ้านทีม: ผนัง ประตู หน้าต่างมีกรอบ ไฟหน้าต่างติดตอนกลางคืน, Lv2 ปล่องไฟ, Lv3 ระเบียง, Lv4 2 ชั้น, Lv5 กันสาด + พื้นที่ 11×11, Lv6 ป้ายบนหลังคา, Lv7 ปีกอาคารที่ 2 / 3 ชั้น, Lv8 โซลาร์ + วงแสง, Lv9 13×13, Lv10 4 ชั้น ขอบทอง มงกุฎ
   - พื้นโซนเป็น Grid: ของแต่งวางเองได้ (ปุ่ม ↔️ ย้าย → แตะช่องเขียว) ห้ามทับบ้าน ทางเดิน ที่ยืนของทีม และมุมเสาไฟ · ของใหญ่ 2×2 ช่อง · ของแต่ง 21 ชิ้นปลดตามเลเวลทีม
4. **กลางคืน**: เสาไฟ 4 มุมทุกโซน + ลานประชุมมีเสาไฟ และสปอตไลท์ 2 เสาส่องเวที (มีลำแสง)
5. **อยู่ในเกม ≥15 นาที/วัน** (นับเฉพาะตอนเปิดหน้าจอ) +15🪙 +5🧱 + EXP → เข้าคะแนนทีม
6. **Manager** ใส่ชุดได้ทุกชุดไม่ต้องซื้อ
7. **คู่มือกติกา** (เมนู/📖) + **ภารกิจประจำวัน**: ทำ LM ของตัวเอง (หัวหน้าแผนกที่ Manager แต่งตั้ง กำหนดจำนวน LM ขั้นต่ำได้), เปิดอ่านบอร์ด +2🪙, คำถามประจำวัน 1 ข้อ (ถูก +5🪙 +2🧱), อยู่ในเกม 15 นาที
8. **ประกาศรางวัลประจำเดือน**: Manager พิมพ์เอง (ระบบแนะนำผู้ชนะ) ระบบเตือน Manager ตั้งแต่วันที่ 24 ถึงวันที่ 7 · คะแนนพิเศษจาก Manager · ป้ายประกาศ 3D ที่ลาน + แจ้งทุกคนในเกม
   - **กิจกรรมพิเศษเดือนละครั้ง**: หา "น้องพาเลททอง" ที่ซ่อนในเมือง (มีคำใบ้) หรือ ตอบคำถาม DDP 5 ข้อ · รางวัลตาม Manager กำหนด

### 17.1 (7 ธ.ค. 2569) เคสที่ทำให้แผนกเป็น BAD — คุณดิวยืนยัน "ทั้ง 2 อย่าง"
- แผนกได้ 👎 BAD ในวันนั้น ถ้า (ก) มีสมาชิกทำ LM รายวันไม่ครบ หรือ (ข) มี **เคสงานจริง** เช่น Run Order error ที่บันทึกไว้
- สมาชิกของแผนกหรือ Manager กดบันทึกเคสในหน้าโซนทีม (📌 บันทึกเคสงาน: วันที่ จำนวน รายละเอียด) แก้หรือล้างเป็น 0 ได้
- จอหน้าเวที: ช่องที่มีเคสงานจะมีจุดแดงบอกจำนวน, คอลัมน์ "เคสรวม" = คนพลาด LM + เคสงาน, มุมมองรายคนมีแถว "📌 เคสงาน" เพิ่ม
- (7 ธ.ค.) คุณดิวยืนยัน: พนักงานบันทึกเคสเองได้ และเห็นด้วยให้มีคะแนนจูงใจไม่ให้ซ่อนเคส → บันทึกเคสต้องใส่ "แนวทางแก้" ได้ +5🪙 ครั้งแรกต่อคนต่อวันของเคส (ล้างแล้วบันทึกใหม่ไม่ได้ซ้ำ) ไม่มีการลงโทษคนบันทึก · เพิ่มในคู่มือกติกาแล้ว

## 18. v0.9 (7 ธ.ค. 2569) — จอใหญ่ Good/Bad, ป้ายสรุป 4 KPI, เข้ากะ, ศูนย์ประกาศ Sci-fi, สรุปรายเดือน
1. แตะจอ Good/Bad หน้าเวที → เปิดบอร์ดเต็มจอแท็บ 👍👎 Good/Bad (เลือกสัปดาห์ ◀▶ + ภาพรวม/รายคนเอง ไม่กระทบจอในประชุม)
2. ป้ายสรุปตลอดกิจกรรมบนจอ: ต่อแผนก 👥 % เข้าประชุม · ✅ % ทำ LM (รายวัน+รายสัปดาห์) · 🎯 % ความคืบหน้า WIG สู่เป้า · 👍/👎 จำนวนวัน · แตะ → แท็บสรุปรายเดือน
3. เข้ากะช่วงประชุม: หัวหน้าแผนก/Manager แจ้งในหน้าโซนทีม ภายในวันประชุม (ศุกร์) → สถานะ "shift" นับว่าเข้าประชุม (+10🪙 +5🧱, EXP เท่าตรงเวลา, นับในโบนัสครบเดือน) ยกเลิกได้ (คืนคะแนน) · ตัวละครไปยืนที่ "มุมคลัง HAVI" (โกดัง + โลโก้ HAVI) ข้างลาน ไม่อยู่ในโซนทีม
4. ศูนย์ประกาศ Sci-fi: บอร์ดโฮโลแกรมที่ลาน (แตะเปิด) รวม รางวัลประจำเดือน · กิจกรรมพิเศษ · ประกาศทั่วไป (Manager โพสต์ได้) · การ์ดย่อกดขยายอ่าน · ❗ หมุนรอบบอร์ด + แถบแจ้งเตือน จนกว่าจะอ่านครบ "ทุกวัน" · อ่านครบในวันนั้น +3🪙 (ภารกิจประจำวันข้อใหม่)
5. บอร์ด → แท็บ 📅 สรุปรายเดือน: เลือกเดือน (ธ.ค. 69 – ก.ย. 70) หรือตลอดกิจกรรม · การ์ด 4 แผนก + ตารางรายคน: เข้าประชุม x/y (🏭 เข้ากะ), % · LM ทำ/ต้องทำ, % · วัน GOOD/BAD
6. คู่มือมีหมวด "กติกา GOOD/BAD" + เข้ากะ + บอร์ดประกาศ · คำถามพิเศษรายเดือนถามกฎ GOOD/BAD 2 ข้อทุกเดือน (คำถามประจำวันสุ่มกฎด้วย)
- (7 ธ.ค. v0.9.1) คลัง HAVI ย้ายเป็นโซนของตัวเอง (พื้นแดง กริด เสาไฟ 4 มุม) อยู่หน้าบ้านทีม Inventory & System ขยับตามขนาดโซน Inventory · บอร์ดประกาศเปลี่ยนจาก ❗ หมุน เป็นป้ายตัวเลข "❗ ยังไม่อ่าน N ประกาศ" ลอยเหนือบอร์ด · กล้องภาพรวมถอยออกให้เห็นโซนคลัง
- (7 ธ.ค. v0.9.2) ขยับโซนคลัง HAVI ห่างจากหน้าโซน Inventory เพิ่ม (เว้นทางเดินกว้าง ~4.5 ช่อง) เพื่อไม่ให้บังกัน · กล้องภาพรวมถอยออกอีกเล็กน้อย

## 19. v0.10 – ข้อมูลกลาง มือถือ = PC 100% (2026-12-07)
- สาเหตุเดิม: ข้อมูลเก็บใน localStorage ของแต่ละเครื่อง/เบราว์เซอร์ จึงไม่ตรงกัน
- ใหม่: ใช้ฐานข้อมูลกลางของ Artifact (capability `db` + `user`) ทุกการกระทำเป็นเอกสารใน `acts` (id = เวลา+เครื่อง) ทุกเครื่องเล่นซ้ำ snapshot + actions ด้วย reducer เดียวกัน ข้อมูลภาพรวมจึงเหมือนกันทุกเครื่องและอัปเดตสด
- Snapshot แบ่งชิ้น `snap/head` + `snap/p<i>`; actions เก่ากว่า 2 ชม. (≥150 รายการ) ถูกพับเข้า snapshot อัตโนมัติ (lease `meta/lock`)
- ส่วนตัวต่อเครื่อง: การล็อกอิน (session), พรีวิวฤดู/เวลา/เลเวลบ้าน, โหมดซ้อมวันศุกร์ (เห็นเฉพาะ Manager ในโหมดข้อมูลกลาง)
- หน้าโหลดรอข้อมูลกลางก่อนเข้าเมือง; ป้ายเตือนเมื่อออฟไลน์/ดูได้อย่างเดียว; รีเซ็ตโดย Manager มีผลทุกเครื่อง
- สิทธิ์: ผู้ที่ได้รับแชร์ระดับแก้ไข/Contributor ขึ้นไปบันทึกได้ ระดับ Viewer ดูอย่างเดียว
- v0.10.1: หอนาฬิกาหลังเมือง (ซ้ายของตึก 80M) แสดงวัน วันที่ (พ.ศ.) และเวลาไทย GMT+7 อัปเดตทุกนาที; ถ้าเปิดโหมดซ้อมจะขึ้น "เวลาจำลอง" สีแดง
- พรีวิวฤดู/เวลา/เลเวลบ้าน/ซ้อมวันศุกร์ เก็บเฉพาะรอบที่เปิดอยู่ (ปิดแล้วกลับเป็นเวลาจริง) และป้ายฤดูขึ้น "👁 พรีวิว" ขณะพรีวิว — แก้ปัญหามือถือค้างเป็นกลางคืน
- v0.10.2: ชื่อแผนกบนบอร์ด GOOD/BAD ย่อขนาดเท่ากันทุกแถวอัตโนมัติ ไม่ทับช่องผล LM
- v0.10.3 (Dew 2026-12-07): จำนวนคนจริง Asset 6, Inventory & System 6, System Admin 12, Solution 5 (รวมหัวหน้า) + Observer 5 → ลานกลางยืนเป็นแถวโค้งตามวงลาน รองรับ 44 คนในวง (เกินกว่านั้นต่อแถวออกนอกวง); โซนแผนกยืน 3 แถว × 5 = 15 คน; คลัง HAVI แสดงคนเข้ากะได้ 12 คน; ถ้าคนในลานเกิน 14 คน ซ่อนป้ายชื่อคนอื่น เหลือป้ายชื่อตัวเอง
- v0.10.4 (Dew 2026-12-07): บทบาท "ผู้สังเกตการณ์" (ผู้บริหาร / ทีม DDP) เลือกตอนสมัคร ไม่ต้องเลือกแผนก รอ Manager อนุมัติตาม Flow ปกติ; ดูได้ทุกอย่าง เข้าประชุม กดอีโมจิ แต่งตัวได้; ไม่ทำ LM ไม่ใช้อิฐ ไม่นับคะแนน/GOOD-BAD/การเข้าประชุมของแผนก; เมนูล่างมีปุ่ม "บอร์ด" แทน "โซนทีม"; ป้ายชื่อ 👁 สีเทาในลาน; สมัครเป็น Manager ซ้ำไม่ได้ (บัญชี Manager มีได้บัญชีแรกเท่านั้น); แถวสุดท้ายในลานจัดกึ่งกลาง
- v0.10.5 (Dew 2026-12-07): เสียง (สังเคราะห์ด้วย Web Audio ทั้งหมด ไม่ใช้ไฟล์/เพลงลิขสิทธิ์) — เพลงพื้นหลังเลือกได้ในเมนู: อัตโนมัติ (ธ.ค. = คริสต์มาส, เดือนอื่น Sci-fi), Sci-fi pad เบาๆ, เพลงคริสต์มาส (Jingle Bells + We Wish You a Merry Christmas ซึ่งเป็นเพลงสาธารณะ แบบกล่องดนตรี + กระดิ่งเลื่อน), ปิด; ปรับความดังได้ (ค่าเริ่ม 35%); เปิด/ปิดเสียงประกอบ. เสียงประกอบ: กดปุ่ม, สำเร็จ, เหรียญเพิ่ม, แจ้งเตือน, เปิดศูนย์ประกาศ, เข้าประชุม, พลุ, และแตรฉลองตอนมอบ/รับรางวัลบนเวที (ทุกคนในประชุมได้ยิน). เพลงหยุดเมื่อสลับแอป; ตั้งค่าเสียงเก็บเฉพาะเครื่อง

## §20 v0.11 — Mobile usability + decoration mode (2026-12-07, Dew)
- Mission card (ภารกิจวันนี้ + ภารกิจประจำวัน) can be folded to a one-line pill ("▼ ย่อ" / "▲ ขยาย"); choice remembered per device.
- Decoration mode (PC + mobile), entered from the zone panel "🎨 เข้าโหมดตกแต่ง": hides HUD, people, labels; shows only the zone floor, a top bar (team bricks, ✅ เสร็จ) and a tray with 🛒 items the team level unlocks (dimmed if not enough bricks) and 📦 team storage.
- Tap an item on the floor → ↔️ ย้าย / 📦 เก็บ (to storage) / 💰 ขายคืน (two-tap confirm; refunds exactly the bricks paid). Buying goes straight to placement; a full zone sends the purchase to storage.
- v0.11.1 (Dew): decorating is not the main point, so sell-back stays at full price (change freely). The mission card folds by itself once all chosen LMs are done; tap the pill to open it again.

## §21 v0.12 — Dept heads own their LMs, Manager approves (2026-12-07, Dew)
- Every LM is played DAILY by everyone, even if the real work is weekly/on-event (fairness). Real cadence shown as a note (e.g. "งานจริงรายสัปดาห์", "เมื่อมีงาน · วันที่ไม่มีให้กรอก 0").
- Only the dept head appointed by the Manager can request to add / edit / remove a dept LM (with a reason). Manager approves or rejects (optional note). Every request is kept as a dated log (requested at, decided at, by whom, before/after).
- Approved changes apply immediately and are pinned on the news board until the next Friday 16:00 WIG meeting. A removed LM is dropped from members' chosen LMs; history still resolves.
- Head page in own zone (👔 หน้าหัวหน้า): KPIs (members done today, week % avg, last meeting attendance), member monitor table (today per LM, week %, streak, last meeting status, last LM time), dept LM list with edit/remove/add requests, request history.
- Manager page: dept overview cards (done today, week %, pending requests, head assignment, 👥 ดูทีม opens that dept's head page) + LM request approval list; banner alerts Manager when requests are pending.
- Players still choose which LMs they take ("เลือก LM"), with the head-set minimum.
- v0.12.1 (Dew): dept head (or Manager) sets each member's LMs from what the member picked (🎯 in the head page); afterwards the member can't change them (🔒), every assignment is logged. Departments are ranked by LM completion % (done ÷ members × their LMs × workdays) for the week/month — on the board, weekly rank XP, close-week bonus and the Manager's monthly team suggestion — so team size and LM count never decide the rank. Personal coins are still 10 per LM per day (open question to Dew: normalize to 20/day per person?).
- v0.12.2 (Dew reversed the "all daily" rule): LMs keep their real cadence again — daily (every workday), weekly (once, before Fri 16:00, original 15/10 coins), event (extra, never expected). The head's LM request form sets the cadence (daily/weekly). Fairness comes from the % rule, used for every player and team: done ÷ expected, where daily LM = expected every workday and weekly LM = expected once a week, counted on Friday. Head page per-member % and team ranking use the same rule.
- v0.12.3 (Dew agreed): equal LM pay — a full week of one's own LMs = 100 coins / 100 bricks (× team-level multiplier) whatever the number or mix: per tick = 10 × 10 ÷ (5 × daily LMs + weekly LMs); so 2 daily LMs → 10 each, 4 → 5 each, 1 daily + 1 weekly → ~17 each; weekly after Fri 16:00 pays 2/3. Event LMs keep 10 per day logged. Player/team Lv EXP was already normalized per full LM set, so the season curve (max ~Aug 2027 for disciplined players/teams) is unchanged.

## §22 v0.13 — Real start (2026-12-07, Dew)
- Live data cleared (new empty base snapshot). The real release starts from an empty city: the first account that signs up becomes Manager (approved at once); everyone else signs up and waits for Manager approval. Demo seed (dew/1234 …) only in preview mode `?local`.
- Monthly-award reminder never asks for months before the season (Dec 2026).
- Pilot test with the team starts 8 Dec 2026.

## 23. v0.14 — Manager HQ (Dew approved 2026-12-07)
- Manager is shown only while actually in the game (presence: seen within 150 s; ping every 60 s while the tab is visible). On stage only when in the meeting and online; otherwise stands at the HQ door.
- Manager HQ: modern white lighthouse on a gold-neon hex deck, cyan/violet light bands, holographic ring, 3 AI robots (crate, tablet, scanner) and server pods, in the tree area left of Assets (clear of all zones).
- Online: lantern lit, rotating beams over the city, blinking antenna, sign "🟢 {name} อยู่ในเมือง". Offline: dim, no beams, "⚪ Manager ออฟไลน์".
- Tap the tower or the 👑 HQ pill (city view) to zoom in; in HQ view banners hide and the mission card shows as a small pill (tap → back to city, expanded).
- v0.14.1 (Dew): every emoji reaction rises above the sender's own position — Manager/host on stage, award recipient, or their crowd spot.
- v0.14.2 (Dew, 2026-12-08): tapping "ออกจากระบบ" marks the user offline at once (HQ lights off immediately for the Manager) and removes them from the meeting; closing/hiding the app still goes offline after ~2.5 min.
- v0.15 (Dew, 2026-12-09): every approved staff member with no LMs gets their department's full LM set automatically (matches WIG_DDP HAVI FY2027 slides: Solution 2, System Admin 4, Assets Control 3, Inventory & System 2). A newly approved LM is added to every member of that department. Heads can still adjust per person; the Manager plays no LMs.
- v0.16 (Dew, 2026-12-09): Manager "👥 จัดการผู้ใช้" — move staff to another department (gets the new dept's full LM set; past LM logs/bricks stay with the old dept; loses head role of the old dept) and switch staff ↔ observer; every change is logged (userLog). Login page "🔑 ลืมรหัสผ่าน": username + first/last name (must match sign-up) + new password typed twice, no old password; the Manager confirms in "🔑 คำขอตั้งรหัสผ่านใหม่" (banner alerts the Manager) before the new password works; the old one keeps working meanwhile. The Manager's own account has no one to confirm it, so the Manager should keep their password safe.
- v0.16.1 (2026-12-09, Patty's 15-min case): live data showed Patty's game was on screen only ~8 min (09:39–09:45 and 10:38 BKK+0 UTC); the 52-min gap had no signal (screen off / app in background), so no reward was correct. Improvement: on-screen seconds now add up across short visits on the same device (no loss when reopening); time with the screen off or app in background still does not count.
- v0.16.2 (2026-12-09 bug): Manager's "ผลจริง" form saved "20,100,000" as nothing (commas made it not-a-number). Inputs now accept commas/spaces/฿/%; anything else shows an error instead of saving silently.
- v0.16.3 (Dew, 2026-12-09): Manager HQ ground lights — six street lamps round the deck (lit at night like other zones) and eight cyan uplights at the tower foot (brighter when the Manager is online).
- v0.17 (Dew, 2026-12-11): notices have 4 categories — 🏆 ประกาศรางวัล DDP (gold), 🛠️ อัปเดตในเกม (cyan), 🎯 กิจกรรมพิเศษ (violet), 📢 ประกาศจากแผนก (green). Manager and appointed dept heads can post any category; the poster's name (👑 Manager / 👔 head + dept) shows on every notice. Poster picks 1–30 days; after that it moves to the "🗄️ ประกาศเก่า" tab (no read-bonus there). News center has current/old tabs and category filter chips. LM-change notices file under อัปเดตในเกม.
- v0.17.1 (Dew bug 2026-12-12): Manager reward number boxes (monthly award, special activity, quest) can be cleared fully; no stuck 0 / '0100'; empty counts as 0 on save.
- v0.18 (Dew, 2026-12-12): launch gift — staff with any in-game day/LM/reward before 14 Dec 2026 who are in the game on Mon 14 Dec 08:00–18:00 BKK get a popup on entry: +5 player Lv (bonus EXP, excluded from team EXP), +400 coins (excluded from rankings), and their team +400 bricks once (first claimer). Built-in invitation notice (🏆 award category) shows from 12 Dec until 14 Dec 18:00.
- v0.18.1 (Dew, 2026-12-12): Manager-only '📈 ความสนใจในเกม' dashboard — % of staff active today (opened game or logged LM), 7-day average vs previous 7 days, % daily LMs complete, % 15-min, 14-day bar chart, per-dept % today; alert to launch an activity when the 7-day avg drops ≥10 points or is under 60%. Launch-gift invitation is now a real 7-day notice (built-in one removed).

## 24. v0.19 — Big rebalance, costumes, decorations, pets (Dew approved 2026-12-12)
- Player Lv stays 15; cumulative EXP max 5,400 (curve pow 1.35) so doing every daily task (~340 EXP/week) reaches Lv15 in ~16 weeks; less active players progress by their own activity.
- Team Lv 1–50 (Dew answers): members donate personal coins to a team fund; only the dept head (Manager as backup) spends it to level up; cost per step 80 + 5×(Lv−1) (≈9,800 total ⇒ Lv50 in ~5 months if everyone donates ~30%). Fund keeps accruing after Lv50 for a future zone/city (Dew's reason for 5 months: add new zones later so the game stays fresh).
- Fairness (Dew): team benefit follows diligence, never headcount. Donations and every brick a member earns are multiplied by (average team size ÷ own team size), using approved staff counts at that moment; Manager team awards and gifts are not scaled.
- Team stage = ceil(Lv/5) (1–10) drives house floors, zone size and stage perks; LM coin multiplier +1%/team level (×1.49 at Lv50). Old XP-based team levels are retired (all teams were Lv1).
- 35 costumes (20 old + 15 new): new slot 'hand' (coffee, scanner, radio, tablet, briefcase, DDP trophy), work outfits (HAVI polo, hi-vis vest, cold-room jacket, maintenance overall, business suit, drone pilot, DDP leather jacket), headset, gold champion cape. Whole wardrobe ≈3,770 coins ≈ coins earned by Lv15 incl. launch gift; max price 250. Avatars gain neck, arms, hands and shoes; outfits recolour torso, sleeves and trousers.
- Face: 10 categories — face shape (4), skin (7), hair (8) + colours (10), eyes (6), brows (5), nose (4), mouth (6), facial hair (5), glasses via face items.
- 35 zone decorations (21 old remapped to Lv 1/5/10…/45 + 14 new logistics items up to the Lv50 WIG 80M monument); price = 40 + 20×unlock Lv (×1.4 for 2×2). Any member buys with team bricks; full-price sell-back unchanged.
- Pets at character Lv15: dog, cat, bird, robot, flying ship, drone; first pick free, each change 150 coins; pet stands beside its owner everywhere (zone, plaza, stage).
- Online: green pulsing dot beside the name tag (and in member lists) while that person had the game open within 150 s — same for everyone incl. the Manager.

## 25. v0.20 — More items, trees, chat, meeting window, weekly top 3 (Dew approved 2026-12-13)
- 30 new personal items (hat 7, face 5, back 5, suit 6, hand 7; Lv1–15, 0–250 coins) → 65 total.
- 30 new team decorations (all tiers, 12 big 2×2) + 13 tree decorations with distinct shapes (ids t_*, Lv1–47; t_bodhi 2×2) → 78 total. Price = round10((40+20L) × 1.4 if 2×2).
- City trees: pines (snow in cool season), round shade trees, flowering (golden shower / pink trumpet, glow at night), swaying palms, bushes.
- City chat: everyone sees it; free text ≤60 chars, 8 quick phrases, 40-emoji picker; bubble over the sender's head 8 s; history of last 50; 3 s gap per person; Manager can delete; observers can chat; 💬 dock button with unread count.
- Meeting plaza: only the Manager or the appointed host opens/closes it (staff see 🔒 before); Manager can always enter. Reason (Dew): stop people waiting in the plaza all the time. Attendance timed from opening: ≤5 min early (15), ≤10 on time (10), later late (3); shift = attended. Closing sends everyone but the Manager back to the city.
- Weekly round (all departments together): main = LM% × 70 + meeting 30 (late 15); bonus breaks ties = speed 4 (share of LMs done before noon) + play 3 (days with 15 min in game) + donation 3 (100 coins = full); then earliest last LM. Exactly one person per place. Closing the meeting stores the round, pays 50/30/20 coins, gives the best-LM% department its weekly bricks, and restarts scores from zero. City podium shows this ranking.
- Employee of the month: most top-3 places in the month (1st 3, 2nd 2, 3rd 1; tie → more 1st places); Board tab "🏆 ท็อป 3 ประจำสัปดาห์"; suggested winner in the Manager's monthly award.

## §26 v0.20.1 — Whole-number display of team bricks and fund (Dew, 2026-12-13)
- Dew asked whether bricks/coins with decimals could always round up. Impact check: coins are already whole numbers; decimals appear only in team bricks and team fund because of the headcount fairness factor. Rounding up every entry would add +10% to +23% per team unevenly (big teams gain most), breaking "diligence, not headcount".
- Dew chose: keep exact values in the ledger (1 decimal), show whole numbers on screen, rounded DOWN (`whole()`), so a shown amount is always affordable. Applies to HUD bricks, zone panel bricks/fund, decoration mode, reward history, LM toast and donation toast.
- Fairness math and the season curve (team Lv50 in ~5 months) are unchanged.

## §27 v0.20.2 — Exact LM pay for every department (Dew, 2026-12-13)
- Dew: make LM pay equal across all departments. Before, each LM tick was rounded on its own, so the total drifted by LM count and team-level multiplier (e.g. Solution 1 daily + 1 weekly = 17 × 6 = 102/week; with a ×1.13 team multiplier, 20 ticks of 5.65 would pay 6 each = 120 instead of 113).
- Now: each LM entry stores its exact value (`lmExact`), and pay is carried over per person within the ISO week: paid = round(total so far incl. this tick) − round(total before). Coins and bricks stay whole numbers and a disciplined week pays exactly the planned amount (100 before multiplier) in every department. Streak bonuses and the team-size brick factor are unchanged.

## §28 v0.20.3 — Weekly LM cap includes event LMs (Dew, 2026-12-13)
- Dew chose: event LMs (Assets: send pallets, sort damaged pallets) count inside the same weekly LM pay cap as everyone else, not as extra pay.
- `LM_WEEK_CAP = 100` (before team-level multiplier) per person per ISO week, tracked by `lmBase` on LM ledger entries. An event LM still pays 10 if there is room (so it can make up a missed day) and is always recorded as work done; once the cap is reached the entry pays 0 and its reason says "ครบเพดาน LM สัปดาห์นี้". Rules guide updated.

## §29 v0.21.0 — Trial-week free team levels (Dew, 2026-12-14)
- Mon 14 – Fri 18 Dec 2026 only (`TRIAL_LEVEL_GIFT`). Each day, a department whose every approved player enters the game AND finishes all of their daily LMs gets +1 team Lv automatically, no bricks or fund used. Once per dept per day (`teamGiftDays`), max +5 Lv. Granted the moment the last member finishes. Departments with no members get nothing.
- Zone panel shows the trial status: done today ✅ or how many members are still missing, and the levels earned so far.
- Announced on the news board (category special).

## §30 v0.21.1 — Sync safety fix after Assets team levels were lost (2026-12-14)
- Incident: Assets' team level-ups (head Ying, from fund 359.5) disappeared; the fund stayed unspent. The live action log showed no level-up and almost no activity 10:30–12:48 BKK, so a block of actions was dropped when the action log was compacted.
- Causes found in SharedStore: (1) a device holding an old snapshot (phone asleep / missed a realtime update) could compact and write that old snapshot back, erasing the actions that had already been folded into the newer one; (2) actions whose id fell at or below the snapshot point (late arrival or a slow device clock) were ignored forever; (3) "old" was judged by the compacting device's own clock.
- Fixes: compaction re-reads `snap/head` and refuses unless it matches the device's snapshot; the head stores `folded` (act ids already inside the snapshot) and any act at or below `upto` that is not listed is still applied; new act ids are always above the snapshot point; age is judged from the newest action seen; every compacted action is archived to `meta/arch-<id>` for recovery.
- Restore: Manager re-applied 4 team level-ups for Assets from its own fund (Lv1→Lv5, 350 of 359.5 fund).

## §31 v0.22.0 — Work days Mon–Sat, Sunday rest day (Dew, 2026-12-14)
- Dew chose: LMs every day Mon–Sat; Sunday is a rest day with no LM and no daily missions. Main calculations must not change, so weekly totals stay the same and are spread over 6 days.
- From 14 Dec 2026 (`MON_SAT_FROM`): daily LM share = 100 ÷ (daily LMs × 6 + weekly LMs) (a full day ≈ 16.67, carried to exactly 100/week); LM EXP per day = weekly EXP ÷ 6; LM %, GOOD/BAD stamps, monthly/season summaries, weekly round "play days" and the 10-day strip count Mon–Sat; board week columns show จ.–ส.; streak bonus every 6 work days in a row; LM reminders also on Saturday.
- Sunday (from 14 Dec 2026): logLm, readBoard, answerQuiz, nudge and logCases are refused with a rest-day message; the 15-minute play reward and the read-all-news reward are not paid; people can still walk around, chat and decorate. HUD shows a rest-day banner (not for the Manager).
- Days before 14 Dec keep the old Mon–Fri rule, so past history and scores are never re-judged.

## §32 v0.22.1 — LM compensation for the 14 Dec 2026 system fault (Dew)
- Dew chose: for today only, tick every missing daily LM for staff who entered the game today, labelled as compensation.
- Manager-only action `compensateLm {day}` (day must be today in BKK): for each approved player active that day, logs each pending daily LM with `comp: true` (quantity value left empty) and pays as normal with the ledger reason "(ชดเชยระบบขัดข้อง)". Counts toward LM %, GOOD/BAD and the trial-week team gift. Players cannot send `comp` themselves. Staff who did not enter the game that day are untouched.

## §33 v0.22.2 — Manager team grant (compensation), Assets 14 Dec 2026 (Dew)
- New Manager-only action `grantTeam {deptId, fund, bricks, reason}`: one ledger line for the department (not scaled by team size), shown in its history with the reason.
- Applied for Assets (system fault 14 Dec): fund so the head can upgrade from Lv11 to Lv20 (cost 1,350, team already had 84.5 → +1,266) and 500 bricks for lost decorations (Dew chose 500). Reason: "ชดเชยความผิดพลาดระบบ".

## §34 v0.23.0 — Try before you buy + costume sell-back (Dew, 2026-12-14)
- Costumes: tapping an unbought costume puts it on the preview first ("👀 กำลังลอง"), with a bar to ✅ buy or take it off. Level-locked costumes can be tried too (buy unlocks at the level). Saving a look strips anything only being tried on.
- Costume sell-back: tapping an owned paid costume shows "💰 ขายคืน" (two-step confirm); `sellCosmetic` refunds exactly the price, removes it from owned and takes it off the avatar. Manager items and free items cannot be sold.
- Team decorations: tapping a shop item shows it as a ghost on the zone floor at the first free spot; tap green tiles to move it; ✅ buy places it where it was tried (or into storage if the zone is full). Items the team can't afford yet can still be tried.

## §35 v0.24.0 — Rotate decorations 4 ways (Dew, 2026-12-14)
- Every placed decoration has `rot` 0–3 (quarter turns, default 0); old saves without `rot` show as before.
- Decoration mode: the try-on bar and the selected-item bar both have "🔄 หมุน" (90° each tap). Buying a tried item keeps the rotation; `placeDecoration` accepts `rot`; new action `rotateDecoration {deptId, idx}` turns a placed item (same who-can-edit rule as moving).
- Rotation is visual only: footprint/grid occupancy, prices and sell-back are unchanged.

## §36 v0.24.1 — Realtime sync hardening (Dew, 2026-12-14: city data must be realtime at all times, no data lost while playing)
Audit: Supabase Realtime is on for `ddp_docs` (publication supabase_realtime, replica identity full). Gaps found and fixed:
- Network drop while clicking: the action used to be removed with "ลองใหม่". Now it stays on screen, is saved in a device outbox (`ddpcity.shared.outbox`, kept ≤3 days, shared by tabs), and is re-sent automatically (1–30 s backoff, also on `online`). Same id → never applied twice. Banner "📶 เน็ตหลุด: เก็บไว้ในเครื่อง n รายการ…". A tab closed while offline sends its outbox on the next visit. Only a no-permission error drops an action.
- Phone asleep / app in background / signal back: reload immediately on visibilitychange (visible), focus and online; channel (re)join triggers a catch-up load. Polling 4 s while the live channel is down, 15 s safety net while up; each poll first compares only path+updated_at and downloads data only when changed (keeps egress low).
- Compaction race: actions deleted by compaction before this device received the new snapshot stay applied (no momentary rollback) and a reload is requested (rate-limited 3 s).
- Tests: 3 new SharedStore tests (network drop + auto resend, outbox after reopen, compaction without snapshot message); 113 total.

## §37 v0.24.2 — Manager removes a wrongly created account (Dew, 2026-12-14)
- New action `removeUser {by, userId, at, reason?}` (Manager only; never the Manager account). Removes the user and what was recorded for them: LM logs, ledger entries (their coins and the team bricks those entries gave), spent coins, daily records, shift marks and attendance, seen, bonus XP, nudges, password requests, dept-head seat. A line is kept in `userLog`.
- Manager page → จัดการผู้ใช้: 🗑️ button with a second "ยืนยันลบถาวร" step.
- First use: duplicate System Admin account Cc0951912543 (A.), Dew said it was signed up by mistake; the person's real account (Chananda) is kept.

## §38 v0.25.0 — Weekly top 3 revealed live in the meeting (Dew, 2026-12-14)
Why (Dew): the plaza must not show the order before the meeting; the result is a live reveal at the meeting.
- Before RUN: podium empty (ghost steps) with sign "❓ อันดับประจำสัปดาห์ · รอ Manager กด RUN ตอนประชุม". Ranking tables (board page + meeting tab แท่นรางวัล) no longer show the order: each player sees only their own score; the Manager can peek ("👑 ดูอันดับล่วงหน้า").
- `revealTop {by, at}` (Manager only, meeting open). First press = RUN: locks the top 3 (`meeting.reveal`), pays ROUND_PRIZE at once, reveals 3rd. Each further press reveals the next place (Dew chose one press per place): 3rd → 2nd → 1st. fx kind 'rank' → banner "🥉 ที่ 3 ประจำสัปดาห์ · name +20🪙", spotlight, fireworks (1st = 6 bursts). Revealed winners stand on the podium (not drawn twice in the crowd/host spot).
- RUN control at the top of the meeting panel (ป้ายแผนก + แท่นรางวัล tabs). `closeMeeting` after RUN records the locked top and pays nothing again; without RUN it ranks + pays as before; reveal resets on close.
- Tests: 3 new (permissions, order, pay once, close without RUN); 117 total.

## §39 v0.26.0 — Stale-tab overwrite incident, server guard, restore (Dew, 2026-12-15)
Incident: browser tabs left open since the morning of 14 Dec (pre-v0.21.1 bundles: Mac Safari, PC Edge) kept compacting without the head check or archive, writing their old snapshot over the city (22:35 UTC 14 Dec, 00:27 UTC 15 Dec = 07:27 BKK). Asset Lv27 → 15, compensation grants, afternoon purchases and LMs of 14 Dec lost.
Response: maintenance page (`MAINTENANCE` in App.tsx, `?preview` read-only check, `?lab` read-only recovery lab); DB frozen (select-only policy) + backup table `ddp_docs_backup_20261215`.
Fix:
- DB trigger `ddp_guard` (supabase/guard.sql): refuses writes to legacy part paths `snap/p<i>`, a `snap/head` whose `prev` is not the live head's `ver`, deleting `snap/head`, deleting `acts/<id>` without `meta/arch-<id>`, deleting live snapshot parts. Old bundles can no longer overwrite anything.
- Client (BUILD=26, src/version.ts): parts at `snap/x-<ver>-<i>`; head carries `prev` (fixed before any await) and `minBuild`; older builds see head.minBuild > BUILD → status 'outdated' → no dispatch/compaction, refresh prompt; refused head → own parts removed, nothing deleted.
Restore (Dew chose full plan): replayed 613 archived actions (19:02 BKK 14 Dec → 07:18 BKK 15 Dec) as new acts `evirst`; re-granted fund 1,266 + 500 bricks to all 4 teams; `restoreTeamLv` Asset → Lv27 (free); `compensateLm` 14 Dec (nothing missing). New Manager actions: `restoreTeamLv`, `restoreItems`, `grantCoinsAll` (400 coins to every approved player, Dew). Reopened with notice 'reopen-1512'.

## §40 v0.26.1 — Scoreboard: Mon–Sat layout + no BAD before joining (16 Dec 2026)
Dew asked what the "เคสรวม" numbers are and to show them neatly centred.
- "เคสรวม" (overview) = for each dept, the week's sum of (members who missed a daily LM that day + work cases logged). Weekly LMs (e.g. Solution LM2) and event LMs (Assets LM2/LM3) never count.
- Layout: 6 day columns (Mon–Sat) + a separate total column with a divider; header range now ends on Saturday; per-person total shows `x/6`.
- Fairness fix: `User.joinedOn` (Bangkok day of approval, set by `approveUser {day}`); board days before it are 'none', and the approval day itself counts only if done. Manager-only `setJoinedOn {by,userId,day}`. Applied to Neverdai (registered 15 Dec 20:52, approved 16 Dec) → joinedOn 2026-12-16, so Assets' wrong 14–15 Dec cases are removed.
- BUILD=27.

## §41 v0.26.2 — Overview total = reported work cases only (16 Dec 2026)
Dew: the number column should show only cases staff added with "เพิ่มปัญหา"; a team where someone missed LMs is just stamped BAD, and details are checked on the per-person view (less confusing). Overview header renamed "เคสงาน", total = `weekWorkCases(days)` (sum of workCases). Stamps unchanged: BAD if anyone missed daily LMs or a work case was logged.

## §42 v0.26.3 — Give back personal levels lost in the 14 Dec fault (16 Dec 2026)
Dew asked to return personal Lv lost while the system had problems. Findings: all 16 recorded launch-gift claims still carry their bonus XP; the 15 Dec rollback was fully replayed. The one gap is YIE (Assets): eligible (played 9–12 Dec), in the game 07:34 and 10:17 on 14 Dec, but no gift claim survived — the claim fell in the 10:30–12:48 window wiped on 14 Dec. New Manager-only `restoreGift {by,userId,xp,at}`: +xp bonus (1,570 = what Assets peers Preaw/Ying got) + 400 coins, no second team brick gift; refuses if already claimed or not eligible. Applied to YIE.

## §43 v0.26.4 — Meeting view: nothing covers the main board (18 Dec 2026)
Dew: in the meeting view, signs and text must not cover the main board (season sign + weekly scoreboard screen + podium).
- The camera measures the space the overlays leave free (below the meeting bar, above the emoji bar, left of the side panel on PC / above the bottom sheet on phones) and frames the board inside it (`src/three/meetingFrame.ts`). Hiding the panel (tap empty space) gives the board the larger space.
- The "waiting for RUN" sign is smaller and floats over the empty podium; it no longer draws over everything nor covers the Manager's name.
- Meeting bar is now a small pill in the top-right corner (timer or clock, 👥 count, attendance icon, ออก); full text on hover. On phones the profit card hides during the meeting (the meeting panel already shows profit) and the pill takes its place. Only overlays reaching into the middle of the free column push the board down.
- Phone bottom sheet is at most 32% of the screen (was 38%), its tabs stay visible while the body scrolls.

## §44 v0.29.0 (built as v0.27.0) — Team Lv80, character Lv30, more items and pets (18 Dec 2026)
Dew asked: team max Lv80, character max Lv30, more realistic and interesting outfits and team decorations, pets buyable from Lv20, more pets. Fairness across teams stays the priority; numbers stay whole (no decimals).
- Character Lv1–15 unchanged (5,400 EXP); Lv16–30 a flat 500 EXP each → Lv30 = 12,900 EXP (~38 weeks of every daily task, late Aug 2027). `PLAYER_MAX_LEVEL = 30`.
- Team Lv1–80: Lv1→50 unchanged (80 + 5×(Lv−1) = 9,800); Lv50→80 costs 325 + 18×(Lv−49) per step (343…865, 18,120 more, 27,920 total). Dew: members donate ~50–60% of coins and should reach Lv80 around July 2027 (30% donation ≈ 1,960 fund/month → 55% ≈ 3,590/month → ~7.8 months). Still headcount-adjusted so equally diligent teams arrive together.
- LM coin multiplier stays capped at ×1.49 from Lv50 (no coin inflation; Dew confirmed). Dew's reason for more levels/items: keep the game changing so players don't get bored mid-season.
- 16 team stages (every 5 Lv). Stages 11–16: flower hedges around the zone, gold gate at the front, 15×15 zone with glowing rim (Lv61+, Dew confirmed), searchlights, hologram ring, diamond crown. A 15×15 zone sits one unit further out (`districtPos`) so streets keep their width.
- 31 new costumes for Lv16–30 (all five slots, 260–600 coins), 30 new team decorations for Lv51–80 (one per level, new tier `mythic`, 1,300–2,400 bricks).
- Pets: 18 (6 old + 12 new), each with a price (200–800) and level (20–30). Bought pets are kept in `User.pets` and switch free; `setPet ''` puts the pet away. A pet picked before v0.27 stays owned free (even below Lv20).
- BUILD=28 (older tabs must refresh before writing, as the reducer rules changed).
- Preview: `preview-v027.html?sec=costumes|decor|pets|stages|zone80` (dev only).

## §45 v0.29.0 (built as v0.27.0) — Resignation + Thank-you Station (18 Dec 2026)
Dew: when someone leaves, the dept head presses it; a cheerful "thanks for the journey" zone at the far right of the map (mirror of Manager HQ). Must never feel like a memorial.
- `resignUser {by,userId,passHash,at}`: dept head of that team or Manager, confirmed with the presser's OWN password (no Manager approval). Not yourself. Effective at once: `status:'resigned'`, `resignedAt/By`; all personal coins → team fund **1:1, whole coins** (ledger entry coins −c, fund +c); leaves the head seat if they held it; out of the meeting. History (logs, ledger) kept, unlike `removeUser`.
- Because every team calc filters `status==='approved'`: headcount factor, team LM % (whole period, Dew OK for fairness), BAD stamps, rankings and team size update immediately. Actions by a resigned account are refused (`CLOSED_MSG`); login shows the closed message.
- UI: HeadPanel ✈️ per member → summary → password step. City: `ThankYouGarden` at THANKS_POS [30,0,3] — one Wall-of-Thanks board of name cards (team colour, "ร่วมทาง <joined> – <left>", "🚀 ขอให้ก้าวต่อไปอย่างสดใส"), balloons, bunting, signpost; nav pill "✈️ Thank-you" (view `thanks`).
- Hourly gimmick: on the hour the open-top plane taxis (6–13 s) and flies off east (to 42 s), a new one lands at 1:50–2:00. Riders = `flightCrew(hour)`: 2–4 random made-up characters, same for every device in that hour (Dew: not the people who left).
- BUILD=28.

## §46 v0.29.0 — One combined release + one update-patch announcement (18 Dec 2026)
Dew: put PR #2 (resignation + Thank-you Station), PR #3 (meeting board clear), PR #5 (team Lv80, character Lv30, costumes, decor, pets) and PR #6 (RPS duel) live as ONE version with ONE announcement.
- Version 0.29.0, BUILD raised once (27 → 28); older tabs must refresh before writing.
- Update-patch announcements are coded by อีวี่ in `src/game/patches.ts` (`PATCH_NOTES`), shown on the plaza board under 🛠️ อัปเดตในเกม by "🤖 อีวี่" (counted for the daily read bonus) until `until`, then in "ประกาศเก่า". v0.29.0's note runs 18 Dec 22:00 – 1 Jan 23:59 BKK.

## §47 v0.29.1 — Smoother city (18 Dec 2026)
Dew: the app feels a bit laggy after opening. Measured at night: ~1,490 draw calls, 23 lights, whole city re-rendered every second.
- Render resolution adapts to the device (`PerformanceMonitor`): starts at min(devicePixelRatio, 1.5), steps down by 0.25 to 0.75 when frames drop, back up when they recover.
- The city (zones, HQ, billboard, clock, profit tower) re-renders once a minute or when game data changes, not every second; `District` is memoised with stable click handlers. Plaza effects keep the 1 s tick.
- Lights that used to appear/disappear (news-board ❗ glow, HQ spotlight when the Manager is online, Santa hit glow) stay mounted with intensity 0, so the GPU no longer recompiles every shader when they toggle.
- No gameplay or data change; BUILD stays 28.

## §48 v0.29.2 — Fewer real lights at night (18 Dec 2026)
Dew (Windows notebook, Chrome): laggy when panning right after opening; OK to lower lights but not too dark; keep the Thank-you animation (it costs little).
- Night scene went from ~23 real lights to ~8: decorative point lights removed (zone warm light, team-colour zone light, profit tower, billboard, HQ ×2, news board, Thank-you Station, Christmas star, Santa). Kept: hemisphere/sun/ambient, the two plaza spotlight towers, the stage spotlight, ceremony/podium spotlights, HQ online spotlight.
- Replaced with cheap additive ground glows (warm on zones and Thank-you Station; team colour by WIG on/off track, same brightness cue). Night ambient/hemisphere raised (hemi 0.7→0.85, amb 0.25→0.38, moon 0.35→0.45) so the city is not darker.
- `<Preload all />` compiles shaders and uploads textures at start, so the first pans don't stutter.

## §49 v0.31.0 — Case details on the Good/Bad board + cases per person (20 Dec 2026, BUILD 30)
- Dew: tap the Good/Bad table to see each case and its fix, so the Friday meeting can discuss quickly. Details open ONLY inside the board's Good/Bad tab (small side window; phones: bottom sheet). Dew 20 Dec: tapping the 3D stage screen must always just open the board (as before), so details never get in the way of opening the main board.
- Tap a day stamp → that team's cases that day (detail, 💡 fix, who, time) + names of people who missed daily LMs. Tap the "เคสงาน" total (or the team name) → the whole week so far. The 3D stage screen itself is not tappable per cell.
- Cases are now one entry each (`caseLog`: id, deptId, day, userId, note, fix, at), kept per person per week; a person can add several the same day. Actions `addCase` / `editCase` / `removeCase` (author, dept head or Manager edit/remove). Old per-day `workCases` records still count and show as one line ("บันทึกแบบเดิม n เคส").
- Fix is always required: detail ≥ 5 and fix ≥ 10 characters (trimmed), checked in the form (save disabled) and in the reducer. Everyone can read every team's cases, any past week.
- Board count per day = old record n + entries. Reward unchanged: +5 once per person per case-day.

## §50 v0.32.0 — Mailboxes beside the Manager HQ (20 Dec 2026, BUILD 31)
- Dew: two boxes, one each side of the HQ (not in front of the door). LEFT 💬 "กล่องรับความคิดเห็น" (ไม่ระบุชื่อ · ถึง Manager); RIGHT 💡 "ข้อเสนอแนะปรับปรุงกิจกรรม" (ระบุชื่อ · มีรางวัล). Open by tapping a box or the pills in the HQ view (`View` kind `mail`).
- Anonymous comments (`letters`): subject + detail, no limit, no category, no reply. `sendLetter` carries no user id and the letter stores none; the shared store writes it with a one-off random client id instead of the tab's id. Only the Manager sees them in the UI (read / keep in folder / delete: `markLetter`, `deleteLetter`). Note: every client still receives the action data, so a technical user could read letter text (not the sender) from the browser; a Manager-only Supabase table is the follow-up if needed.
- Suggestions (`reports`): kind bug/idea, subject + detail, text only, players and observers. Manager only: `decideReport` accept with tier (Bug เล็ก 20 / Bug ใหญ่ 50 / ข้อเสนอแนะที่นำไปใช้ 30 coins) or reject with a required reason; `fixReport` after accepted. Duplicates may all be rewarded. Everyone sees the list; the reporter gets a red dot on status changes (local seen key). Reward ledger entries carry `fb: true` and never count in rankings, LM or team points.
- 3D: `src/three/Mailboxes.tsx`, emissive only (no real lights), red count bubble (Manager: unread / waiting; reporter: updates). Right box kept clear of the Lv61 Assets zone edge.

## §51 v0.33.0 — Observer zone and permissions (25 Dec 2026, BUILD 32)
- Dew: a zone for Observers. Two designs shown (balloon / house); Dew chose the balloon and asked for it behind the Thank-you Station with nothing hiding anything else.
- `src/three/ObserverZone.tsx` at `OBS_POS` [28, 0, -18.5], no real lights. Online observers stand in the basket, offline ones on the ground (not shown while in the meeting). Clear of the System Admin zone at 15×15. Trees on that spot are removed; the Thank-you camera moved slightly left; department name signs are hidden in the Observer and Thank-you views because they covered the picture.
- Views `observer` and `lookout` (tour view from the front-right corner, because the boards face the front). Open to everyone through the 🎈 Observer pill; observers also get 🎈 โซนฉัน and 📡 ประกาศ in the dock.
- Observers can: tour, board, announcements, meeting, chat, free costumes, named suggestions. They cannot: earn or spend coins/bricks, or use the anonymous comment box.
- Rules engine: `decideReport` on an observer's report stores no tier/coins (thanks only, Dew's choice); `completeQuest` refuses an observer; `announce` skips an observer's personal prize; buying, selling and pets are blocked. Coins of a staff member turned observer are frozen and return with the staff role.
- Anonymous letters carry no sender, so that box is closed for observers on the screen only; the reducer cannot know who sent one.
