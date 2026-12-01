# EmptyState

An empty state says what isn't here yet and offers the one step that fills it.

## Use it
- Markup: `div.mq-empty` > optional line-art `svg`, `h3` headline (`title` style), one `p`, and `div.mq-actions` with the primary action (plus at most one secondary).
- Headline: the situation in a few words: "No one here yet", "No transfers yet", "No matches".
- Line: the next step, specific to this place: "Seat the first person on this floor, or sketch the room with the wall tool." For a search with no results: "Try another name or clear the filter", with the clear action as the button.
- Line art: 1.4px strokes in `currentColor` (`ink-3`) at 35–60% opacity, an isometric plate or outline drawn from the subject. No colour, no characters.

## Rules
- Empty states sit where the content would be (inside the card), never as a page of their own.
- When other places have matches, say so and link there: "3 matches on other floors."
