# How to Verify the Feed

What to expect on the local stack from the home page's feed. Starting the stack, the sign-ins, the reset and the numbered steps named here are in [How to Verify the Site](verify-the-site.md).

## Verification

- From a reset, signed in as `red`, the feed of Series 1, after Load more, shows Red's "Candil evolved" ("Litwick into Lampent", Litwick grey, a chevron, Lampent), Red's "Chose Litten" ("Their starter, over Snivy and Froakie", the two grey) and Blue's "Sombra · Absol" ("From the prison, over Houndour and Sharpedo"), and no capture post of Blue's Absol; `GET /api/feed?series=1` gives each a `link` with its `pid`.
- From a reset, signed in as `red` on `/`, with `document.visibilityState` stood in as `hidden` by `browser_evaluate`, a `capture` row written into `series_event` by hand shows on the page within about 4 seconds with one `GET /api/feed` and the title reads "(1) Enbraile Pokémon"; a `feed_reaction` row added by hand shows its 🔥 on that post the same way, the title still "(1)"; `visible` again puts the title back.
- From a reset, signed in as `red`, the feed shows 30 posts, and Load more under the last adds 30, 30 and then 5, 95 in all, and goes; `GET /api/feed?before=abc` answers 400; Blue picked in the trainer strip shows Blue's posts alone, and Series 3 with it "No posts yet" with Clear filters; Custom range… from seven to five days ago shows only those three days' headings and the select reads that range; Series 1's gym posts draw Pokémon Añil's own badges and Hidden test's Pokémon Z's, and You reads "Hidden test · Gym 4" beside Z's fourth badge; and a Swablu or Starly hovers above its shadow where Hariyama and Gardevoir stand on theirs.
