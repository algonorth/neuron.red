# Motion

Motion answers one question: what just happened, and where? It is quick, decelerating and quiet. Nothing loops, nothing bounces, and nothing moves on its own.

## Curves and timing

- `ease-out` (`cubic-bezier(.22,.9,.24,1)`) for anything that arrives, moves or grows. `ease-soft` (`cubic-bezier(.4,0,.2,1)`) for colour, opacity and theme.
- `dur-fast` (150ms) for hover, press and colour; `dur-base` (220ms) for menus, rows arriving and small reveals; `dur-slow` (400ms) for dialogs, panels and toasts; `dur-enter` (600ms) for a view's first render; `dur-linger` (1.6s) for a highlight fading back.

## The eight motions

| Motion | When | How | In bundle.css |
| --- | --- | --- | --- |
| rise | A view's first render | Fades in and rises 10px; blocks 60ms apart, three at most | `mq-enter` on the parent |
| pop | Menus, popovers, search results | Rises 4px and grows from 98% over `dur-base` | `mq-pop`, `mq-menu.is-open` |
| dialog | Dialogs | Rises 12px from 98% over `dur-slow`; the scrim fades in with a 6px blur | `mq-scrim`, `mq-dialog` |
| slide | Side panels and sheets | Comes in from the edge it lives on over `dur-slow`; on a wide screen the list pads to make room | `mq-panel.is-entering` |
| toast | A change confirmed | Drops 10px from above and settles from 97%; leaves fading up 6px | `mq-toast` |
| lit | The row a save, undo or move just changed | A `row-now` fill and a 3px ink bar, held for a third of `dur-linger`, then faded | `mq-lit`, `tr.is-lit` |
| ring | A control that changed because of something done elsewhere | Bumps 4% and throws one ring in its colour over 600ms | `mq-filter.is-flash`, `mq-ring` |
| draw | Charts and histories, on first render only | Bars grow from the baseline 45ms apart after a 300ms rest; timeline connectors draw upward 40ms apart | `mq-spark.is-growing`, `mq-chain.is-entering` |

## Small touches

- A chevron nudges 3px toward where it leads when its row is hovered (`mq-go`). A caret turns 180° while its menu is open (`mq-caret`).
- A control that appears when it becomes relevant, like the filter's "Show all", eases its width open over 200ms while its words slide in 40ms later, so its neighbours glide instead of jumping (`reveal`).
- When a panel switches to another item, a copy of the old contents fades out on top over 90ms while the new contents rise 4px into place (`crossfade`).
- A sticky toolbar gains glass and a shadow only once content is under it (`mq-toolbar.is-stuck`).
- A scroll area fades its edge only on the side where more is hidden (`mq-fade-b`, `mq-fade-r`, `is-cut-b`).
- Rows that arrive after a filter rise 20ms apart (`mq-arrive` with `--i`).
- Toasts wait while they are hovered or focused, the same message replaces itself, and two show at most.

## Rules

- One visible consequence per action, at the place it happened. Don't animate what the person didn't touch.
- Entrances play once, on first render. Re-renders (a filter, a sort, a live update) never replay them.
- While something loads, keep the world still: reserve its space and fade it in. Never shift the layout.
- Motion never delays input. Everything can be clicked while it moves.

## Reduced motion

With `prefers-reduced-motion: reduce`, every motion keeps its purpose and loses its travel. `bundle.css` sets `--mq-travel: 0`, so rise, pop, dialog, slide and toast become fades at 150ms, stagger and draw are skipped, and `lit` still shows, because it is colour, not movement. The Motion card has a switch that previews this.

## Helpers

These framework-free helpers pair with `bundle.css`, and each honours reduced motion. In Svelte, React or Vue, call them from an action, effect or directive.

```js
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Restart a motion: play(row, 'mq-lit'), play(filter, 'is-flash'), play(chain, 'is-entering')
export function play(el, cls) {
  if (cls) el.classList.remove(cls);
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  if (cls) el.classList.add(cls);
}

// Light the row that just changed, after bringing it into view
export function lit(row) {
  row.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  play(row, 'mq-lit');
}

// A control that comes and goes eases its width, so its neighbours glide instead of jumping.
// Give it overflow: hidden and white-space: nowrap.
export function reveal(el, show) {
  const ease = 'cubic-bezier(.2,.8,.2,1)', gap = parseFloat(getComputedStyle(el.parentElement).columnGap) || 0;
  const shut = { maxWidth: '0px', opacity: 0, marginLeft: -gap + 'px', paddingLeft: '0px', paddingRight: '0px', borderWidth: '0px' };
  el._anim?.cancel();
  if (show) {
    el.hidden = false;
    if (calm()) return;
    const w = el.getBoundingClientRect().width;
    el._anim = el.animate([shut, { maxWidth: w + 'px', opacity: 1, marginLeft: '0px' }], { duration: 200, easing: ease });
    el.lastElementChild?.animate([{ opacity: 0, transform: 'translateX(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 120, delay: 40, easing: ease, fill: 'backwards' });
  } else {
    const w = el.getBoundingClientRect().width;
    if (!w || calm()) { el.hidden = true; return; }
    el._anim = el.animate([{ maxWidth: w + 'px', opacity: 1, marginLeft: '0px' }, shut], { duration: 180, easing: ease });
    el._anim.onfinish = () => { el.hidden = true; el._anim = null; };
  }
}

// Swap a pane's contents in place: a copy of the old fades out on top while the new rises in.
// The pane needs its own background (a panel, a card).
export function crossfade(pane, update) {
  if (getComputedStyle(pane).position === 'static') pane.style.position = 'relative';
  const ghost = document.createElement('div');
  ghost.className = 'mq-ghost'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true');
  for (const child of pane.children) ghost.append(child.cloneNode(true));
  ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  update();
  pane.append(ghost);
  play(pane, 'mq-swap');
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 0 : 90, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
    .onfinish = () => ghost.remove();
}

// toast('Transfer deleted.', { action: 'Undo', then: undo })
export function toast(msg, opts = {}) {
  const host = document.querySelector('.mq-toasts')
    ?? document.body.appendChild(Object.assign(document.createElement('div'), { className: 'mq-toasts' }));
  for (const t of [...host.children]) if (t._msg === msg) t.remove();          // the same message replaces itself
  const el = document.createElement('div');
  el.className = 'mq-toast' + (opts.kind ? ' mq-toast--' + opts.kind : '');
  el.setAttribute('role', opts.kind === 'error' ? 'alert' : 'status');
  el._msg = msg;
  el.append(Object.assign(document.createElement('span'), { textContent: msg }));
  let left = opts.action ? 8000 : 4000, since = 0, timer = 0;                  // with an action, time to use it
  const dismiss = () => { clearTimeout(timer); el.classList.add('is-leaving'); setTimeout(() => el.remove(), 260); };
  if (opts.action) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'mq-toast-act', textContent: opts.action });
    b.onclick = () => { dismiss(); opts.then?.(); };
    el.append(b);
  }
  host.append(el);
  while (host.children.length > 2) host.firstElementChild.remove();           // two at most
  const arm = () => { since = performance.now(); timer = setTimeout(dismiss, left); };
  const hold = () => { clearTimeout(timer); left = Math.max(1500, left - (performance.now() - since)); };
  el.addEventListener('mouseenter', hold); el.addEventListener('mouseleave', arm);   // it waits while you read it
  el.addEventListener('focusin', hold); el.addEventListener('focusout', arm);
  arm();
  return el;
}
```
