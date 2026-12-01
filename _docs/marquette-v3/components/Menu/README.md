# Menu

A menu is a short list of choices that pops from the control that opened it and closes when one is chosen.

## Use it
- Markup: `div.mq-menu` (`role="menu"`) > optional `div.mq-menu-group` labels, `button.mq-menu-item`s (`role="menuitem"`), `hr.mq-menu-sep`. An item may lead with a 16px icon or a `mq-menu-badge`, and end with a `mq-menu-hint` count.
- Mark the current choice `aria-current="true"`: a `press` wash, 600 weight, and an ink badge.
- The trigger carries `aria-expanded`; its `mq-caret` turns 180° while open.

## Motion
Opens with `pop` (4px up, 98% scale, `dur-base`) from just below its trigger. Closes at once.

## Rules
- `surface`, `line`, `radius-lg`, `shadow-3`, a `space-2` inset: items (`radius-sm`) sit concentric inside it.
- Over live content (a canvas, a map) use `glass-2` with a 24px backdrop blur instead of `surface`.
- Arrow keys move, Enter chooses, Esc closes and returns focus to the trigger.
- Actions that change the current thing come after the choices, below a separator.
