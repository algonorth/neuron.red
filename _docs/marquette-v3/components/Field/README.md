# Field

A field is a label above a 44px input, with one line of help or one line of error beneath it.

## Use it
- Markup: `div.mq-field` > `label` (with `span.mq-req` for required), then `input.mq-input`, `textarea.mq-input` or `span.mq-select` > `select.mq-input` + chevron `svg`, then `p.mq-help` or `p.mq-error`.
- Put two short fields side by side with `div.mq-fieldrow`; it stacks under 480px.
- Labels are nouns in sentence case ("Asset tag", "Date"); placeholders show an example ("e.g. Dell Latitude 5540") or "Optional". A select's empty option is a prompt ("Choose who receives it") and shows in `ink-3` until chosen.
- Help says what the app already knows ("Known tag: Dell Latitude 5540, held by Aimee Heater.") so the person doesn't retype it.

## Errors
- Validate on save, then keep the dialog open, mark the field `is-invalid` with `aria-invalid="true"`, and write the fix in one sentence: "Choose who receives it." "Pick today or an earlier date." "Desk B3 is taken. Pick an open one."
- Clear the error as soon as the person edits that field. Move focus to the first invalid field and announce it.
- Error text is `danger` on `surface` (4.8:1). Fields live on white surfaces, never directly on paper.

## Rules
- `line-2` border, `field-edge` bottom edge (the 3:1 boundary), `radius-md`. Hover darkens the border to `ink-3`; focus to `ink` with `focus-halo`.
- Read-only fields turn `surface-2`.
- On touch screens text is 16px so the page doesn't zoom on focus.
