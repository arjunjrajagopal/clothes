# Clothes

Follows clothes through wash and ironing: prepared, out and returned, for each.

- **Add:** drag a garment from the cupboard onto the towel. Straight down leaves it cream; sliding left or right on the way picks a colour.
- **Move:** drag it onto a stage, or use the button under the towel to move everything. Drag it up into the cupboard to put it away.
- **Share:** the share button makes a picture of the stage on the towel, for WhatsApp. For clothes that are out, it is a copy of what was handed over.

No build step: open `index.html` through any web server. The list is kept on the phone that made it and is not shared between phones. It works without internet, and can be added to the home screen.

## Putting it into Home Board

`clothes.js` is the whole tool, and the same file runs in both places. Home Board plugs in its own shared storage with `Clothes.use({ all, apply, today })`; this page uses the built-in one (`localStorage`, key `hb-clothes-v1`). The rows are the same: `{id, item, color, state, since, x, y}`.
