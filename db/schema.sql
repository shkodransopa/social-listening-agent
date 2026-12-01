-- The table for the people an agent saves (the Leads page).
-- Create it with: npm run db:setup
-- It is safe to run again: IF NOT EXISTS skips what already exists.

CREATE TABLE IF NOT EXISTS leads (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform      text NOT NULL,                   -- "bluesky"
  author_handle text NOT NULL,                   -- "jordanlee.bsky.social"
  author_name   text,                            -- can be missing
  post_url      text NOT NULL,
  post_text     text NOT NULL,
  posted_at     timestamptz NOT NULL,
  life_event    text NOT NULL
    CHECK (life_event IN ('new_baby', 'new_home', 'loss_of_parent', 'new_business', 'other')),
  sensitive     boolean NOT NULL DEFAULT false,  -- a death, illness or grief: kind words only
  message       text,                            -- the message the agent approved
  status        text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'approved', 'contacted', 'skipped')),
  contacted_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (platform, author_handle)               -- nobody is contacted twice
);

-- Makes "show me only the approved leads" fast
CREATE INDEX IF NOT EXISTS leads_status_idx ON leads (status);

-- 30 Nov: "other" life moments (a wedding, retirement...). A table made before that day
-- still has the old rule, so we swap it for the new one. Safe to run again.
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_life_event_check;
ALTER TABLE leads ADD CONSTRAINT leads_life_event_check
  CHECK (life_event IN ('new_baby', 'new_home', 'loss_of_parent', 'new_business', 'other'));
