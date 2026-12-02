# GridJoy PRD — Sudoku, Blocks & Numbers

Nov 30, 2026 · @Radha Hariharan

## Overview and goals

GridJoy is a free, ad-supported Sudoku app for iPhone and iPad, built natively in SwiftUI. No Android version is planned. It wins on three things Sudoku.com does poorly: it teaches instead of just testing, it lets players compete with friends, and it keeps ads out of the way. Block and number mini-games launch one at a time after the core Sudoku is stable.

**Positioning:** "The Sudoku app that teaches you, lets you play with friends, and is easy on the eyes."

**Store title:** GridJoy: Sudoku, Blocks & Numbers

**Product goals (first 12 months)**

1. Build a habit. Players come back daily through the daily puzzle, streaks and leagues.
2. Earn a reputation for fair ads. Ratings of 4.7 or higher, with reviews mentioning "not too many ads".
3. Earn sustainable revenue from rewarded ads first, interstitials second, and a paid No-Ads / Premium option.
4. Grow into a number-games hub, adding one mini-game every 4–6 weeks after launch.

**Success metrics (targets to validate in soft launch)**

| Metric | Target |
| --- | --- |
| Day-1 retention | ≥ 40% |
| Day-7 retention | ≥ 18% |
| Day-30 retention | ≥ 8% |
| Avg. session length | ≥ 9 min |
| Sessions per DAU | ≥ 2.5 |
| Rewarded ads per DAU | ≥ 2 |
| Ad ARPDAU (tier-1) | ≥ $0.06 |
| Crash-free sessions | ≥ 99.7% |
| Store rating | ≥ 4.7 |

These targets are planning assumptions to confirm during soft launch, not industry facts.

## Competitor gap analysis

Sudoku.com (Easybrain) is the market leader, with about 1.8M ratings and a 4.8 average on the US App Store. Its puzzles and interface are strong, so GridJoy must not try to beat it on polish alone. The gaps below come from public store reviews and complaint sites. Each one maps to a GridJoy feature.

| Sudoku.com problem (from reviews) | GridJoy answer | Priority |
| --- | --- | --- |
| Too many ads; players lose concentration | Ad-calm policy: no ads during a puzzle, interstitial only after a finished puzzle, frequency caps (see Monetization) | P0 |
| Ads pop up mid-action and cause mis-taps (reported in Easybrain's Blockudoku) | Ads only on result screens, plus a 1-second tap guard after any ad closes | P0 |
| Game freezes or a blank white screen after an ad | Ad watchdog: a timeout closes a stuck ad and resumes the puzzle; the board state saves before every ad | P0 |
| "Second chance" after 3 mistakes costs an ad | Mistake limit is a player setting (Off / 3 / 5); Relax mode never ends the game | P0 |
| Hints fill in a cell without explaining it | "Why" hints that name the technique and highlight the proving cells, in 3 levels | P0 |
| Players doubt a daily puzzle is solvable | Every puzzle is verified for a unique solution at generation; "Report puzzle" shows the solver's proof | P1 |
| Missing calendar history after closing the app | Cloud save plus a local database; daily progress syncs across devices | P1 |
| Battery drain on older phones | 30 fps cap on static screens, no particle effects in Battery Saver mode | P1 |
| Large app size (about 179–212 MB on iOS) | Target an App Store download size under 40 MB (native SwiftUI, no game engine) | P1 |
| No real social play | Friend duels, weekly leagues, shareable results | P1 |
| No way to learn advanced techniques | Technique Academy with lessons and practice sets | P1 |
| Weak regional-language support for Indian users | Hindi at launch; Tamil, Telugu, Marathi and Bengali next | P2 |

Sources for the reported problems are listed at the end of this doc. Battery drain and freezes are individual reports, not measured rates.

## Target users

The main audience is adults aged 35+ in tier-1 markets (US, UK, Canada, Australia, Germany), where ads pay the most. India is the secondary market and is served through regional languages.

| Persona | Who | Needs | Key GridJoy features |
| --- | --- | --- | --- |
| Relaxed Rita | 55–70, plays 2–4 times a day to unwind | Large text, calm design, few ads, no pressure | Senior mode, Relax mode, offline play |
| Learner Arjun | 20–35, knows the basics and wants to get better | Learn techniques, see progress | Why-hints, Technique Academy, skill profile |
| Competitive Chloe | 25–45, plays fast and likes rankings | Speed, leaderboards, playing friends | Duels, weekly leagues, Sudoku Rush |
| Daily Dev | Any age, opens the app once a day out of habit | A quick daily goal, streaks | Daily puzzle, streak calendar, shareable result |

## Core Sudoku requirements

The Sudoku engine must be excellent before any mini-game ships. P0 = launch, P1 = within 2 months of launch, P2 = later.

**Puzzle engine**

- P0: An on-device generator with a solver that guarantees exactly one solution for every puzzle.
- P0: Difficulty is graded by the techniques required, not by the number of givens. Six levels: Beginner, Easy, Medium, Hard, Expert, Master.
- P0: Grid sizes of 9×9 at launch; 6×6 and 4×4 as "Mini Sudoku" in P1.
- P1: A pre-generated, verified daily puzzle bank, served from the CloudKit public database so every player gets the same daily puzzle.
- P2: Variants: Killer, Jigsaw, Diagonal (X), Even-Odd, Thermo, Arrow.

**Play controls**

- P0: Number-first and cell-first input modes, unlimited undo and redo, an eraser, and pencil notes.
- P0: Optional auto-notes, with a per-cell "clean up notes" action.
- P0: Highlighting of the selected row, column, box and same numbers; used-up numbers hide from the number pad.
- P0: Mistake handling as a setting: Off (classic, check at the end), Show conflicts only (rule violations, not the hidden solution), or Auto-check against the solution.
- P0: Mistake limit as a setting: Off / 3 / 5. Relax mode never ends a game.
- P0: Autosave after every move, with crash-safe resume.
- P1: Left-hand layout, plus haptic and sound toggles.

**Why-hints (the key differentiator)**

1. Level 1, Nudge: "Look at row 4." Free.
2. Level 2, Technique: "There is a Hidden Single in row 4." The proving cells are highlighted.
3. Level 3, Reveal: the value is placed, with a step-by-step explanation.

- P0: Techniques covered at launch: Naked and Hidden Singles, Pairs and Triples, Pointing Pairs, Box-Line Reduction, X-Wing.
- P1: Swordfish, XY-Wing, Simple Coloring and chains, with the chain drawn on the board.
- P1: "Check my board" flags wrong entries without revealing the answers.

**Technique Academy (P1)**

- 15–20 short lessons, each with an interactive example and 5 practice puzzles that need that technique.
- Earn a badge per technique; the skill profile tracks which techniques the player has mastered.

**Stats and history**

- P0: Per-difficulty stats: games, win rate, best and average time, perfect games (no hints and no mistakes).
- P1: Calendar history of daily puzzles, synced to the cloud.
- P1: Replay of a finished game, with the moment each mistake happened.

**Extra features**

- P1: Photo import. Scan a newspaper or book Sudoku with the camera using on-device OCR, then play or check it.
- P2: Puzzle creator. Players build a puzzle, the app verifies that it has a unique solution, and they share it by link or code.

## Meta systems

One shared layer powers the Sudoku game and every future mini-game, so adding a game never means rebuilding progression.

**Coins (soft currency)**

| Source | Amount (initial tuning) |
| --- | --- |
| Finish a puzzle | Base 5 Beginner · 10 Easy · 15 Medium · 25 Hard · 40 Expert · 60 Master, × speed × accuracy × assists (see Sudoku gameplay mechanics) |
| Perfect game (no mistakes, no hints) | ×1.2 accuracy multiplier |
| Daily puzzle | 30 |
| Daily login (7-day cycle) | 20 → 100 |
| Watch an ad to double the reward | ×2 |
| League placement | 50–500 |

| Sink | Cost |
| --- | --- |
| Level-2 hint | 30 |
| Level-3 hint | 60 |
| Check my board | 20 |
| Streak freeze | 150 |
| Board theme | 500–2,000 |
| Number font / tile style | 300–1,000 |
| Avatar frame | 400 |
| Unlock a mini-game early | 1,000 |

Balance rule: a Level-3 hint costs about three Medium solves, so hints feel valuable and a rewarded ad becomes the natural way to top up coins. Full spending rules are in Sudoku gameplay mechanics.

**Streaks and daily habit**

- Daily puzzle with a streak counter and a monthly trophy calendar.
- Streak freeze: bought with coins, or 1 free per week for Premium.
- An optional local reminder notification at a time the player chooses. Off by default; the player is asked after their 3rd session.

**Social (P1)**

- Friend duels: both players solve the same seeded puzzle asynchronously, through Game Center (Challenges on iOS 26+, turn-based matches on iOS 17–25) or a share link for friends without Game Center. Fastest time wins, with a penalty for hints and mistakes.
- Weekly leagues: groups of 30 players, each ranked by points that combine puzzles solved, difficulty and accuracy. Points come from Sudoku solves (Classic and Killer), plus a small, capped amount from mini-games, at most 1,500 a day together (see Score). The top 5 move up and the bottom 5 move down, across 6 tiers from Pebble to Diamond. League records live in the CloudKit public database, and rankings are calculated in the app.
- Shareable result: an emoji summary of time, mistakes and hints (e.g. "GridJoy Daily #212 ⭐ 7:42 ✅ 0 mistakes"), shared to WhatsApp, Instagram or X.
- Invite a friend: both players get 200 coins.

**Player profile**

- Skill profile: Speed, Accuracy, Technique level and Consistency on a 0–100 scale, with a 30-day trend.
- Badges for techniques, streaks, perfect games and mini-game milestones.
- Ghost mode: race your personal best time on a puzzle of the same difficulty.

## Mini-games

Mini-games launch one at a time, in the order below, each 4–6 weeks after the last. A game is added only once its predecessor has Day-7 usage among at least 15% of DAU. Each one uses the shared coins, badges, daily challenge rotation and ad rules.

| # | Mini-game | How it plays | Rewarded-ad hook | Build effort |
| --- | --- | --- | --- | --- |
| 1 | Sudoku Rush | Solve as many 4×4 or 6×6 Sudokus as you can in 2 minutes | +30 seconds | 1 week (reuses the engine) |
| 2 | Number Merge | Swipe tiles to merge equal numbers (2048-style) and reach the target tile | Undo the last 3 moves | 1 week |
| 3 | Number Match | Clear pairs that are equal or add up to 10; add rows when you're stuck | Extra row | 1–2 weeks |
| 4 | Nonogram | Fill cells from the row and column clues to reveal a picture; collect albums | Reveal a line | 2–3 weeks |
| 5 | Coin Drop Merge | Drop numbered coins into a jar; equal coins merge (Suika-style) | Remove the top coin | 2 weeks |
| 6 | Kakuro | A number crossword: cells in each run add up to its clue, with no repeats | Hint a run | 2 weeks |
| 7 | Number Path | Draw one line 1→2→3… through every cell (Hidato-style) | Show the next 3 steps | 1–2 weeks |
| 8 | Block Sudoku | Place blocks on a 9×9 grid; clear rows, columns or boxes | Rotate or swap a piece | 2 weeks |
| 9 | Tap in Order | Tap 1–25 on a shuffled grid as fast as you can | Double coins | 3 days |
| 10 | Hidden Sum | Find groups of adjacent cells that add up to a target | Reveal one group | 1 week |

**Rules every mini-game must follow**

- Each game has its own How-to-play screen (3 slides at most) and a tutorial level.
- Levels are generated by code and verified as solvable.
- Each game takes its turn in the daily challenge rotation.
- Each game has its own stats card and at least 3 badges.
- No interstitials until a player has finished 3 levels of that game.

## Monetization and ad policy

The ad policy is a product feature, not an afterthought: "fair ads" is a core promise. Revenue comes mainly from rewarded ads the player chooses to watch.

**Ad formats and rules**

| Format | Where | Rules |
| --- | --- | --- |
| Rewarded video | Hints, double coins, extra time or rows, streak freeze | Always opt-in; the reward is shown before the ad; never forced |
| Interstitial | Result screen after a finished puzzle or level | Never during play; at least 3 minutes apart; none in the first session; none right after a rewarded ad; at most 1 per 2 puzzles |
| Banner | Home and menu screens only | Never on the game board |
| App open | None | Not used |

**Ad-quality safeguards**

- Save the game state before every ad is shown.
- If an ad hasn't closed within 60 seconds, force-close it and resume the puzzle.
- Ignore taps for 1 second after an ad closes, to prevent mis-taps.
- Respect the device's mute setting: no unmuted audio from ads where the network allows it.
- Block sensitive ad categories (gambling, dating, political) in the mediation dashboard.
- If ads fail to load, never block play; just skip the ad.

**Mediation:** AppLovin MAX or Unity LevelPlay, with AdMob, Meta Audience Network, Unity Ads, Mintegral and others as bidders. Waterfalls are tuned for tier-1 countries.

**Purchases**

| Product | Contents | Suggested price |
| --- | --- | --- |
| Remove Ads (one-time) | No interstitials or banners; rewarded ads stay optional | US$4.99 / ₹299 |
| GridJoy Premium (monthly / yearly) | Remove Ads + 10 free hints a day + 1 streak freeze a week + all themes + early access to new mini-games | US$2.99 / $14.99 · ₹99 / ₹599 |
| Coin packs | 1,000 / 3,000 / 10,000 coins | US$0.99 / $2.49 / $6.99 |

Prices are starting points to A/B test. Mini-games are never sold behind a paywall; they unlock with play or coins.

**Privacy and compliance:** Google UMP consent for GDPR regions; the App Tracking Transparency prompt shown after the first finished puzzle, not at launch; App Store privacy labels and a privacy manifest covering every ad SDK; not listed in the Kids category, which restricts third-party ads; no ad personalization for users who decline consent.

## UX, accessibility and localization

The look is calm, adult and uncluttered: flat colors, no cartoon art on the board, and one accent color. Every screen can be reached in two taps from Home.

**Main navigation (bottom bar):** Home (continue, new game, daily) · Daily · Games (the mini-games hub) · Leagues · Profile.

**First-time experience**

1. Ask "Have you played Sudoku before?" with the answers New / Some / Expert. The answer sets the starting difficulty and turns hints on or off.
2. Run a 60-second interactive tutorial for new players.
3. Offer the first puzzle right away, with no sign-up. Progress syncs through iCloud automatically. Game Center sign-in is offered after the 3rd puzzle, for duels and leagues.

**Accessibility (P0)**

- Senior mode: numbers 30% larger, thicker box lines, a bigger number pad and simplified menus.
- Themes: Light, True Dark (an OLED black background), Sepia, and High Contrast.
- Color-blind-safe highlights: patterns and outlines alongside color.
- Full Dynamic Type support, and VoiceOver on all menus. Board cells are announced by row and column with their value.
- Every tap target is at least 44 × 44 pt, per Apple's guidelines.
- Reduce-motion setting.

**Localization**

- Launch: English, Hindi, Spanish, Portuguese (Brazil), German, French.
- P1: Tamil, Telugu, Marathi, Bengali, Japanese, Korean, Indonesian.
- Store listings and screenshots are localized for each launch language.

## Technical requirements

GridJoy is native Swift 6 and SwiftUI on iOS and iPadOS 17 and later, and launches with **no custom backend**. Every online feature runs on Apple services: CloudKit for data, Game Center for friends and competition, and StoreKit for purchases. Apple runs and scales those servers, and they're included in the Apple Developer membership. The game works fully offline; the network is needed only for daily puzzles, leagues, duels and sync.

| Component | Choice | Notes |
| --- | --- | --- |
| App | SwiftUI, Swift 6, iOS 17+ | Feature modules as local Swift packages; MVVM with @Observable view models |
| Puzzle engine | Pure Swift package, no UI | Generator, solver, difficulty grader and hint explainer, covered by Swift Testing unit tests; puzzles are reproducible from a seed |
| Physics mini-games | SpriteKit inside SpriteView | For Coin Drop Merge; grid games stay in SwiftUI |
| Local storage | SwiftData | Board saved after every move |
| Player sync | CloudKit private database | Progress, stats and settings across a player's devices; uses the player's iCloud storage |
| Daily puzzles | CloudKit public database | Bank uploaded 90 days ahead, with an offline fallback bundled in the app |
| Friend challenges | Game Center Challenges (iOS 26+) | Built on leaderboards such as "Daily puzzle: fastest time"; configured in App Store Connect |
| Friend duels | Game Center turn-based matches (iOS 17+) | The match data holds the puzzle seed and each player's time, mistakes and hints |
| Duels without Game Center | Share link with the seed and result | Universal link; needs only a static apple-app-site-association file on the website |
| Leaderboards and achievements | Game Center | Recurring weekly leaderboards for speed records |
| Weekly leagues (groups of 30) | CloudKit public database | Each app writes its score to a league record; rankings and promotion are calculated in the app |
| Remote config and A/B tests | Firebase Remote Config, or a config record in CloudKit | Ad frequency, coin prices, par times |
| Analytics | Firebase Analytics or TelemetryDeck | Event list below |
| Crash reporting | Crashlytics + MetricKit | Alert if crash-free sessions fall below 99.5% |
| Ads | AppLovin MAX via Swift Package Manager | Wrapped in an AdService with the safeguards above |
| Purchases | StoreKit 2 | SubscriptionStoreView for the Premium paywall; on-device receipt verification |
| Photo import (P1) | Vision text recognition, on device | Reads a printed Sudoku from the camera |

**Backend strategy**

Apple services cover every launch feature. CloudKit runs no code on the server, so logic that would normally live on a server (league ranking, weekly resets) runs in the app, and results are trusted from the player's device.

| Feature | Without a custom backend? | How |
| --- | --- | --- |
| Progress and stats sync | Yes | CloudKit private database |
| Daily puzzle bank | Yes | CloudKit public database |
| Friend challenges and duels | Yes | Game Center Challenges and turn-based matches |
| Leaderboards and achievements | Yes | Game Center |
| Purchases and Premium | Yes | StoreKit 2 |
| Weekly leagues | Yes, with weaker cheat protection | CloudKit public records; the first app to open after the week ends runs the reset, with record versioning to handle simultaneous writes |
| Strong anti-cheat | No | Needs a server that checks results |

**When to add a server:** only if cheating in leagues or leaderboards becomes a visible problem, or if the app needs cross-platform play. The first step would be a small set of Firebase Functions or a CloudKit web-services script that checks results and runs the weekly league reset.

**Key analytics events:** app\_open, tutorial\_step, puzzle\_start, puzzle\_complete (difficulty, time, mistakes, hints), hint\_used (level, technique), ad\_offer\_shown, ad\_watched, ad\_failed, iap\_purchase, streak\_update, duel\_sent, league\_result, minigame\_open.

**Non-functional requirements**

| Requirement | Target |
| --- | --- |
| App Store download size | < 40 MB |
| Cold start to Home | < 1.5 s on an iPhone 12 |
| Puzzle generation (Expert) | < 300 ms, or served from a pre-generated cache |
| Frame rate | 60 fps; 120 fps on ProMotion displays during animations |
| Minimum OS | iOS 17 / iPadOS 17 |
| Offline | Everything except duels, leagues and sync |
| Crash-free sessions | ≥ 99.7% |

**iOS-native features that set GridJoy apart**

- P0: Full iPad layout, including Split View and Stage Manager.
- P1: Apple Pencil handwriting on iPad. Players write numbers and notes straight into cells using Scribble and PencilKit, which no major Sudoku app does well.
- P1: Home Screen and Lock Screen widgets (WidgetKit) for the daily puzzle and the current streak.
- P1: Core Haptics feedback for placing numbers, conflicts and completing a box.
- P1: App Intents, so "Start today's GridJoy puzzle" works from Siri and Shortcuts.
- P2: Apple Watch companion showing the streak and a daily 4×4 Mini Sudoku.

## Go-to-market and growth

GridJoy competes with Sudoku.com by beating it for one group of players first (learners, iPad and Pencil users, older players), not on polish or ad budget. Every launch and marketing choice repeats one promise: "Learn Sudoku, not just play it — with fair ads."

**Where GridJoy wins**

| Sudoku.com strength | GridJoy counter |
| --- | --- |
| Polish and puzzle volume | Match on core feel (zero-lag input, fonts, haptics); out-teach with why-hints |
| Large ad and acquisition budget | Long-tail App Store keywords, Apple featuring, shareable results, short videos |
| Broad audience on both platforms | Best-in-class iPad and Apple Pencil experience; senior-friendly design |
| Monetization through frequent ads | Fair-ad policy as a visible selling point in screenshots and reviews |

**App Store optimization**

- Title: GridJoy: Sudoku, Blocks & Numbers. Subtitle (30 characters) and keyword field target long-tail searches: "learn sudoku", "sudoku for ipad", "large print sudoku", "sudoku with pencil", "sudoku hints".
- The first 3 screenshots show a why-hint explanation, Apple Pencil writing and Senior mode, in that order.
- A 15–30 second app preview video shows a hint teaching a technique.
- Localized listings for every launch language; A/B test icons and screenshots with App Store product page optimization.
- Submit to Apple's "Getting Featured" form before global launch and before each major update (widgets, Pencil, new mini-game).

**Organic acquisition**

- Short videos: "One Sudoku technique in 30 seconds" on Instagram Reels, YouTube Shorts and TikTok, at 3 a week, each ending with the app.
- Daily share result: every shared emoji result links to the App Store, giving Wordle-style free reach.
- Community: helpful posts in r/sudoku and puzzle forums, plus a monthly "technique of the month" challenge.
- Invite a friend: both players get 200 coins.

**Reviews and reputation**

- Ask for a review with SKStoreReviewController only after the 5th solved puzzle, and never after a lost game or an ad.
- Reply to every review within 48 hours; fix repeated complaints within one update and name the fix in the release notes.
- Target: rating of 4.7 or higher, with at least 1 in 10 reviews mentioning hints, fair ads or iPad.

**Monetization without churn**

- Rewarded ads first; interstitials only between puzzles, under the caps in Monetization.
- Show the Premium offer after a 3-day streak, not in the first session.
- Premium sells value (daily hints, all themes, streak protection), not only ad removal.

**Growth phases**

1. Months 1–4: build and soft-launch the focused MVP (Sudoku, why-hints, Pencil, Senior mode, fair ads) in Canada and Australia.
2. Months 5–6: fix retention, then launch globally with duels, leagues and the first ASO push.
3. Months 6–12: add one mini-game at a time (Block Sudoku, Number Merge, Nonogram) and pitch each to Apple for featuring.
4. Year 2: once the rating holds at 4.7 or higher with steady reviews, start paid acquisition in the US and UK, only where a user's ad and purchase value covers their install cost.

**Signs GridJoy is competing**

| Signal | Target |
| --- | --- |
| Day-1 retention | ≥ 40% |
| Store rating | ≥ 4.7 |
| Reviews comparing favorably to Sudoku.com | Mentions of "better than Sudoku.com", "fewer ads" or "taught me techniques" |
| Organic share of installs | ≥ 70% in year 1 |
| Ranking for long-tail keywords | Top 10 for at least 5 target keywords in tier-1 stores |

## Roadmap, risks and open questions

The app reaches the store in about 4 months, and each phase starts only once its gate metric is met.

&#91;embedded content: release roadmap · 4 phases, 3 gates\]

If a gate is missed, the team stays in the current phase and fixes that metric before moving on.

**Risks**

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Crowded Sudoku market; hard to get discovered | High | App Store Optimization around "learn Sudoku" and "Sudoku for seniors"; short demo videos; Hindi listing |
| Fewer ads lowers revenue | Medium | Rely on rewarded ads and Premium; A/B test interstitial frequency through Remote Config |
| Hint explainer is complex to build | Medium | Launch with 7 core techniques; add advanced ones in P1 |
| Low eCPM in India | Medium | Target tier-1 markets with user acquisition; treat India as an organic and brand market |
| Mini-games dilute the core experience | Low | Gate each one on usage; keep Sudoku as the Home default |
| Cheating in duels and leagues | Low | At launch, checks in the app: flag impossible solve times and move timing, and hide flagged scores from leagues. Add a small server check (Firebase Functions or a CloudKit script) only if cheating grows |

**Open questions**

- [ ] Minimum iOS 17 (needed for @Observable and SwiftData), or iOS 16 for slightly wider reach?
- [ ] Solo developer or a small team? This changes the 4-month MVP estimate.
- [ ] Which soft-launch countries: Canada plus Australia, or include India (where few people use iPhones)?
- [ ] Offer Premium at launch, or after soft-launch data?
- [ ] Is the name GridJoy free on the App Store, as a domain, and as a trademark (IP India, WIPO)?

**Sources**

- [Sudoku.com on the US App Store](https://apps.apple.com/us/app/sudoku-com-number-games/id1193508329?xs=1): rating and review count
- [Sudoku.com on the UK App Store](https://apps.apple.com/gb/app/sudoku-com-number-puzzle/id1193508329): mistake limit and "second chance" ad
- [Sudoku.com review: game stuck after ads](https://apps.apple.com/tz/app/id1193508329?l=en-gb)
- [Sudoku.com review: too many adverts](https://apps.apple.com/lc/app/sudoku-com-classic-puzzle/id1193508329)
- [Sudoku.com review: daily puzzle mistake](https://apps.apple.com/om/app/id1193508329?l=ar-eg)
- [Sudoku.com review: battery drain, 178.8 MB size](https://itunes.apple.com/pl/app/sudoku-classic-puzzle-game/id1193508329?mt=8)
- [Sudoku.com listing: 211.9 MB size](https://apps.apple.com/fi/app/sudoku-com-pulmapeli/id1193508329?l=fi)
- [Trustpilot: blank white ad screen](https://pl.trustpilot.com/review/www.easybrain.com)
- [Trustpilot: Blockudoku ad mis-taps](https://nl-be.trustpilot.com/review/www.easybrain.com)

## Sudoku gameplay mechanics

Rewards depend on difficulty, solve time, accuracy and help used, and are shown to the player as a transparent breakdown. Relaxed players never earn less than a fair share, and fast, clean solves earn up to 1.8× more. All values here are starting tuning, controlled through Remote Config.

### Difficulty levels and par times

Each difficulty has a par time, a typical solve time used for the speed bonus. Par times are recalibrated after soft launch from the median solve times of real players.

| Level | Givens | Hardest technique needed | Par time | Base coins | Score multiplier |
| --- | --- | --- | --- | --- | --- |
| Beginner | 40–45 | Naked and Hidden Singles | 6 min | 5 | ×1 |
| Easy | 36–40 | Singles only, more searching | 8 min | 10 | ×1.5 |
| Medium | 32–36 | Pairs, Pointing Pairs | 12 min | 15 | ×2 |
| Hard | 28–32 | Triples, Box-Line Reduction | 18 min | 25 | ×3 |
| Expert | 24–28 | X-Wing, Swordfish | 25 min | 40 | ×4 |
| Master | 22–26 | XY-Wing, chains, coloring | 35 min | 60 | ×5 |

Difficulty is set by the solver's hardest technique, not by the number of givens; the givens column is a guide only.

### Coin formula

```latex
\text{Coins} = \operatorname{round}(\text{Base} \times \text{Speed} \times \text{Accuracy} \times \text{Assists})
```

| Factor | Rule | Value |
| --- | --- | --- |
| Speed | Solved in 50% of par time or less | ×1.5 |
| Speed | 51–75% of par | ×1.3 |
| Speed | 76–100% of par | ×1.15 |
| Speed | Over par | ×1.0 (never a penalty) |
| Accuracy | 0 mistakes | ×1.2 |
| Accuracy | 1–2 mistakes | ×1.0 |
| Accuracy | 3 or more mistakes (only possible with the limit off) | ×0.9 |
| Assists | Each Level-2 hint | −0.1 |
| Assists | Each Level-3 hint | −0.2 |
| Assists | Auto-notes or "Fill all notes" used | −0.2 |
| Assists | Floor | Never below 0.5 |

**Extra rewards on top:** daily puzzle +30 flat; streak of 7+ days ×1.1 on all coins; watch an ad to double the final amount.

**Anti-farming:** Beginner and Easy coins halve after 10 solves in a day. Replaying a finished puzzle or a past daily puzzle earns no coins. The timer stops while the app is in the background, so time can't be gamed by leaving the app.

**Worked examples**

| Puzzle | Time vs par | Mistakes | Help used | Calculation | Coins |
| --- | --- | --- | --- | --- | --- |
| Hard | 14 min / 18 (78%) | 0 | None | 25 × 1.15 × 1.2 × 1.0 | 35 |
| Expert | 11 min / 25 (44%) | 1 | One Level-2 hint | 40 × 1.5 × 1.0 × 0.9 | 54 |
| Medium | 20 min / 12 (over par) | 2 | One Level-3 hint | 15 × 1.0 × 1.0 × 0.8 | 12 |
| Master | 30 min / 35 (86%) | 0 | None | 60 × 1.15 × 1.2 × 1.0 | 83 |

### Spending coins

A Level-2 hint costs 30 coins and a Level-3 hint costs 60, about one and a half and three Medium solves respectively. Pointing out a mistake is always free, and new players get free help while they learn. Earned and purchased coins share one wallet and never expire.

**Inside a puzzle**

| Item | Price | Limits and rules |
| --- | --- | --- |
| Level-1 hint (Nudge: "Look at row 4") | Free | Up to 3 per puzzle; lowers no rewards |
| Level-2 hint (names the technique, highlights the proving cells) | 30 coins | Lowers the Assists factor by 0.1 |
| Level-3 hint (places the number with a step-by-step explanation) | 60 coins | Lowers the Assists factor by 0.2 |
| Extra hints in the same puzzle | 4th paid hint onward costs ×1.5 (45 / 90) | Stops players from buying their way through a puzzle |
| Check my board (flags wrong cells without revealing answers) | 20 coins | Once per 5 minutes per puzzle |
| Second chance (remove the last mistake after hitting the limit) | 50 coins or one rewarded ad | Once per game |
| Learn this technique (opens the matching Academy lesson from a hint) | Free | — |
| Undo, erase, notes, pause, restart | Free | Always |

**Price rules**

- Beginner and Easy hints are half price (15 / 30), because those players are still learning.
- A hint never charges to point out a mistake. If the board has a wrong number, the hint shows it for free first.
- Premium players get 10 free hint tokens a day, used before coins. Tokens don't carry over to the next day.
- Every player gets 1 free Level-2 or Level-3 hint a day.
- New players start with 200 coins, and their first 3 puzzles have free hints of every level.
- Spends over 100 coins ask to confirm; smaller ones are one tap.

**When a player can't afford a hint,** a sheet offers:

1. Watch a rewarded ad for this hint (up to 10 ad hints a day).
2. Buy a coin pack (1,000 / 3,000 / 10,000 coins).
3. Try Premium (10 free hints a day).
4. Use a free Level-1 nudge instead.

The sheet never blocks the puzzle; closing it returns straight to the board.

**Outside a puzzle**

| Item | Price | Notes |
| --- | --- | --- |
| Streak freeze | 150 coins | Hold at most 2; Premium gets 1 free a week |
| League shield (prevents one demotion) | 200 coins | Once per week |
| Duel rematch with a fresh puzzle | Free | 20 coins to replay the same seed for revenge |
| Board theme | 500–2,000 coins | Some themes only from events |
| Number font or tile style | 300–1,000 coins | — |
| Avatar frame | 400 coins | League frames can't be bought, only earned |
| Unlock a mini-game early | 1,000 coins | Otherwise unlocks at a set player level |
| Mini-game boosts (extra row, undo 3 moves, extra time, reveal a line) | 40 coins each, or a rewarded ad | Same "can't afford" sheet as hints |

**Balance check (a typical free player, per day)**

| Earnings | Coins |
| --- | --- |
| 3 Medium puzzles, near par, no mistakes (about 21 each) | \~63 |
| Daily puzzle | 30 |
| Daily login (7-day average) | \~50 |
| Double coins with one ad on one puzzle | \~21 |
| **Total** | **\~164** |

A player who buys one Level-3 hint (60) and one Level-2 hint (30) a day still saves about 74 coins a day, so a 1,000-coin theme takes about 2 weeks. That keeps hints affordable while making cosmetics a goal worth playing for. These numbers are checked weekly in analytics: if players' average balance grows above 2,000 coins, prices or rewards are adjusted through Remote Config.

**Analytics for the economy:** coins\_earned (source, amount), coins\_spent (item, amount, puzzle difficulty), hint\_insufficient\_funds (choice taken), and a daily average-balance snapshot.

### Player levels and XP

Players earn XP for playing, and XP raises their player level, which unlocks mini-games, social features and cosmetic rewards. A typical player reaches Level 10 in about 2 weeks and Level 20 in about 7 weeks. Difficulty levels are never locked: anyone can play Master from day one.

**Three separate values, each with one job**

| Value | What it's for | Can go down? | Affected by hints? |
| --- | --- | --- | --- |
| Coins | Spending (hints, boosts, cosmetics) | Yes, when spent | Yes (Assists factor) |
| Score | Ranking in leagues, duels and leaderboards | Resets each league week | Yes (hint cells score 0) |
| XP and level | Long-term progress and unlocks | Never | No, so learners still progress |

**Earning XP**

| Action | XP |
| --- | --- |
| Finish a puzzle | 20 Beginner · 30 Easy · 40 Medium · 60 Hard · 80 Expert · 100 Master |
| Perfect finish (no mistakes, no hints) | +25% |
| First puzzle of the day | +20 |
| Daily puzzle | +50 |
| Academy lesson completed | +40 |
| Duel won / lost | +30 / +10 |
| Mini-game level finished | 10–30, by that game's difficulty |
| Replaying a finished puzzle | 0 |

**Level curve**

XP needed for the next level grows by 50 each level, so early levels come fast and later ones take steady play. There's no level cap.

```latex
\text{XP to go from level } L \text{ to } L+1 = 100 + 50 \times (L - 1)
```

| Reach level | Total XP | Typical time (about 220 XP a day) |
| --- | --- | --- |
| 5 | 700 | 3 days |
| 10 | 2,700 | 12 days |
| 20 | 10,450 | 7 weeks |
| 30 | 23,200 | 15 weeks |
| 50 | 63,700 | about 10 months |

The typical day assumes 3 Medium puzzles with no mistakes (50 XP each), the daily puzzle (50) and the first-of-day bonus (20).

**Unlocks and rewards by level**

| Level | Unlock or reward |
| --- | --- |
| Every level | +50 coins and a level-up screen |
| 3 | Friend duels; Sudoku Rush |
| 5 | Weekly leagues; first free board theme |
| 6 | Number Merge |
| 8 | Block Sudoku |
| 10 | Number Match; avatar frame; title "Thinker" |
| 15 | Nonogram; second free theme |
| 20 | Coin Drop Merge; title "Strategist" |
| 25 | Kakuro; premium font |
| 30 | Number Path; title "Master Mind" |
| 35 | Tap in Order |
| 40 | Hidden Sum |
| 50 | Gold board theme; title "Grandmaster" |
| Every 5 levels after 50 | A cosmetic reward and 250 coins |

Block Sudoku unlocks early (Level 8) because blocks are part of the app's name and pitch. Mini-games ship over time: when one launches, every player already above its unlock level gets it immediately. Any locked mini-game can be unlocked early for 1,000 coins.

**Titles:** Novice (Levels 1–4), Solver (5–9), Thinker (10–19), Strategist (20–29), Master Mind (30–49), Grandmaster (50+). Titles show on the profile, in leagues and on duel invites.

**Where players see it**

- Home: a level badge with an XP progress bar under the player's name.
- Win screen: XP earned for this puzzle, with the bar filling toward the next level.
- Level-up screen: the new level, its reward, and what unlocks at the next milestone.
- Profile: level, title, total XP and a list of upcoming unlocks.

**Analytics:** xp\_earned (source, amount), level\_up (new level, days since install), unlock\_reached (feature), unlock\_bought\_early (mini-game).

### Score (for leagues, duels and leaderboards)

Score is separate from coins. Coins are spent; score ranks players. Score rewards solving skill, so help used earns nothing.

| Event | Points |
| --- | --- |
| Correct number placed | 10 × score multiplier |
| Combo: each correct placement within 15 s of the last | +10% per step, up to +50% |
| Row, column or box completed | +50 × score multiplier |
| Number completed (all nine placed) | +30 × score multiplier |
| Mistake | Breaks the combo and costs −20 × score multiplier |
| Cell filled by a hint | 0, and breaks the combo |
| Finish bonus | (par seconds − solve seconds) × score multiplier, if positive |
| Perfect finish (no mistakes, no hints) | +20% of the total |

A "Show score" setting displays the live score at the top of the board; it is off by default so relaxed players aren't pressured.

Killer Sudoku uses the same score events and multipliers as Classic Sudoku.

**League points from mini-games.** Mini-games add a small, capped amount of League points. Each result has its own cap, and all mini-games together add at most 1,500 a day, so Sudoku solves stay the main source of League points.

| Mini-game | League points |
|---|---|
| Sudoku Rush | 30 per 4×4 and 80 per 6×6 solved, up to 500 a run |
| Number Merge | 50 + 40 per level for a level cleared (50–250); Endless: 1 per 40 points, up to 300 |
| Block Sudoku | 1 per 5 points when a game ends, up to 400 a game |
| Number Match | 60 + 35 per level for a level cleared (60–235); Endless: 1 per 5 points, up to 300 |

Practice boards, restarted boards and levels that are not cleared (Merge, Match) add no points. Mini-games not listed here add none. These values are initial tuning, controlled through Remote Config.

### Game states and rules

| State | What happens |
| --- | --- |
| New | The puzzle is generated (or loaded from the cache or daily bank); the timer starts on the first tap, not on load |
| In progress | Every move is saved; the timer runs only while the board is visible |
| Paused | The board blurs so time can't be spent looking at it; manual pause button plus automatic pause when the app goes to the background |
| Completed | Win screen with time, mistakes, hints, score and the coin breakdown (base × each multiplier) |
| Failed | Reached the mistake limit; see below |
| Abandoned | Each mode (Classic Sudoku, Killer Sudoku) keeps one unfinished game under "Continue", with no time limit. Starting a new game asks to confirm only when it would replace the unfinished game of the same mode |

**When the mistake limit is reached,** the player chooses one of:

- Second chance: remove the last mistake and continue, once per game, for one rewarded ad or 50 coins.
- Restart the same puzzle with the timer reset; coins are still earned, but the Perfect badge isn't.
- Continue in Relax mode: no limit, but no accuracy bonus and no score.
- New game.

**Notes (pencil marks)**

- Up to 9 candidates per cell, shown in a fixed 3×3 mini-grid so each number always sits in the same place.
- A note that conflicts with a placed number is shown in red when "Highlight duplicates" is on.
- Placing a number removes that candidate from its row, column and box when "Auto-remove notes" is on.
- Undo and redo cover notes as well as numbers.

**Win screen**

- Time, personal best for that difficulty, mistakes, hints used and score.
- An itemized coin breakdown, e.g. "Base 25 · Speed ×1.15 · Perfect ×1.2 = 35".
- Buttons: double coins with an ad, share result, next puzzle, and back to Home.
- An interstitial ad may show only after the player leaves the win screen, under the caps in Monetization.

### Settings page

Settings match or exceed Sudoku.com's options. Every gameplay assist can be turned off for purist play, and the Assists line on the win screen shows when an assist lowered the coins.

**Gameplay**

| Setting | Options | Default | Notes |
| --- | --- | --- | --- |
| Mistake checking | Off · Conflicts only · Auto-check | Auto-check | Off = check only when the board is full; Conflicts = flag rule breaks only; Auto-check = flag numbers that differ from the solution |
| Mistake limit | Off · 3 · 5 | 3 | Off when checking is Off; turning it off removes the Perfect bonus chance |
| Highlight duplicates | On / Off | On | Conflicting numbers turn red |
| Highlight areas | On / Off | On | Shades the selected cell's row, column and box |
| Highlight identical numbers | On / Off | On | All matching numbers and notes light up |
| Hide used numbers | On / Off | On | A number disappears from the pad once all nine are placed |
| Show remaining count | On / Off | On | Small count under each number-pad key |
| Auto-remove notes | On / Off | On | Cleans candidates when a number is placed |
| Auto-notes | On / Off | Off | Fills all candidates at the start; lowers coins (−0.2) |
| Input mode | Cell first · Number first | Cell first | Number first: pick a number, then tap cells (fast for experts) |
| Hint depth | Up to Level 3 · Up to Level 2 · Off | Up to Level 3 | Off hides the Hint button entirely |
| Show timer | On / Off | On | The timer still runs for stats and rewards when hidden |
| Show score | On / Off | Off | Live score at the top of the board |
| Confirm restart and erase all | On / Off | On | Prevents losing progress by accident |

**Display**

| Setting | Options | Default |
| --- | --- | --- |
| Theme | System · Light · Dark · True Dark · Sepia · High Contrast | System |
| Senior mode | On / Off | Off (suggested during onboarding to players aged 55+) |
| Number size | Small · Medium · Large · Extra large | Medium |
| Number font | 4 fonts; more unlockable with coins | Default |
| Board style | Classic · Soft · Paper; more unlockable | Classic |
| Highlight color | 6 color-blind-safe choices | Blue |
| Show coordinates | On / Off | Off; shows A–I and 1–9 so hint text like "row 4" is easy to follow |

**Sound, haptics and motion**

| Setting | Options | Default |
| --- | --- | --- |
| Sound effects | On / Off | On, but follows the silent switch |
| Music | On / Off | Off |
| Haptics | Off · Light · Strong | Light |
| Celebrations | Full · Simple · Off | Full; Simple when Reduce Motion is on |

**Controls**

| Setting | Options | Default |
| --- | --- | --- |
| Left-hand layout | On / Off | Off |
| Long-press a number for notes | On / Off | On |
| Apple Pencil (iPad) | Write to fill · Write small for notes · Pencil only (finger pans and selects) | Write to fill |
| Hardware keyboard (iPad) | Always on: 1–9 to place, arrows to move, N for notes, Delete to erase, Cmd-Z to undo | — |

**Notifications**

| Setting | Options | Default |
| --- | --- | --- |
| Daily puzzle reminder | Off or a chosen time | Off; offered after the 3rd session |
| Streak at risk | On / Off | On if reminders are allowed; sent 3 hours before midnight |
| League and duel results | On / Off | On if reminders are allowed |

**Account and data**

- iCloud sync on/off, Game Center status, restore purchases, and manage Premium.
- Privacy: ad tracking status (opens the iOS setting), consent choices for GDPR regions.
- Reset statistics (asks to confirm and can't be undone), language, help and FAQ, contact support, and rate the app.
