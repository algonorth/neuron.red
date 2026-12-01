# AppBar

The app bar is a quiet white strip: the mark and name at the left, the app's views beside them as a segmented control.

## Use it
- Markup: `header.mq-appbar` > `h1.mq-appbar-name` (`span.mq-mark` holding a 19px glyph, then the name), then `nav.mq-seg`.
- 56px (`header`), `surface`, a `line` bottom border, no shadow. It shares the page gutter (`--mq-gutter`: 32, 24, 16px).
- The mark is an `accent` tile (30px, `radius-sm`, `lift-ink`) with a white 1.8px-stroke glyph; see the Marks assets.

## Rules
- Two to four views. Anything else (settings, the account) goes at the far right as one icon button with a menu.
- Below 420px the name hides and the mark stands alone.
