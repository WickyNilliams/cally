import { expect, it } from "vitest";
import { render } from "svelte/server";
import App from "./App.svelte";

it("can be rendered on a server", () => {
  expect(render(App).body).toContain("<calendar-range");
});
