White forms on warm paper, drawn in ink; the same forms in blue-black at dusk. Marquette v3 is a quiet interface language for tools people use all day: logs, rosters, inventories, floor plans, a shop's day. Every screen is a sheet of warm paper; the things you read or act on are white forms laid on it; everything is drawn in one near-black ink; colour is kept for data, and one ink blue for links; and small, exact motions show where each change landed. Its second theme, Dusk, is the LSC Stack app's own palette: cool, blue-cast inks on a near-black page, with one brand hue, lynx amber, as the accent.

## Principles

1. **Paper, white, ink.** Paint every screen `page`. Put anything read or acted on as a unit on `surface`: cards, fields, dialogs, panels, secondary buttons. Draw text and the primary action in `ink`. In Paper `accent` is an alias of `ink`, and the one hue that is not data is the ink blue of a link (`link`). In Dusk the accent is lynx amber, and it is the only hue that is not data.
2. **Colour is data.** Use the `data-*` hues only to encode a category people filter or scan by. Never use them for chrome, emphasis, success states or decoration. A row carries one data mark at most.
3. **One ink object per view.** At rest, the primary action is the only ink-filled thing on screen. Show selection with a `raised` chip or the warm `row-now` highlight, never a second ink fill.
4. **Only floating things cast shadows.** Blocks on the page sit on `shadow-1`. `shadow-3` belongs to what floats above the page right now: menus, panels, dialogs, toasts.
5. **Every change shows where it landed.** After an action, light the row that changed (`lit`), ring the control that changed from elsewhere (`ring`), or slide the panel in from the edge it lives on. One visible consequence per action, at the place it happened.
6. **Nothing jumps.** Reserve room for controls that come and go, keep status blocks one height, and let content make room with a transition instead of reflowing.
7. **Numbers line up.** Set every figure with `font-variant-numeric: tabular-nums`, and codes with `'tnum' 1, 'zero' 1`.

The Budgets section turns these into counts you can check before a screen ships.

## Voice

Write the way a capable colleague at the next desk would say it: plain, specific, sentence case. No exclamation marks, no emoji, no "we".

- Buttons are verbs that say what happens: "Add transfer", "Seat a person", "Show all divisions", "Export CSV". Add an ellipsis only when the button opens a dialog that asks for more: "Transfer…", "Reissue…".
- Errors give the fix in one sentence: "Choose who receives it." "Pick today or an earlier date." "Desk B3 is taken. Pick an open one."
- Toasts confirm in the past tense and name the thing: "Transfer deleted." "Wall added." "Ron Capezzuto → desk B3."
- Empty states name the situation, then the next step: "No one here yet." "Seat the first person on this floor, or sketch the room with the wall tool."
- Eyebrows carry live status, not a section name: "Last transfer Aug 11, 2026".
- Name things the way people know them: a "desk", not a "cell"; "Returned", not "Disposed/Returned".
- Let the layout explain the mechanics. A hint that teaches a canvas gesture ("Drag to move around") appears once and has a "Got it".

## Colour

- Grounds: `page` behind everything; `surface` for sheets; `surface-2` for wells inside a sheet (icon tiles, read-only fields); `field` for the fill of a text field, white in Paper wherever it sits, recessed to the page colour in Dusk.
- Text: `ink` for primary text and headings, `ink-2` for secondary text and ledes, `ink-3` for meta lines, labels, counts, placeholders and resting icons. All three hold 4.5:1 on every ground in both themes.
- Lines: `line` for card borders, dividers and table rules; `line-2` for control borders. Neither is a 3:1 edge, so every field also takes `field-edge`, a 1px bottom edge in `edge`.
- States: `hover`, then `press`, as ink washes; `raised` for the chosen segment; `row-now` with a 3px `ink` bar for a selected or just-changed row.
- Editing: `editing` fills the one part being edited in place, ringed in `editing-line`. It means "open for typing" and nothing else: never selection, hover or success.
- Danger: `danger` for destructive actions and field errors, as text on `surface` only (it is 4.35:1 on `page`). `danger-soft` behind `on-danger-soft` for alert strips in dialogs. Success: `success` on `success-soft` for paid, approved and saved, the one other state colour; never decoration.
- Links: `link` in running text and for the action a row or a line offers on its own (`mq-link`): ink blue in Paper, the theme's one hue outside data, and amber in Dusk. A link is never underlined at rest; the underline comes on hover, in the same colour. Nothing else takes `link`: a notice, a chip and a secondary button's words stay `ink`, and that button's edge is `accent-hover` at half strength, full on hover. Keyboard focus rings take `focus`.
- Glass: `glass` and `glass-2` only when chrome floats over live content (a canvas, a map, media). On paper, use `surface`.
- Data: six categorical hues, `data-blue`, `data-yellow`, `data-orange`, `data-green`, `data-berry` and `data-lilac`. Each has `on-data-*` for text on the fill and `data-*-tint` for a pale fill behind ink text; yellow, green and lilac add `-line` shades for thin strokes. Their lightness is spread so neighbours stay apart for red-green and blue-yellow colour blindness. A data colour always travels with its label, and a bare dot takes a 1px `rgba(0,0,0,.28)` edge.
- Dusk, the dark theme, keeps every role over the LSC Stack palette: `page` is ink-950, `surface` ink-900, `surface-2` ink-800, `line-2` ink-700, `ink` ink-100. Ink turns light, and the primary action becomes an amber key (`accent`) with ink-950 text; links and focus rings turn amber too. Data blue and berry lift to clear 4.9:1.

## Editing in place

Editors change text where they read it (the InlineEdit component). The text becomes a field in the same box and type, with the cursor where they clicked, and the open part turns `editing` cyan. Two ways in, one each: something new gets a button, and something already there gets a pencil on its right. The Add button ("Add section", "Add document") is a primary key above its list, the size of the page's other primary action, and opens a blank row in the list to type into; long text also opens on a click. Enter or clicking away saves, Esc puts it back, and nothing moves when editing starts. Footers put their words on the left and their actions on the right, the main action last.

An Add button is primary on purpose, so editors find it without hunting: a screen with one can carry two ink keys at rest. That is the one exception to *One ink object per view*, and it shows only to people who can edit.

## Actions

Each action sits on the thing it acts on. Rows carry links ("Change", "Pause sending", "Disconnect"); keys live in a footer, a card or a form, and a footer holds one key with at most a ghost way out just left of it ("Keep it", then "Skip it"). Two keys of the same weight never sit side by side: two actions of equal standing are a pair of links ("Previous" and "Next"), and a link never sits beside a key. If an action in a footer is about one row, move it onto that row.

## Type

Inter (variable, 400 to 700), self-hosted from `fonts/`. Three weights: 400 for prose, 500 for the interface, 600 for emphasis. Eight styles, each with one job:

| Style | Job |
| --- | --- |
| `display` | The page title, once per page, in two tones: the qualifier in `ink-3` through `em` ("Asset *transfers*"). |
| `stat` | Totals in a stat row. |
| `title` | Dialog titles and empty-state headlines. |
| `heading` | Card and panel titles, followed by a count in `ink-3`. |
| `body` | Ledes and prose in `ink-2`, 60 characters wide at most. |
| `ui` | Everything interactive and every row: 500, or 600 for names and button labels. |
| `meta` | The line under a name, help text and dates, in `ink-3`. |
| `label` | Micro caps: table headers, section and stat labels, eyebrows. Uppercase at 0.08em. |

Tighten large type (-0.03em at 46px, -0.02em at 24px, -0.015em at 17px) and leave `ui` and smaller at 0. Balance headings with `text-wrap: balance`.

## Shape

- Three heights: `control` (44px) for toolbars, fields and dialog buttons; `control-sm` (32px) inside rows, card heads and segmented controls; `chip` (24px) for pills and small avatars.
- Radii grow with size: `radius-xs` for chips and keys, `radius-sm` for 32px controls and menu items, `radius-md` for 44px controls and toasts, `radius-lg` for menus and popovers, `radius-xl` for cards, panels and dialogs, `radius-full` for avatars, dots and switches.
- Nest concentrically where an inner shape sits in an outer corner: inner radius = outer radius − inset. A `radius-md` track with a `space-1` inset holds `radius-sm` segments; a `radius-lg` menu with a `space-2` inset holds `radius-sm` items.
- Space on a 4px grid (`space-1` to `space-12`). Card and dialog insets are `space-6`; an avatar sits `space-3` from its text.

## Elevation and edges

- `shadow-1` for cards, fields and toolbar controls at rest; `shadow-2` for a clickable card on hover; `shadow-3` only for what floats.
- Buttons are keys: `lift-ink` on the primary (a highlight along its top edge and a tight drop), `lift-white` on secondary buttons, whose edge is `accent-hover` at half strength so the key still reads on a dark sheet. They press down 1px.
- A dashed border means "nothing here yet" or "nobody": the add tile, the Inventory and Returned placeholders.
- Keyboard focus is a 2px solid `focus` outline (ink in Paper, amber in Dusk) at a 2px offset on every control. Fields show focus as an `ink` border with `focus-halo`.

## Imagery

Draw illustrations as white architectural models: isometric plates with `model-top` faces, `model-left` and `model-right` sides, `model-cap` rims and a `model-grid` floor, with the hovered or current part lit `model-hot`. Empty-state art is line work: 1.4px strokes in `currentColor` (`ink-3`) at 35 to 60% opacity. No photographs, no drawings of people, and no gradients except the radial vignette behind a canvas stage.

## Iconography

Stroke icons on a 24px grid: a 2px stroke, round caps and joins, no fill, `currentColor`. Show them at 14px in compact controls, 16px in buttons, fields and rows, and 20px in 44px tiles. They rest in `ink-3` (`ink-2` inside tiles) and turn `ink` on hover. The `Icons` asset group is the set. Its uploaded copies are drawn in `ink` (#14171f) because an `<img>` can't inherit colour, so inline them in code with `stroke="currentColor"`. Lucide fills any gap at the same stroke. Every icon-only control has an `aria-label` and a `title` that names its shortcut ("Clear search (Esc)").

An app mark is an `accent` tile (30px, `radius-sm`, `lift-ink`) holding a 19px glyph drawn in 1.8px strokes; `Marks` has an example. In Dusk the tile is amber with an ink-950 glyph.

## Accessibility

- Text holds 4.5:1, and control edges, focus rings and meaningful icons hold 3:1, in both themes. Each colour's note says where it is legible.
- Everything works from the keyboard: "/" to search, Esc to step back, arrow keys in menus and pickers. Single-key shortcuts can be switched off.
- Saves, errors and filter results are announced through a live region. Focus moves to the first invalid field.
- `prefers-reduced-motion` turns every movement into a fade (see Motion).
- On touch screens: 44px targets, 16px field text, row actions always visible, keyboard hints hidden.
