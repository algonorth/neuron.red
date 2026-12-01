# Pill

A pill names a category in its colour; a dot keys a colour to a label; a code is an identifier set in tabular figures.

## Use it
- Category pill: `span.mq-pill` (or `button.mq-pill` when it filters) with the category's `mq-data-*` class. Its fill is the category's `-tint`, its text `ink`, its dot the full colour with a 1px dark edge. Pressed (the active filter): `aria-pressed="true"` adds an inset ink ring.
- Keyed dot: `span.mq-keyed` > `span.mq-dot.mq-data-*`, the label, and an optional count in `b`. Use it in legends and breakdowns.
- Code: `span.mq-code` for asset tags and ids ("LT-0003"): Inter with tabular figures and slashed zeros, never a monospace face. Put it in a chip (`mq-code--chip`) only where it stands alone as a heading's identifier.
- Now: `span.mq-now`, the one ink badge, marking the current entry in a history.

## Rules
- One data mark per row: a pill or a dot, never both, and never alongside coloured avatars.
- A colour always travels with its label. Yellow, green and lilac fall under 3:1 as bare dots.
- Pills are 24px (`chip`), `radius-xs`, 11px/600. They never hold icons or more than two words.
