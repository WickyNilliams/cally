import { render } from "vitest-browser-svelte";
import { testCalendar } from "../../shared/suite";
import App from "./App.svelte";

testCalendar(async () => {
  const screen = await render(App);
  return () => screen.unmount();
});
