import { expect, it } from "vitest";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

// vue can't render v-model on anything other than form elements on a server
it("can't render v-model on a server", async () => {
  await expect(import("./App.vue")).rejects.toThrow(
    "v-model can only be used on <input>, <textarea> and <select> elements",
  );
});

it("can render listeners on a server", async () => {
  const { default: App } = await import("./AppListeners.vue");

  expect(await renderToString(createSSRApp(App))).toContain("<calendar-range");
});
