# Toolbar

The toolbar holds the page's tools above its list and stays put while the list scrolls under it.

## Use it
- Markup: `div.mq-toolbar` > `div.mq-toolbar-in` > search, primary button, one filter, then `mq-push` on whatever should sit at the right.
- Order: find (search), make (the primary action), narrow (one filter and its "Show all"), take away (export). Nothing else.
- Sticky at the top of the scrolling area. Add `is-stuck` once content is under it (a scroll listener or an IntersectionObserver on a 1px marker): it turns to `page` glass with a hairline and a soft shadow. At rest it has neither.

## Responsive
- Tablets: search and the primary action on the first line; the filter and export wrap to the next.
- Phones: secondary buttons drop their labels (`.mq-btn-label`) and become 44px icon buttons with an `aria-label`.
- Short screens (560px tall or less): the toolbar stops sticking so the list keeps its rows.
