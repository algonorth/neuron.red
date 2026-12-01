# IconTile

An icon tile is a thing's kind at a glance: a 16px stroke icon in a small recessed square.

## Use it
- `span.mq-tile` (32px, `surface-2`, `line` border, `radius-sm`) leads a row for an object: a laptop, a monitor, a floor.
- `mq-tile--lg` (44px, `surface`, `shadow-1`, `radius-md`) heads a detail panel.
- `mq-tile--none` (dashed) stands for "nobody": stock, inventory, returned. It is the empty chair next to a person's avatar.
- Choose the icon from the thing's type, which the app already knows (an asset tag's prefix, a record's kind). Never ask the person to pick an icon.

## Rules
- Tiles are neutral. Colour belongs to categories, and a tile is a kind, not a category.
- One tile or one avatar per row, never both.
