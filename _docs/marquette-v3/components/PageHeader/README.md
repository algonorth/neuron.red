# PageHeader

The page head says where you are and how much is here: a live eyebrow, a two-tone title, one line of lede, and the totals.

## Use it
- Markup: `div.mq-pagehead` > a text block (`div.mq-label` eyebrow, `h2.mq-display`, `p.mq-body`) and `div.mq-stats`.
- The eyebrow carries live status, not a section name: "Last transfer Aug 11, 2026".
- The title names the subject in two tones: the noun in `ink`, its qualifier in `ink-3` via `em` ("Asset <em>transfers</em>", "Office <em>spaces</em>").
- The lede is one sentence in `ink-2`.
- Stats: at most four, each a `stat` figure over a `label`, separated by `line` hairlines under a `line-2` rule. They sit bottom-aligned at the right and move under the title below 900px.
- One stat may carry spark bars (`mq-stat--spark` + `i.mq-spark`): twelve columns that stand on the figure's baseline and top out at its cap height. Label the chart for screen readers with the month-by-month numbers.

## Motion
The bars grow from the baseline once, on first render (`is-growing`: 300ms rest, then 45ms apart). Filtering the page afterwards changes their heights with a transition, never a regrow.

## Rules
- One display title per page. Nothing above it but the app bar.
- Short screens (560px tall or less): hide the eyebrow and lede and keep the title and totals on one line.
