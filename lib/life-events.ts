// The 4 life events the app looks for.
// The ids match the lifeEvent column of the Lead table (step 7).
// The keywords were tested on Bluesky: most posts they find
// really contain the words.
export const LIFE_EVENTS = [
  {
    id: "new_baby",
    label: "New baby",
    keywords: ["new baby", "first baby", "#newborn", "brought her home"],
  },
  {
    id: "new_home",
    label: "Buying a house",
    keywords: ["bought a house", "first house", "got the keys", "#newhome"],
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
      "my new business",
      "officially open",
      "grand opening",
      "small business owner",
    ],
  },
];
