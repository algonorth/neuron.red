# Budgets

Calm is a budget. Each screen gets a small allowance of ink, colour, elevation, type and motion. Spend it on what matters and the rest of the screen goes quiet. Count these before a screen ships.

## Per screen

| What | Allowance |
| --- | --- |
| Ink-filled objects at rest | 1: the primary action, plus a list's Add button for editors (see Editing in place) |
| Type styles in view | 5 of the 8 |
| Font weights | 400, 500 and 600 |
| `shadow-3` surfaces | Only what is floating right now |
| Entrance motions | 1, on the view's first render, over 3 blocks at most |
| Toolbar | Search, the primary action, one filter and one secondary action |
| Stats | 4 figures, one of them with spark bars |

## Per row

| What | Allowance |
| --- | --- |
| Data colour marks | 1: a pill or a dot |
| Leading visual | 1: an avatar or an icon tile |
| Lines of text | 2: the name and one meta line |
| Actions visible at rest | 0: they appear on hover or focus (always on touch screens) |
| Chevrons | 1, and only if the whole row opens something |

## Per action

| What | Allowance |
| --- | --- |
| Visible consequences | 1, where the change happened: a lit row, a ring, a panel |
| Toasts | 1, with Undo when the change can be undone |
| Confirmations | None for anything undoable; one for what can't be undone |

## Rules of thumb

- Avatars stay neutral wherever a pill or dot already names the category. Colour an avatar only on a plan or map, where the category is what the eye is hunting for, and then drop the pill.
- Codes are text, not chips: `mq-code` in the meta line. Put a code in a chip only where it heads a panel.
- Keep one level of containment. Inside a card, separate with space and hairlines, not with more boxes.
- Every radius is one of the six tokens, every height is 24, 32 or 44, and every gap is on the 4px grid.
- When two things compete, remove one. If a screen still feels busy, remove colour before you remove words.
