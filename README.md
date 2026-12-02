# EkOnkar — ਅੱਖਰ ਚੱਕਰ

**The daily Punjabi word puzzle for the whole family.** A crossword / word-wheel game played in Gurmukhi, with optional English meanings and pronunciation, plus 11 more languages (English, Hindi, Mandarin Chinese, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean).

Made by Akaal Technology, British Columbia, Canada.

## Features

- **Daily puzzle**: the same puzzle for everyone each day, with a leaderboard and a **spoiler-free result to share on WhatsApp** (🟩🟨⬜ squares, time, hints, streak).
- **Streaks with freezes**: play once a day to grow your streak. Every 7-day run earns a ❄️ freeze (bank up to 2), and a freeze is used automatically if you miss a day.
- **Daily review (spaced repetition)**: every word you solve goes into your review deck and comes back after 1, 3, 7, 14, 30 and 60 days. Words you needed a hint for come back sooner.
- **Gurmukhi done right**: letter tiles keep joined (subjoined) letters together (ਪ੍ਰੀ, ਸ੍ਵ), and nukta letters (ਸ਼ ਖ਼ ਗ਼ ਜ਼ ਫ਼ ਲ਼) match however they were typed.
- **Pronunciation and meanings**: transliteration, English meaning and spoken audio for each word.
- **Levels, hints and bonus words**: 1,000+ levels across 11 languages (for example 112 in Punjabi and 241 in English), in chapters of 10 on a level map. Levels get harder in steps: more letters on the wheel and more words to find. Each level number is the same puzzle for everyone. Hand-made puzzles are mixed with levels generated from the word banks in `data/wordBanks/` (`utils/levelGenerator.ts`).
- **Pictures with meanings**: most words show a picture (emoji) next to their meaning.
- **Kids corner**: picture ABC charts with sound for all 11 languages (`data/alphabets.ts`), plus a picture-matching game that earns stars. Sheru the lion cheers kids on.
- **Courses and certificates**: a Foundations course for every language (Letters & sounds, First words, What words mean, Listening). Each lesson ends with a quiz (pass mark 70%), followed by a 20-question final test (pass mark 80%). Passing earns a certificate that can be printed, downloaded or shared. Certificates carry a check code (`utils/courses.ts`), so a shared link shows whether its details have been changed. For official verification, a server-side certificate registry is planned.
- **World of languages**: the history, writing system, speaker numbers, timeline, fun facts and spoken "hello" and "thank you" for each language (`data/languageStories.ts`).
- **Account menu**: My profile, Family & kids, Certificates, Settings, Sign-in & security, Schools & integrations, Plan & billing, Help & privacy.
- **Family profiles**: separate progress for each child on one device (`utils/familyProfiles.ts`). Only the parent profile syncs to the cloud.
- **Themes**: Auto (follows the phone's light or dark setting), Light or Dark, plus a large-text option (`utils/settings.ts`).
- **Schools**: assignment links that open a level, the daily puzzle, the Kids ABC, a course or the language history (`?lang=pa&level=5`, `?view=kids`). Links can be shared to Google Classroom or Microsoft Teams, copied for ClassDojo, Seesaw and Remind, or shown as a QR code.
- **Profile and history**: a hub for each language with a calendar, history, the player's words (with sound and mastery stars) and pronunciation.
- **Profile and history (overall)**: avatar, name, rank, stats, an activity calendar, progress for each language, and a list of finished puzzles.
- **Accounts and cloud sync** (Firebase): progress, vocabulary and leaderboard entries. Firestore rules restrict each user to their own data and require a verified email.
- **Installable and offline**: an installable web app (PWA) that keeps working without a connection.
- **Plans**: Free; Premium at $4.99/month or $34.99/year; Family (up to 6 players) at $7.99/month or $59.99/year.

## Run locally

```bash
bun install        # or npm install
bun run dev        # http://localhost:3000
bun run test       # unit tests (streaks, review, Gurmukhi, share text)
bun run typecheck
bun run build      # production build in dist/
```

## Payments

Payments go through hosted checkout links, so no secret keys are kept in the app. Copy `.env.example` to `.env.local` and paste your Stripe Payment Links:

```
VITE_CHECKOUT_PREMIUM_MONTHLY=https://buy.stripe.com/...
VITE_CHECKOUT_PREMIUM_YEARLY=...
VITE_CHECKOUT_FAMILY_MONTHLY=...
VITE_CHECKOUT_FAMILY_YEARLY=...
```

The link carries `client_reference_id=<Firebase uid>`. When a payment succeeds, a server-side Stripe webhook (Firebase Cloud Function) should set that user's `subscriptionTier`. **That webhook is not built yet.** Until it is, an unconfigured link keeps the plans page in preview mode and no card is charged.

For the iOS and Android apps, use the app stores' in-app purchase system (for example through RevenueCat). Both stores charge a 15% commission to small developers.

## Hosting on SiteGround

The app is a static site: build it, then upload the contents of `dist/` to your site's `public_html` folder. `dist/` includes an `.htaccess` that forces HTTPS, routes all pages to the app and sets caching.

Step-by-step instructions, both manual and automatic through GitHub Actions (`.github/workflows/deploy-siteground.yml`), are in the pull request that added this section. After going live, add your domain to the authorized domains list in Firebase Console > Authentication > Settings, or sign-in won't work.

## Project layout

| Path | What it is |
|---|---|
| `App.tsx` | Main app shell, game state and views |
| `components/` | Screens and widgets (WordWheel, CrosswordGrid, ReviewView, StreakBadge, plans, account…) |
| `data/` | Puzzle packs, UI strings, achievements, subscription plans |
| `utils/` | Gurmukhi text handling, streaks, spaced review, share text, daily challenge |
| `services/firebase.ts` | Auth, Firestore sync, leaderboard |
| `firestore.rules` | Security rules (see `security_spec.md`) |
| `public/` | PWA manifest, icon, offline service worker |
| `tests/` | Unit tests (`bun test`) |

## Roadmap

1. Server-side certificate registry and teacher dashboard; class rosters through Clever, ClassLink or Edlink; LTI 1.3 for LMS
1. Native-speaker review of the word banks and ABC charts (`data/wordBanks/`, `data/alphabets.ts`); more Japanese and Korean words
1. Recorded native-speaker audio for every Punjabi word (stored once in Firebase Storage)
2. 500+ puzzles checked by native speakers; festival and culture packs (Vaisakhi, Gurpurab, food, proverbs)
3. Stripe webhook plus store in-app purchases; family profiles and a family leaderboard
4. Kids mode with parental consent (US COPPA, Canada's Children's Privacy Code)
5. Roman and Shahmukhi script toggle, using human-checked spellings
6. Weekly small-group tournaments; gurdwara-school class mode
