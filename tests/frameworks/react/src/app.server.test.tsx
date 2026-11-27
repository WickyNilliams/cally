import { expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { App } from "./App";

it("can be rendered on a server", () => {
  expect(renderToString(<App />)).toContain("<calendar-range");
});
