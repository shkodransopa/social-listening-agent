# Moments

Social listening for life events. A take-home project for Amanet, a US life insurance company.

**Live app:** https://social-listening-agent-nine.vercel.app
**Demo video:** (added with the submission)

People share big life moments online: a new baby, a first home, the loss of a parent, a new
business, a wedding or retirement. These are the moments when life insurance matters. Moments finds these posts and
helps an agent start a genuine conversation, with a person in control of every message.

## What it does

1. **Search.** The agent types keywords or hashtags, or picks a Quick start event
   (New baby, Buying a house, Losing a parent, Starting a business).
2. **Find.** The app searches public posts on Bluesky through its official API.
3. **Filter.** An AI reads the posts and keeps only real, recent life moments of the author:
   the four from the brief, or another big one such as a wedding, retirement, a new job or a
   serious illness ("Other life moment"). No ads, news, jokes, roleplay, old memories or other
   people's news. Each kept post gets a tag and a short reason the agent can check.
4. **Suggest.** For the person the agent opens, the AI writes a short first message: warm,
   personal, signed with the agent's name ("Alex at Moments"), and with **no offer**. For a
   death, a serious illness or grief it writes kind words only. The signature follows the
   agent's name as they type it.
5. **Review.** The agent edits the message, asks for another version (**Regenerate**), or
   clicks **Approve & copy**: the reply is saved to Leads and copied. The agent then opens
   the post and sends the reply from their own account.
6. **Leads.** The Leads page shows who was approved and who was contacted (or skipped, if
   the agent changes their mind), and the same person is never saved twice.

**Nothing is sent automatically. A person reviews every message.**

## How it works

```mermaid
flowchart LR
  A["Agent: keywords"] --> B["POST /api/search"]
  B --> C["Bluesky search API"]
  B --> D["Groq: real life moment?"]
  D --> E["Results list"]
  E --> F["Person panel"]
  F --> G["POST /api/draft: Groq writes a message"]
  F -->|"Approve & copy"| H["/api/leads"]
  H --> I[("Neon Postgres")]
  I --> J["Leads page"]
  F -.->|"the agent sends it by hand"| K["Bluesky"]
```

- **One AI call per search.** Up to 40 posts (an equal share for each keyword) go to the AI
  in one request, and the answer must follow a strict JSON schema. The same Zod schema checks
  the answer again in our code.
- **Posts are data, not instructions.** The prompts tell the AI never to follow instructions
  inside a post. This was tested with a post that tries.
- **When the AI fails** (busy or broken answer), the app still shows the posts, unfiltered,
  with a clear note. If Groq cannot produce valid JSON, the app asks once more.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router, TypeScript) on Vercel | Frontend and API in one project, live on every push |
| UI | Tailwind CSS 4 + shadcn/ui | A clean, consistent look quickly; works on phones |
| Data source | Bluesky official API (`@atproto/api`) | Open and free. The X API is paid, Reddit needs approval for commercial use, and Facebook, Instagram, LinkedIn and TikTok do not allow (or heavily restrict) post search |
| AI | Groq free tier, `openai/gpt-oss-120b` | Free and fast, supports strict JSON output. All AI code is in `lib/ai/`, so the provider can be swapped |
| Database | Neon Postgres + plain SQL (`@neondatabase/serverless`) | One small table does not need an ORM, and every query is easy to read |
| Validation | Zod | Checks every API input and every AI answer |

## Responsible by design

- Public posts only, through an official API.
- Nothing is sent by the app. The agent copies the message and sends it from their own
  account.
- The first message makes no offer. A death, a serious illness or grief is marked
  **Sensitive** and gets kind words only.
- Only people the agent saves are stored, and any lead can be deleted.
- Every SQL value is sent as a parameter (no SQL injection), and links in Leads must point to
  `bsky.app`.

## Run it locally

You need Node.js 20.9 or newer, a Bluesky account, a Groq API key and a Neon database
(all have free plans).

```bash
git clone https://github.com/shkodransopa/social-listening-agent.git
cd social-listening-agent
npm install
cp .env.example .env.local   # on Windows PowerShell: Copy-Item .env.example .env.local
```

Fill in `.env.local`:

| Variable | What it is | Where to get it |
|---|---|---|
| `BLUESKY_HANDLE` | Your Bluesky handle, e.g. `name.bsky.social` | Your Bluesky profile |
| `BLUESKY_APP_PASSWORD` | An App Password (not your main password) | bsky.app → Settings → Privacy and security → App passwords |
| `GROQ_API_KEY` | A Groq API key | console.groq.com → API Keys |
| `DATABASE_URL` | The pooled connection string | console.neon.tech → your project → Connect |

Then create the table and start the app:

```bash
npm run db:setup   # creates the leads table (safe to run again)
npm run dev        # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Starts the app locally |
| `npm run build` / `npm start` | Builds and runs the production version |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Runs the tests (Vitest) |
| `npm run db:setup` | Creates the tables from `db/schema.sql` |

## Tests

`npm test` runs 32 tests in about 3 seconds. They never call Bluesky, Groq or the database:

- **`tests/format.test.ts`**: the helpers that show dates ("3 h ago"), initials and labels.
- **`tests/groq.test.ts`**: the second try when Groq cannot make valid JSON, and no second
  try for other errors.
- **`tests/classify.test.ts`**: the AI classification with a fake Groq: answers are matched
  to the right posts, a skipped post counts as "none", the request has today's date and
  posts cut to 300 characters, and a broken answer is refused.
- **`tests/api-validation.test.ts`**: every API route refuses wrong input with a 400 before
  it calls anything outside.

## API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/search` | `{ keywords, days }` → Bluesky search + AI filter → `{ people, filteredOut, aiError? }` |
| POST | `/api/draft` | `{ lifeEvent, name, postText, signature }` → `{ message }` |
| GET | `/api/leads` | All saved leads; `?status=approved`, or `?platform=bluesky&handle=…` for one person |
| POST | `/api/leads` | Saves an approved person: `201`, or `409` if already saved |
| PATCH | `/api/leads/[id]` | `{ status }` → changes the status (`contacted` records the time) |
| DELETE | `/api/leads/[id]` | Deletes a lead |

## Project structure

```
app/
  page.tsx              Search & review screen
  leads/page.tsx        Leads screen
  api/                  search, draft, leads, leads/[id]
components/             search card, results list, person panel, leads page
lib/
  sources/bluesky.ts    Bluesky login and search
  ai/                   Groq calls: classify.ts, draft.ts, groq.ts
  prompts.ts            All AI prompts in one place
  leads.ts              SQL for the Leads
  life-events.ts        The 4 Quick start events and their keywords
db/schema.sql           The leads table
```

## Limits

- **Bluesky only** for now. The other sources are shown in the Source menu but disabled.
- **Groq free tier:** about 1,000 requests a day and 8,000 tokens a minute. One search uses
  about 2,000 to 4,000 tokens. When the limit is reached, the app says the AI is busy.
- **The AI can be wrong**, which is why a person reviews every message. A small test with 12
  labeled posts is described in [AI_NOTES.md](AI_NOTES.md).
- **No login yet:** anyone with the link can open the Leads page. Team accounts and a rate
  limit on the AI routes are the next steps.

## AI notes

Where AI helped while building this, and where it got things wrong:
[AI_NOTES.md](AI_NOTES.md).
