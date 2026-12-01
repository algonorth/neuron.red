# Layout

## The page

- The app bar (`AppBar`) is 56px, white, with a hairline below: the mark and name at the left, the views beside them.
- One gutter serves everything: 32px from 1280px up, 24px down to 700px, 16px below (`--mq-gutter`). The app bar, the page head and the content share it, so their left edges line up.
- Content is 1440px wide at most, centred (`mq-page`).
- Top to bottom: the page head (eyebrow, title and lede, with the totals at the right, bottom-aligned), the sticky toolbar, then one card holding the list. Nothing else goes above the fold.

## Detail beside the list

- From 1366px, the detail Panel stands at the right, 16px from the edges, and the list pads its right side to make room (`mq-sheet-host.has-panel`, 376px).
- Below 1366px it becomes a sheet over a `scrim`, and the page behind it is inert until it closes.
- On phones (600px and narrower) it is a bottom sheet with rounded top corners, its footer clear of the home indicator.
- The row whose detail is open is `is-selected`. Opening and closing the panel keeps the list's scroll position.

## Responsive rules

- Components respond to their container where they can. A Table becomes cards under 720px, and the page head's spark bars show only when there is room beside the figures.
- Toolbars wrap: search and the primary action first, with the filter and export on the next line on tablets. On phones, secondary actions become icon buttons.
- Stats stay in one row, set smaller on phones, and go two by two below 360px.
- A control beside words stays on the words' row at every width. Where the row is tight the words wrap beside it, whole, and the control's top edge lines up with the top of the words: it never drops under them, and it never floats at the middle of a wrapped block. While the words fit one line, the control is centred on that line.
- On short screens (560px tall or less) the page head shrinks to its title and totals, and the toolbar stops sticking, so the list keeps its rows.
- On touch screens: 44px targets, 16px field text, row actions always visible, keyboard hints hidden (`pointer: coarse`).

## Canvas stages

When the content is a canvas (a floor plan, a map), the page becomes a stage:

- Its chrome floats in `glass` pills 16px from the corners: navigation at the top left, the people or layers panel at the top right, camera controls at the bottom right, the legend at the bottom centre.
- Panels and menus over the stage take `glass-2`. Labels on the drawing use a text-shadow ring in `halo`.
- The corners hold the chrome and the centre holds the content. When a panel opens, chrome moves aside and never covers it.
- The stage's own background is a soft radial vignette from `surface` at the centre to `page` at the edges.
