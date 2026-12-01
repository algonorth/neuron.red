# Timeline

A timeline is the chain of hands a thing has passed through, newest at the top, each hand-off an arrow drawn up to whoever received it.

## Use it
- Markup: `ol.mq-chain` alternating `li.mq-stop` (a holder: avatar or `mq-tile--none`, then `span.mq-stop-name`) and `li.mq-hop` (a hand-off: `span.mq-hop-num`, the date and category in `b`, the note in `span`). Put the hand-off's category class (`mq-data-*`) on its `li.mq-hop`: the line, arrowhead and number take its colour.
- Mark the current holder `is-now`: its face gets an ink ring.
- Set `--k` on every item (0 for the newest pair, counting down the chain) for the entrance stagger.

## Motion
On open, add `is-entering`: each connector draws upward (clip-path, `dur-base`), its number and arrowhead pop in 80ms later, and pairs follow 40ms apart, so the history reads itself from the present backwards. Play it on first open and when switching items, never on a re-render.

## Rules
- Show the six most recent hand-offs, then a "Show more" button. A gap in the record is a short dotted `edge` line, not a guess.
- Hops are hoverable (`hover` wash) when they lead somewhere; otherwise they are plain text.
