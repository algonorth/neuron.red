# SegmentedControl

A segmented control switches between two to four peers in place: views in the app bar, a list's scope, a canvas's tool.

## Use it
- Markup: `div.mq-seg` holding `button`s. Mark the chosen one with `aria-selected="true"` (tabs), `aria-pressed="true"` (tools) or `aria-current="page"` (navigation).
- The track is a `hover` wash; the chosen segment is a `raised` chip with `lift-white` and a `line` ring. It is never ink: ink is for the primary action.
- Segments stretch to equal widths. Keep labels to one or two words; add a 14px icon only when every segment has one.

## Rules
- Two to four segments. More than four is a menu.
- Switching is instant and keeps the user's place: the list scrolls to where it was, filters stay set.
- The track (`radius-md`, `space-1` inset) and the chips (`radius-sm`) are concentric. Keep that pairing if you resize it.
