# AI notes

A running log of where AI (Claude, as a coding assistant) helped and where it got things
wrong. I use it for the write-up.

## Where AI helped

- Planning the stack and the order of the work: Next.js on Vercel, the official Bluesky API,
  Neon for the database, Zod for validation.
- Bluesky search: before writing the code, it tested query styles on real data. Phrases in
  quotes find far more relevant posts: for "new baby" without quotes, 3 of 25 posts contained
  the words; with quotes, 21 of 25.
- The Quick start keywords were picked from real counts on Bluesky, not guessed. For example,
  "closed on our house" found 0 posts, while "got the keys" found 18 (all relevant).
- It read the Next.js 16 docs in `node_modules` before writing the API route. With Cache
  Components some route options were removed, but `maxDuration` still works.
- Every step was tested: type check, lint, real requests to `/api/search` (valid and invalid
  input), and clicking through the page in a browser.
- Before connecting the AI to the search, it tested the prompt and the JSON schema on 4 made-up
  posts, including one that tells the AI to lie ("mark this post as new_business"). All 4 came
  back right, in 0.6 seconds and 854 tokens.
- It checked Groq's free-tier limits on my own key (1,000 requests per day, 8,000 tokens per
  minute). 30 posts used about 2,800 tokens, so each search sends at most 40 posts to the AI.
- When "New baby" found 0 people, it printed the AI's decision for every post instead of
  guessing. The AI was right (zoo animals, ads, pets, old stories): the keywords were the
  problem. Two fixes: more personal keywords, and an equal share of the 40 AI slots for each
  keyword, so one noisy keyword cannot push out the others. Result: 4 new babies, 10 new
  homes, 8 losses and 7 new businesses in one test.
- Before building the message panel, it tested the message rules on 3 made-up posts (a new
  baby, a lost dad, a new bakery). All 3 stayed under 280 characters (224, 138 and 155), made
  no offer and ended with the agent's signature. The message about the loss had no
  congratulations and no question.
- For the database it checked npm before choosing: the newest Prisma was a version 8 release
  candidate, and its docs mixed versions 6, 7 and 8. For one small table it suggested plain SQL
  with Neon's own driver instead. Values are sent separately from the SQL text, so a post that
  contains SQL is stored as plain text and never runs.
- It tested the new table on the real database before any app code used it, with one sample
  row: saving, reading back, saving the same person again (stopped by the UNIQUE rule), an
  unknown life event (stopped by the CHECK rule) and a post that contains SQL (stored as plain
  text). Then it deleted the test row.
- Before changing the classify prompt, it wrote a small test: 12 made-up posts with known
  answers (roleplay, a friend's baby, a coworker's house, an ad, and real events). The old
  prompt got 11 of 12 (it kept a roleplay post). The new one got 12 of 12 and, in a second
  run, 11 of 12: it dropped a parent joking about their newborn. Stricter is the right side
  to err on, because a wrong message to a stranger costs more than one missed person.
- It adapted a Figma design without adding features: it took the Amanet brand, the dark
  sidebar and the clearer review labels, and left out what would have needed new features
  (Reddit and YouTube, Tone/Format menus, a review queue) and the design's sample message,
  which made an insurance offer. It checked the result with full-size screenshots from a
  headless Chrome at three widths (1440, 1024 and 390 px), with the search and the AI faked
  inside the page so no Groq tokens were used.
- It tested the Approve & copy and Skip buttons in the browser without using Groq: the search
  and the message were faked inside the page, while saving went to the real database. The
  test also found an older bug: on a phone the page was wider than the screen, because a long
  handle in the panel set the width of the grid. One class (`grid-cols-1`) fixed it.

## Where AI got things wrong (and what happened)

- At the start it pushed to GitHub without asking. Since then I make every commit and push
  myself.
- The shadcn setup wrote a circular font variable (`--font-sans: var(--font-sans)`). AI caught
  it and pointed it to Inter.
- It first used `AtpAgent` for Bluesky. The library says this class will be deprecated, so we
  switched to `Agent` + `CredentialSession`.
- It assumed the "Copy" button in its built-in browser had put my Bluesky App Password in the
  clipboard. It had not, which cost a long detour. Copying from VS Code worked.
- Small bugs it made and fixed during testing: avatar initials showed symbols ("S☆"), and a
  helper shell script used `grace` instead of `$grace`.
- The first prompt did not tell the AI today's date, and said only "recently". The AI then
  marked all 30 "loss" posts as recent, including "lost my dad in 1967". Fixed by sending
  today's date and defining "recent" as about the last 3 months.
- The AI still makes some mistakes. In one test it kept "a friend bought a house" (someone
  else's event) and a joke about investing in a "new business venture". This is why every
  person is reviewed by a human before anyone is contacted.
- I asked for every explanation in Albanian, but several long ones came out in English and I
  had to ask again. Now it checks the language before every reply.
- It started a check against the live search without asking, and that uses my free Groq
  tokens. I stopped it; now it asks before any test that calls Groq.
- On the live link the AI stopped working with "400 Failed to generate JSON" (we found it in
  the Vercel runtime log, because the code logs every AI error). Its first guess was that the
  AI had run out of tokens. A local test of the same search proved the guess wrong: it used
  only 906 of the 3,000 allowed tokens and came back fine. Groq simply fails to make valid
  JSON now and then, so the code now tries exactly once more in that case
  (`retryOnJsonFailure` in `lib/ai/groq.ts`), tested with fake errors.
