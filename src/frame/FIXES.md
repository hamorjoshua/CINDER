# What the frame fixes

Each of these was first worked out in an earlier game. The commits named are where.

## Built in

### Old versions piling up in storage

**What happened.** Every update saved a full new copy of the game, and the previous one usually stayed. A game updated twenty times could be keeping twenty copies.

**Why.** The worker deleted old copies only if no window was open when it took over. An update is loaded from an open window, so that moment rarely came.

**What the frame does.** Once a page has loaded, it asks the worker to delete every copy but its own. The worker declines if a second window is open or another version is still arriving, and the next launch tries again. Three smaller leaks are closed as well:

- A download that fails partway deletes the empty cache it had opened.
- The worker reads with `caches.match`. `caches.open` creates a cache when there isn't one, so an outgoing worker could bring back a copy that had just been deleted.
- Launch screens are left out of the offline copy. iOS fetches those itself, and they made up most of the files being downloaded again with every update.

All the games share one address, `hamorjoshua.github.io`, and can see each other's caches. Each cache is named with its game's full path, and the worker touches no others.

*FORD `6f8aa79` and the same change across the other games on 24 December. The failed download and the read are from AQUINAS `a60bc92`.*

### Rubber-band scrolling

**What happened.** Pulling past the top or bottom of the page, or of a panel, dragged it away from the edge and let it spring back.

**Why.** iOS does this to anything that scrolls. `overscroll-behavior: contain` looks like the answer and is not. It stops the pull from passing to the page behind, but the panel itself still bounces.

**What the frame does.** `overscroll-behavior: none` applies to every element, so a panel added later is covered. The page is locked to the height of the screen and only `main` scrolls. A test reads the game's stylesheets and fails on `contain` or `auto`.

*LUPIN `41b663b`, LEONIDAS `658e939`, ATLAS `cff9deb`. HARGREAVES and KUKULCAN had the frame's rule and still set `contain` on a panel of their own, which is why there is a test.*

### The top of the screen

**What happened.** The clock and battery sat on top of the header. With that cleared, the header's first line was still blurred. Then the strip behind the clock turned grey, or the wrong colour for the text on it.

**Why.** Three separate things. An installed game draws behind the status bar. iOS also blurs a strip just below it, which the reported safe area leaves out. And iOS 26 takes the tint for that strip from the background colours of `html` and `body`.

**What the frame does.** `header` starts with padding the height of the status bar plus a 28px buffer. The buffer applies only to an installed game held upright on a phone, and is never larger than the status bar, so it disappears where there is nothing to clear. `html` and `body` are both the header's colour, and the page's own colour is painted on `main`. The update notice and the dimming behind a dialog keep to the same limits. A test reads the game's stylesheets and fails if one gives `html` or `body` a background of its own.

*LUPIN `1ff06ce`, `07354a1` and `f01b6c1`. LIMELIGHT `11bdd41`. CINDER moved onto this frame with `body { background: var(--paper) }` still in a stylesheet, which turned the strip grey until `1c01b18`. That is why there is a test.*

### An empty band at the bottom

**What happened.** An installed game stopped short of the bottom of the screen by about the height of the status bar.

**Why.** iOS 26 can report the window as shorter than it is.

**What the frame does.** `start()` publishes the real screen height as `--screen-h` and the body stretches to it. The body is `position: absolute`, because iOS cuts `fixed` layers off at the short height. iPads are left alone, since their windows can really be smaller than the screen.

*FORD `367b9ef`.*

### Updates

A game that works offline opens its saved copy first, so a new version has to be looked for.

**What the frame does.** It looks when the game opens and whenever the game comes back to the front. The download happens in the background. If a version is waiting as the installed game opens, it loads before play starts. Otherwise a notice offers it. The current version keeps working if the download fails.

*FORD `d6e4ac7`.*

## Known, but left to the game

### Pictures going blank while scrolling

In LUPIN, a long page full of art scrolled inside a panel with `overscroll-behavior: none`, and iOS blanked the pictures as they moved. `main` is that kind of panel. The games here mostly fit the screen, so the frame keeps the simpler arrangement.

If a game does show it, LUPIN's answer was to let the page scroll instead: `html` and `body` get their natural height and `overflow`, the header becomes `position: sticky; top: 0`, and `overscroll-behavior: none` stays on `html` and `body`. *LUPIN `585548d`.*

### Pictures blinking as they come back into view

Safari decodes an off-screen picture again when it returns, and shows nothing in the meantime. `decoding="sync"` on the `<img>` stops that, and a pattern drawn with CSS gradients avoids it altogether. *LUPIN `b3670c2`.*

### Dragging and pinching

A board that is dragged or pinched needs `touch-action: none` on the board itself, or iOS takes the gesture for scrolling. The frame turns off double-tap zoom on buttons only.

## Checking on a phone

Most of this shows up only in a game added to the home screen on an iPhone, and no test here can stand in for that. The page a new game opens with reports the status bar, the buffer, the page's height against the screen's and the number of versions stored, and has a list for trying the bounce.
