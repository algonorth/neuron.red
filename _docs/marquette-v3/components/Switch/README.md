# Switch

A switch turns a setting on or off immediately, with no Save.

## Use it
- Markup: `button.mq-switch` with `role="switch"` and `aria-checked`, labelled by the setting's name and described by one plain line of why you might change it.
- The name states the thing, not the action: "Single-key shortcuts", not "Enable shortcuts".
- On: `accent` track. Off: `line-2` track. The knob slides with `ease-out` over `dur-base`.

## Rules
- Only for settings that apply at once. If the change needs confirming, it is a checkbox in a dialog.
- Put the switch at the end of its row, the text at the start.
