# Panel

A panel shows the detail of one thing beside the list it came from: its identity, its status, its history, and what you can do next.

## Use it
- Markup: `aside.mq-panel` > `div.mq-panel-head` (`mq-tile--lg` or `mq-av--lg`, `div.mq-panel-id` with a `label` kind, the `h3` name and a `mq-panel-sub` line, then a close `mq-iconbtn`), `div.mq-panel-body`, `div.mq-panel-foot` with one or two equal buttons.
- Lead the body with a status block (`div.mq-status`): who holds it now, or what became of it. It is one fixed height (88px) whatever it says, so switching items never shifts what's below.
- When the person picks another row while the panel is open, swap the contents in place (the `crossfade` helper): the old copy fades on top over 90ms while the new content rises 4px.

## Say it once
- The `mq-panel-sub` line under the name is the one place a panel says how the thing stands and what to do next. The body never opens with a line of its own that repeats or expands it.
- Not this: a sub line "A/B test · 1 variant", then a body that starts with a bold lead-in and a sentence, "**A/B test.** Every lead gets this one email. Add a second variant to A/B test it."
- This: the sentence is the sub line. A short label, a `·`, then the sentence in full: "A/B test · Every lead gets this one email. Add a second variant to A/B test it." It takes the place of a count or a status the sentence already implies, and it may wrap.
- The body then starts with the content itself.

## Placement
- 1366px and wider: the panel stands beside the list, 16px from the page's edges, and the list pads its right side by 376px (`mq-sheet-host.has-panel`) so nothing is covered.
- Narrower: it becomes a modal sheet over a `scrim`; the page behind is inert until it closes.
- Phones (600px and below): a bottom sheet (`mq-panel--sheet`) with rounded top corners, its footer clear of the home indicator.

## Motion
Slides in from the edge it lives on (`slide`, `dur-slow`, `ease-out`); a phone sheet rises from the bottom. Body scroll fades its bottom edge (`is-cut-b`) only while more is hidden below.
