import { continueRender, delayRender, staticFile } from "remotion";
const handle = delayRender("Loading brand fonts");
Promise.all(
  [
    ["Anton", "anton", 400],
    ["Inter", "inter", 500],
    ["Inter", "inter", 600],
    ["Inter", "inter", 700],
  ].map(async ([family, file, weight]) => {
    const font = new FontFace(
      String(family),
      `url(${staticFile(`fonts/${file}-latin-${weight}-normal.woff2`)})`,
      { weight: String(weight) },
    );
    await font.load();
    document.fonts.add(font);
  }),
).then(() => continueRender(handle));
