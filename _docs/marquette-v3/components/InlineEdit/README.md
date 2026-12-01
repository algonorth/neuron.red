# InlineEdit

Editors change text where they read it: the text becomes a field in the same box and type, the cursor lands where they clicked, and the open part turns `editing` cyan. New things get a button; what's already there gets a pencil on its right.

## Use it
- Markup: give the thing that can be edited `mq-editable` and put an `mq-iconbtn mq-edit-act` after its text, on the right. When it opens, swap the text for a `textarea.mq-inline` (or `input.mq-inline`) carrying the text's own type classes, add `mq-editing` to its box, and add `p.mq-edit-note` with the keys inside it.
- Bare text with no box of its own (an answer paragraph) takes `mq-edit-bleed`, so the fill has room round it without moving the text. A whole card head takes `mq-editing mq-edit-strip`.
- Long text also opens on a click (`mq-clickedit`). Work out where the click landed with `caretPositionFromPoint` (or `caretRangeFromPoint`) and put the cursor there. If the click ended a text selection, leave it a selection: that person was copying.
- Text whose click already does something, like a card head that opens and closes, opens only from its pencil.
- To add one, use a button, never an icon: `mq-btn mq-btn--primary` above the list ("Add section", "Add document"), the same size as the page's other primary action. It opens a blank row at the top of the list, under its head row ("All sections", a table's header), typed straight into, and is disabled while that row is open. Where the list collapses on a narrow screen (a select), the row opens under it.
- To delete one, put a bin (`mq-iconbtn mq-edit-act`) beside its pencil and confirm in a line under the row: the question on the left, then Cancel, then Delete.

## States
- At rest: pencils and bins are hidden until their row is hovered or focused, and always shown on touch screens. The Add button is always shown.
- Editing: `editing` fill with a 1px `editing-line` ring. The pencil stays in place but hidden (`.mq-editable:has(.mq-editing)`), so the text wraps exactly as before. One part is open at a time.
- Error: `p.mq-edit-error` with the fix in one sentence ("There is no section 1.Z. Add it first."), just under the panel on `surface`, never on the cyan. The field stays open with what was typed.

## Keys
- One-line text: Enter saves, Esc puts it back.
- Long text: Enter starts a new line, Ctrl or ⌘ + Enter saves, Esc puts it back.
- A code before its title (a section code, a reference): Enter moves on to the title.
- Clicking away saves. A field left unchanged closes without saving; a required field left empty puts the old text back. A blank new row closes when focus leaves it.
- Opening another pencil saves the open part first. The pencil keeps focus on press (`mousedown` → `preventDefault`), so the page can't reflow under the click.

## Rules
- Adding is a button; changing is a pencil on the right of what it changes. One rule, so editors learn it once.
- No Save buttons for a single field. A new record with several fields ends in a footer: its words on the left, then Cancel, then the main action ("Add answer") last. If that action would repeat the Add button's words, name it for what it does: "Save document".
- Choices from a list (citing a source, dropping one) save at once.
- Send only the fields the open part edits, and queue saves to one record so each builds on the last.
- Every pencil has an `aria-label` naming its target ("Rename section 1.C", "Edit 1.A.1's answer"); every field has a label, visually hidden if need be.
- Source: the Policies module of DHS Hub (`PolicyCard.svelte`, `inline.js`). Full write-up with a working demo: Marquette Inline Edit Pattern.
