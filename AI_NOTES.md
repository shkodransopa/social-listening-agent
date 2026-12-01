# AI notes

I used Claude as a coding assistant. It explained the tools that were new to me (Next.js
server features, Neon, Groq) and suggested code and tests; I reviewed, tested and decided
what stayed. I tested the app myself, on localhost and on the live link, and that is how I
found most of the problems below. For the app's own AI I chose Groq's free tier: I did not
want to pay for an API for a take-home, and all AI code is in `lib/ai/`, so the provider can
be swapped.

## Where it helped

- Getting started quickly with tools I had not used before.
- Trying ideas on real data before writing code, for example which search phrases find real
  life events on Bluesky.
- It checked Groq's free-tier limits on my own key (1,000 requests per day, 8,000 tokens per
  minute). 30 posts used about 2,800 tokens, so each search sends at most 40 posts to the AI.
- Tests: unit tests, and testing the AI prompts on made-up posts before using them.

## Where it got things wrong

- It started a check against the live search without asking, and that uses my free Groq
  tokens. I stopped it; now it asks before any test that calls Groq.
- On the live link the AI stopped working with "400 Failed to generate JSON". I found the
  error in the Vercel runtime log (the code logs every AI error). The AI's first guess was
  that it had run out of tokens. Running the same search locally proved the guess wrong: it
  used only 906 of the 3,000 allowed tokens and came back fine. Groq simply fails to make
  valid JSON now and then, so the code now tries exactly once more in that case
  (`retryOnJsonFailure` in `lib/ai/groq.ts`), tested with fake errors.
- Its first prompt had no date, so "lost my dad in 1967" counted as recent. Fixed by sending
  today's date.
- Testing locally with my own keywords (#art, "just got married"), I found that the AI filter
  only knew the four examples from the brief. I decided to widen it to any big life moment of
  the author.
- After a deploy, the people I approved did not appear in Leads. The cause: a change had made
  a field required, and a page opened before the deploy did not send it. Now the field is
  optional.
- The AI still misreads some posts. That is why a person reviews every message.
