# Dialog

A dialog asks for the few things only the person can supply, then gets out of the way.

## Use it
- Markup: `div.mq-scrim` > `div.mq-dialog` (`role="dialog"`, `aria-modal="true"`, labelled by its title) > `div.mq-dialog-head` (`h2.mq-title`, optional `p.mq-dialog-sub`, a close `mq-iconbtn`), `div.mq-dialog-body` of Fields, `div.mq-dialog-foot`.
- Footer: a destructive action at the far left if any (`mq-btn--danger`, then `mq-spacer`), then Cancel (`mq-btn--ghost`), then the primary, named for what it does: "Seat person", "Save", "Create floor".
- Confirmations are `mq-dialog--confirm`: one sentence that names the thing ("Delete this transfer of LT-0003?"), Cancel, and the verb.
- A blocking problem that isn't one field's fault goes in an `mq-alert` strip above the footer, with the way out as its button.

## Motion
The scrim fades in with a 6px backdrop blur; the dialog rises 12px and settles from 98% (`dialog`, `dur-slow`, `ease-out`). It closes at once.

## Rules
- Ask for as little as possible: prefill what the app knows (today's date, the current floor, the person's division), infer the rest.
- Focus lands on the first field, stays inside, and returns to the control that opened it. Esc closes. Enter in the last field saves.
- 560px wide at most, `radius-xl`, `shadow-3`. Below 480px, fields stack one per line.
