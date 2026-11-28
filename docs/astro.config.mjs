import { defineConfig } from "astro/config";
import staticJsx from "../vite-plugin-static-jsx.js";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { h } from "hastscript";

// https://astro.build/config
export default defineConfig({
  site: "https://wicky.nillia.ms",
  base: "/cally",
  trailingSlash: "always",
  devToolbar: {
    enabled: false,
  },
  vite: {
    plugins: [staticJsx()],
    optimizeDeps: {
      // the docs use cally's source. "cally" itself only appears in examples
      // of code, which vite mistakes for imports when they are in a <script>
      exclude: ["cally"],
    },
  },

  // this is used for the changelog.
  // we're importing changelog.md from the root of the repo
  // so it needs some processing to add slugs and autolinks
  markdown: {
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: "append",
          content: () => h("span.hash", "#"),
          test: ({ tagName }) => tagName === "h2",
        },
      ],
    ],
  },
});
