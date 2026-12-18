# ⚔️ RPS duel (เป่ายิงฉุบท้าดวล) — design, approved by Dew 18 Dec 2026

## Why
Dew wants a light daily game between teams: challenge a player of another team to rock-paper-scissors to win
their coins, with shields to protect coins. Fairness between teams and between people is the first rule.

## Rules (Dew's answers in thread, 18 Dec)
- Each player keeps a standing hand ✊ rock / ✌️ scissors / ✋ paper, changeable any time. A player who never set one
  gets a hand picked from (userId, day), so every device computes the same result.
- Only approved **players** take part (not Manager, not Observers). Target must be in **another team**.
- Attacker: max **3 challenges a day**, never the same person twice in one day (Bangkok day).
- Defender: can be challenged at most **3 times a day** (protects small teams: Solution 5 vs 24 people elsewhere).
- Stake: attacker picks 10 / 20 / 30 / 40 coins, never more than either side has. Even numbers only, so half is whole.
- Win → defender pays attacker the stake. Lose → attacker pays defender the same stake. Draw → nothing (the try counts).
- 🛡️ Shield: costs 40 coins, blocks the next **2** challenges; each challenge uses one charge whatever the result.
  If the attacker would win against a shield, the result flips to a loss and the attacker pays **half the stake** to
  the shield owner. If the attacker loses normally, they pay the full stake. A shielded defender never loses coins.
- Sunday (rest day) closed for challenges; setting a hand and buying shields stay open.
- Personal coins only. Duel coins are tagged `duel` and never count toward rankings, LM, team fund, bricks or level.
- Each player has a log: who, when, both hands, stake, coins won/lost, shield used. A red dot marks new incoming duels.

## Approaches
1. **Client action resolved in applyAction (chosen)**: one `duel` action; result computed from the defender's
   standing hand in shared state. Same sync, tests and guard as every other action. Trade-off: a technical player could
   read others' hands from the data; low risk in this group, accepted.
2. Supabase RPC that hides hands: true secrecy, but a new server path outside the action log and much more work.
3. Asynchronous challenge the defender answers live: needs both people online; does not match "standing hand".

## Data
`rpsHand: Record<userId, Hand>`, `shields: Record<userId, number>` (charges left),
`duels: Duel[]` (last 1500) with id, at, from, to, stake, a, d, shield, result ('win'|'lose'|'draw'|'reflect'), coins (attacker delta).
Actions: `setHand`, `buyShield`, `duel`. BUILD bumped (old clients cannot apply unknown actions).

## UI
- New sheet "⚔️ ดวล": my hand, shield (charges + buy), challenges left today, list of opponents by team with a
  "ท้า" button, my log with incoming duels highlighted.
- Zone panel of another team: "⚔️ ท้า" next to each member opens the same sheet with that person chosen.
- Challenge dialog: stake buttons + three hand buttons → short fist-shake animation → result.
