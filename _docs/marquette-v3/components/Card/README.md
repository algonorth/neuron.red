# Card

A card is a white sheet on the paper: one list, one form or one object, with a head that names it.

## Use it
- Markup: `section.mq-card` > `div.mq-card-head` (`h3`, `span.mq-count`, `span.mq-card-aside`), then a `mq-list`, a table or `div.mq-card-body`, and optionally `div.mq-card-foot`.
- The head: the heading, the count right after it in `ink-3` ("7 of 18" when filtered), and a quiet note at the far right ("Newest first").
- Clickable cards (`mq-card--link`) lift to `shadow-2` and a `line-2` border on hover, and end with a chevron that nudges toward where they lead.

## Rules
- `surface`, 1px `line`, `radius-xl`, `shadow-1`. No coloured edges, no header bands.
- One level of containment: inside a card, separate with spacing and `line` rules, never with another bordered box.
- A page usually has one card. Two cards side by side must be peers (two buildings), never a card and its detail: the detail is a Panel.
