# Human CAPTCHA

> **You've been online too long. Prove you still exist.**

A tiny anti-doomscroll experiment that flips the CAPTCHA idea around.

Normal CAPTCHA:
> prove you're not a robot

Human CAPTCHA:
> prove you're still a person

Pick **Daily check** for a shared set of eight prompts that changes at local midnight, or **Chaos mode** for a shuffle. Pip, a plush duck with a scrolling problem, keeps score. Try giving him a head pat.

Prompts include remembering what you were doing, admitting how many tabs you need, and taking a 10- or 15-second screen break. The final receipt can go up to 103% human. The math is a joke. Scoring v2 starts at 25%, gives each of eight checks up to 12 points, awards no points for skips, and scales the sum to 100%, with a three-point perfect-run bonus. Original local scores remain in history but are not compared to v2 bests; the API rejects old-version submissions.

## Why

Interrupt automatic scrolling with a tiny moment of conscious recall. This game makes no medical claims and performs no real identity verification.

## Global leaderboard

Join with a nickname after completing a run. Your browser remembers a cryptographically random player token, so regular repeat visits update the same best score. Rank is ordered by highest score, most checks answered and earliest achievement. The board is optional. The public Vercel URL is the preferred share link. Browser storage is origin-specific, and clearing it or switching devices can create another identity. The server validates the eight check categories and permitted score increments, enforces a unique nickname and one row per token, throttles improvements and limits new players per network when the gateway supplies a client address. This casual game is not a cheat-proof identity system.

The shared API runs on a Supabase Edge Function and Postgres (Sweetie project). See `supabase/` for the database migration and function source. The old ChatGPT Sites endpoint now forwards API calls to Supabase for compatibility with older clients and redirects its homepage to the public leaderboard (`?leaderboard=1`); its D1 database is retained but no longer used for leaderboard traffic. The private database schema and restricted RPC functions are not accessible to anonymous clients; the Edge Function keeps its service role credential server-side. No secrets or raw typed answers are included in public score requests. A keyed daily network bucket may be temporarily stored for abuse prevention when the gateway provides a usable address; network limits are best-effort, not identity verification.

## Play locally

Open `index.html` with `assets/`, `style.v3.css` and `game.v6.js` beside it. The previous unversioned CSS and JavaScript remain for old cached HTML; change the versioned asset filenames in `index.html` for future releases. No build step, external fonts, accounts or analytics. For sharing, use the hosted page or serve the folder over HTTPS. A link with `?dare=1` opens the invitation.

## Controls and privacy

- Use Tab and Enter or Space to play. Back reviews answers. You can change them before finishing.
- Sound effects are optional and muted by default. Motion follows your system’s reduced motion setting.
- The daily streak, date, sound setting, lifetime run count, best score and 12 recent score summaries are saved in this browser. Joining the leaderboard also saves a private random player token, public nickname and pending best run's categories and score changes. Typed answers stay in memory for review and are excluded from sharing.
- DM Sans and Caveat are bundled locally. See [font licenses](assets/fonts.txt).

## Philosophy

> funny surface · serious engineering underneath

Built for the **2:00 AM** section of my GitHub profile.

---

MIT-style spirit for now; a formal license can be added later.
