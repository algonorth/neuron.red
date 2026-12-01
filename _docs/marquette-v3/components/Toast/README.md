# Toast

A toast confirms, in a few words, a change the person just made, and offers the one follow-up that makes sense: Undo, or Show it.

## Use it
- Markup: `div.mq-toast` (`mq-toast--error`, `mq-toast--info`) > `span` message, optional `button.mq-toast-act`. Stack them in `div.mq-toasts`. The `toast()` helper in Motion builds, times and removes them.
- Ink glass in both themes (`toast`, `on-toast`), with a status dot (`status-ok`, `status-error`, `status-info`) and its halo.
- Words: past tense, naming the thing: "Transfer deleted." "Wall added." "Ron Capezzuto → desk B3." Errors say what to do: "Couldn't save. Check your connection, then try again."

## Behaviour
- It stays 4s, or 8s with an action, and waits while it is hovered or focused.
- The same message replaces itself instead of stacking. Two at most.
- Pages: bottom centre. Over a canvas: top centre, clear of the floating controls. Under an open dialog, never on top of it.
- Announce it through a live region (`role="status"`, or `role="alert"` for errors).

## Motion
Drops in 10px from above and settles from 97% (`toast`, `dur-slow`); leaves by fading up 6px.

## Rules
- Only for things the person did. The system's own news belongs in the page (an eyebrow, a count), not in a toast.
- Every destructive change that can be undone gets Undo in its toast, instead of a confirmation beforehand.
