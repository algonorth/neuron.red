# Table

A table is a list with columns, for records compared down the page: a log, an inventory, a roster.

## Use it
- Markup: `section.mq-card.mq-tablewrap` > card head > `table.mq-table`. Group rows are `tr.mq-table-group` with one cell spanning every column. Mark the cell that names the row `td.mq-cell-primary` and the last cell, holding `span.mq-rowacts`, `td.mq-cell-acts`.
- Header cells are `label` micro caps, sticky under the toolbar (set `--mq-sticky` to the toolbar's height).
- The item cell stacks the name over its code (`mq-cell-item`); people cells pair a small neutral avatar with the name (`mq-who`), the receiver in 600. "Nobody" (stock, returned) is a dashed `mq-tile--none` with the word in `ink-3`.
- The category is one pill per row, and the pill is a button: pressing it filters the table to that category (and flashes the FilterSelect).

## Responsive
The table responds to its card, not the viewport. Under 720px each row becomes a card: the primary cell first, the actions at its top right, and every other cell on its own line, labelled from `data-label` ("Date", "From", "To"). Give every such cell a `data-label`.

## Rules
- Row actions appear on hover or focus (always on touch screens). Never show two icon buttons on every row at rest.
- Columns that aren't needed to decide something (notes, ids) move under the name or into the detail panel.
- Dates in tabular figures, in `ink-3`, without the year inside the current year's group.
