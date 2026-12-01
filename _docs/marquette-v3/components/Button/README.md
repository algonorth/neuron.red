# Button

Buttons are keys you press: white with a quiet accent edge and a small lift by default, ink for the one action the screen is for. An action that sits on a row is a link, not a key.

## Use it
- **Primary** (`mq-btn mq-btn--primary`): the single action the view exists for, such as "Add transfer" or "Seat a person". One per view at rest. It is the only ink-filled object on the screen.
- **Secondary** (`mq-btn`): everything else a person may want: "Export CSV", "Show on floor", "Draw walls". Its edge is `accent-hover` at half strength (mid-grey in Paper, a muted amber in Dusk) and turns full `accent-hover` on hover; its words stay `ink`, which keeps it apart from a link.
- **Ghost** (`mq-btn--ghost`): Cancel and other ways out ("Keep it", "Later", "Set aside"), just left of the one key they sit beside, in a footer or a confirmation asked in place.
- **Danger** (`mq-btn--danger`): red text on nothing until hovered. Put it at the far left of a dialog footer, away from Save, and confirm it.
- **Compact** (`mq-btn--sm`, 32px) inside rows, card heads and panels. Standard (44px) in toolbars and dialogs.
- **Icon buttons**: `mq-btn--icon` for a standalone square, `mq-iconbtn` for quiet row actions and close buttons.
- **Link** (`mq-link`, on a `button` or an `a`): the action a row or a line of text offers on its own ("Change", "Pause sending", "Set up"), and anything that goes somewhere. `link` text: ink blue in Paper, amber in Dusk, underlined only on hover. `mq-link--danger` turns `danger` on hover, for a row's "Disconnect" or "Remove", which is then confirmed in place.

## Where actions sit
- Each action sits on the thing it acts on. Rows carry links; keys live in a footer, a card or a form.
- A footer holds one key, with at most a ghost way out just left of it.
- Two keys of the same weight never sit side by side. Two actions of equal standing are a pair of links ("Send me a test" and "Check again", "Previous" and "Next"); a confirmation asked in place is a ghost way out and one key ("Keep it", then "Skip it").
- A link never sits beside a key. If an action in a footer is about one row, move it onto that row.
- A key or link beside words stays on their row. On a tight width the words wrap beside it and its top edge lines up with the top of the words; on one line it is centred on them (see Layout, Responsive rules).

## Words
A verb that says what happens, in sentence case: "Add transfer", "Show all divisions". End with an ellipsis only when the button opens a dialog that asks for more ("Transfer…", "Reissue…").

## Rules
- A filled key and an outlined key are the same height at each size. Every key carries a 1px border, showing on an outlined key and transparent on a filled, ghost or danger one, so two keys side by side never differ by the border. A system that sizes keys by padding instead of a set height keeps the transparent border for the same reason.
- Icons are 16px (14px on compact buttons), before the label, from the Icons set.
- Every icon-only button has an `aria-label` and a `title`; put the shortcut in the title: "Clear search (Esc)".
- Disabled buttons fade to 45% and stop responding. Prefer leaving a button enabled and explaining with a field error when pressed.
- Buttons press down 1px (`:active`). Nothing else moves.
