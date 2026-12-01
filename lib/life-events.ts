// The 4 life events from the brief: the Quick start pills.
// The AI also finds other big life moments ("other", see lib/ai/classify.ts).
// The ids match the lifeEvent column of the Lead table (step 7).
// The keywords were tested on Bluesky and checked with the AI: we keep the
// phrases people use about their own life, not the ones used in ads or news.
export const LIFE_EVENTS = [
  {
    id: "new_baby",
    label: "New baby",
    keywords: ["born this morning", "gave birth", "newborn daughter", "newborn son"],
  },
  {
    id: "new_home",
    label: "Buying a house",
    keywords: ["we bought a house", "got the keys", "bought a house", "keys to our"],
  },
  {
    id: "loss_of_parent",
    label: "Losing a parent",
    keywords: ["lost my mom", "lost my dad", "my mom passed", "my dad passed"],
  },
  {
    id: "new_business",
    label: "Starting a business",
    keywords: [
      "my small business",
      "started my own business",
      "opened my shop",
      "my new business",
    ],
  },
];
