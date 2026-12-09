// Gnome Garden: one mod with two parts. As a pane header (the app passes `pane`)
// it draws the gnome's portrait; as a layout block it draws the garden strip.

import { View } from "gpui-kit";
import { props } from "herdr";
import { Garden } from "./garden.js";
import { Header } from "./header.js";

export default class GnomeGarden extends View {
  init(initial, cx) {
    this.part = (initial ?? props())?.pane ? new Header() : new Garden();
    this.part.init?.(initial, cx);
  }

  render(cx) {
    return this.part.render(cx);
  }
}
