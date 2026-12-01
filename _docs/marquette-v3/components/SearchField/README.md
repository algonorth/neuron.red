# SearchField

The search field narrows what is on screen as you type, and says how to reach it from the keyboard.

## Use it
- Markup: `label.mq-search` > search icon `svg`, `input`, `span.mq-kbd` ("/"), `button.mq-iconbtn.mq-search-clear`. Toggle `has-text` on the label when the input has a value: the key hint gives way to a clear button.
- Placeholder names what can be found, not the verb: "Search items, tags, people or notes".
- Filter as the person types (debounced about 150ms); never ask them to press Enter.
- "/" focuses the search from anywhere outside a field; Esc clears it, and a second Esc leaves it.

## Rules
- 44px tall, `radius-md`, on `surface`, with `field-edge` and `shadow-1`. Focus turns the border to `ink` and adds `focus-halo`.
- The key hint hides on touch screens (`pointer: coarse`), where there is no key to press, and the text grows to 16px so phones don't zoom.
- Give the input an `aria-label`; the placeholder is not a label.
