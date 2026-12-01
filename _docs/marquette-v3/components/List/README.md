# List

A list row is one thing: a face or a tile, its name, one line of facts, and at most one number, with its actions out of sight until you reach for them.

## Use it
- Markup: `ul.mq-list` > `li.mq-row` > leading `span.mq-av` or `span.mq-tile`, `span.mq-row-text` (`span.mq-row-name`, `span.mq-row-meta`), `span.mq-row-trail`, `span.mq-row-actions`.
- Group long lists under plain headings (`div.mq-group`: "August 2026").
- The meta line is facts joined by `mq-sep` dots: "WCCB · Desk A5". If the row has a category, its single data mark is a `mq-dot` before the category name.

## States
- Hover: `hover` wash. Actions (`mq-iconbtn`s) fade in and take the trailing count's place, so the row never changes width. On touch screens they are always shown.
- Selected (its detail is open): `is-selected`, the warm `row-now` fill with a 3px `ink` bar.
- Just changed (saved, undone, moved): play `mq-lit` on it: lit for a third of `dur-linger`, then faded back. Scroll it into view first if needed.
- Rows arriving after a filter: `mq-arrive` with `--i` set to the row's index (20ms apart).

## Rules
- Two lines of text at most; ellipsize the rest and put the whole in a `title`.
- Avatars stay neutral in lists. See Budgets.
- A row that opens something ends with a `mq-go` chevron and is a button or link for the keyboard.
- A settings row (one fact and the one thing you can do about it) carries that action as a `mq-link` at its right, always shown: "Change", "Pause sending". Never a key on a row; keys belong to footers, cards and forms (see Button).
