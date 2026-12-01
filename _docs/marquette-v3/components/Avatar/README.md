# Avatar

An avatar is a person's initials in a circle: neutral by default, in their category's colour only where colour is what you're scanning.

## Use it
- `span.mq-av` (32px), `mq-av--sm` (24px, in table cells), `mq-av--lg` (44px, in a detail's status block). Initials: first and last name, uppercase.
- Neutral: an 8% ink wash with `ink-2` initials. Use this in lists, tables, histories and anywhere a pill or dot already carries the category.
- Coloured: add the person's `mq-data-*` class (fill `--c`, initials `--c-on`). Only on a plan or map, where the category is the thing the eye hunts for, and then drop the row's pill.
- Face stack: `span.mq-faces` of `mq-av--sm`, three faces then "+N", each ringed in the colour behind it (`--ring`, `surface` by default, set it to the hover colour inside a hovered row). Give the stack an `aria-label` listing the names.

## Rules
- Avatars are `aria-hidden`; the name beside them is the text.
- Never mix coloured and neutral avatars in one list.
