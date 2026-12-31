# Design: the whole page is a road

Traffic Intelligence tracked 947 road users through a junction in Pune for 6 minutes 39 seconds. The page opens on that junction with my name painted across it and the recorded traffic driving over the letters. Everything after it is a piece of Indian road furniture, used for what it means on a real road.

If a new element can't be explained by the road or by the project it sits in, leave it out. If it could sit on any other portfolio, it isn't finished.

## Colour

Tokens live in `src/app/globals.css`. Colours come from road signs and keep their meaning. There is one committed look, with no light or dark switch.

| Token | Value | On the road | On the page |
| --- | --- | --- | --- |
| `tar`, `night` | `#131418`, `#08090c` | Tarmac, unlit road | Opening, experience, contributions, certificates |
| `paint` | `#f5f3eb` | Road marking | Text on dark, Quorum, education |
| `amber` | `#ffbe0b` | Warning, toll | SecureWallet, skills, the college bus, an award, the main action |
| `stop` | `#d91f17` | Stop, prohibition | OpenDictate, a failed check, the truck |
| `go`, `board` | `#00a35c`, `#006b43` | Highway board | The tracker benchmark |
| `info` | `#0a49a6` | Information board | About me, earlier work |

A scene fills the screen with one colour (`tone-*` sets `--bg` and `--fg`). Red over a whole scene means something went wrong or must be silent. Colour is never the only signal: there is always a sentence too.

## Type

**Anton** is tall, heavy and narrow, the way letters are painted on a road. It has one weight, 400, so never ask for a bolder one. **DM Sans** is for everything you read. **DM Mono** is only for code. All three come from Google Fonts through `next/font`.

There are four voices. Paint (Anton) is for what a crew would paint, sign lettering (DM Sans 700) is for headings inside a scene, labels (DM Sans 600, small spaced capitals) name a figure or a lane, and text (DM Sans 400) is for reading. Weight marks the few things that matter, so don't set a paragraph in bold.

DM Sans has no fixed-width figures. A number that changes while something sits beside it needs a box of its own width, like the clock in the opening.

| Style | Use |
| --- | --- |
| `<Painted>` | Lettering stretched to fill its box, as on tarmac. Outlines are baked from Anton by `scripts/bake-lettering.py`. Give two words side by side columns from `columns()`, so neither is stretched more than the other |
| `shout`, `--font-road` | Paint. Scene headings in capitals, and anything painted on a road, lorry or stone. Skills keep their own capitals |
| `subtitle` | Sign. Headings inside a scene, and the opening caption |
| `label` | Label. Units, lanes and the header’s links, 0.8125rem. Two or three words, never a sentence |
| `lead` | Text. Project descriptions |
| Body | Text, 1.0625rem |
| `note` | Text, 0.9375rem. Sources and conditions |

## Motion

`useScene` in `src/lib/scroll.ts` gives each scene two numbers: `--in`, 0 to 1 as it climbs the screen, and `--p`, 0 to 1 while it is pinned. CSS and components work from those, so scrolling back plays a scene backwards. Both default to 1, so without scripts every scene is complete.

Every scene has its own mechanic. Don't reuse one:

| Scene | Component | What moves | Where it comes from |
| --- | --- | --- | --- |
| Signal | `Signal` | Counts 3, 2, 1, then opens on green. Once per visit, and any input skips it | |
| Opening | `Junction` | Traffic over the name at real speed, a ride-along, then the climb to the whole recording | The repository's exported tracks: 844 replayed, all 947 in the long exposure |
| Overhead sign | `About` | The road scrolls beneath it while its figures roll up like an odometer | Counted from `content.ts` |
| Highway board | `TrackerBoard` | Scores fall as parts of the tracker are removed | The repository's `docs/benchmark.json` |
| Toll gate | `TollGate` | Two trucks race to spend one balance; a row lock is the barrier | Finding SW-07 and its fix |
| Height limit | `HeightLimit` | A tighter stop loads the truck until it hits the gantry | The terminal's sizing and its 1% and 20% limits. Prices are simulated |
| Hoarding | `Hoarding` | A billboard tilts up | Quorum's own screen |
| Silence zone | `SilenceZone` | Filler words fall out of the sentence | A TypeScript port of `cleaner.rs` |
| Direction boards | `Boards` | Boards stack on one pole | |
| Milestones | `Milestones` | A drive past kilometre stones that count months | The resume |
| Lanes | `Lanes` | Alternate lanes run against each other | |
| Slip road | `Contributions`, `MergeRoad` | Cars numbered after pull requests join the lane painted MAIN | Merged pull requests on GitHub |
| College route | `Education` | A bus drives the years and passes their stops. On phones it is seen from above and drives down the page | The resume |
| Number plates | `Certificates` | Plates hang from one screw and swing level | The resume |
| Truck back | `TruckBack` | OK is a horn. It sounds only when pressed | |

Scenes change over through a zebra crossing: the stripes rise first, then the gaps. A link to a section more than a screen and a half away uses the same crossing over the whole screen (`Crossing`), in the colour of the section it leads to, so nobody watches twenty screens fly past.

The traffic has rules too. It runs at real speed until the camera climbs. Nothing drives through anything else, vehicles stay on the road and turn only as far as they roll, and people have a walking step. A road user joining or leaving the footage fades. `scripts/traffic.mjs` holds the rules, and it shares its sizes with the drawing through `src/lib/junction/shapes.ts`.

With reduced motion, entrances are finished on arrival, there are no crossings, links jump straight to their section, and the traffic is a still that changes only on scroll. Otherwise the traffic has a Pause button. Without WebGL 2 a rendered still takes its place.

## Phones

Every scene works on a phone, with its own layout where it needs one. Milestones and the college route stand in a column instead of running sideways. Touch targets are at least 44px.

## Words

Plain sentences that say what a thing does. Name the project, not the category. State a limit where there is one, and never invent a figure.
