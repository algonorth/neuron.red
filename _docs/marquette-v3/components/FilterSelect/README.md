# FilterSelect

A filter narrows a list to one category and shows, in the control itself, that the list is narrowed.

## Use it
- Markup: `div.mq-filter` > `span.mq-filter-dot`, a native `select`, a chevron `svg`. At rest the dot holds every category's colour.
- When a category is chosen, add `is-on` and that category's `mq-data-*` class: the control fills with the category's tint, takes an ink ring, and its dot turns the category colour.
- Beside it, a secondary "Show all divisions" button appears (eased open with the `reveal` helper) and undoes the filter. The list is narrowed in one place and undone in the same place.
- A category pill in a row can set the same filter. When it does, play `is-flash` on the filter: it bumps 4% and rings once in the category colour, so the eye finds where the filter lives.

## Rules
- One filter per toolbar. A second dimension goes in a menu.
- Keep room for the "Show all" button in the toolbar's layout so that choosing a category moves nothing else.
- The list's head says how narrow it is: "Transfers 7 of 18". Rows that arrive after a change use `mq-arrive`, 20ms apart.
- A native select stays a native select: it brings the keyboard, screen-reader and phone behaviour for free.
