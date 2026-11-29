import { describe, expect, it } from "vitest";
import staticJsx from "./vite-plugin-static-jsx.js";

const transform = (code, id = "/src/example.tsx") =>
  staticJsx().transform(code, id)?.code;

/** Compiles some code, runs it, and returns the value of `t` */
function render(code) {
  return new Function(`${transform(code)}; return t;`)();
}

describe("static jsx", () => {
  it("compiles elements to html", () => {
    expect(render(`const t = <td part="td"><button>1</button></td>;`)).toBe(
      `<td part="td"><button>1</button></td>`,
    );
  });

  it("applies the whitespace rules of jsx to text", () => {
    const t = render(`
      const t = (
        <p>
          Hello
          world, <b>how</b> are
          you?
        </p>
      );
    `);

    expect(t).toBe("<p>Hello world, <b>how</b> are you?</p>");
  });

  it("escapes what has meaning in a template literal", () => {
    const t = render(`
      const t = <p title="\`a\` \${b}">\`c\` $ {"\${d}"}</p>;
    `);

    expect(t).toBe('<p title="`a` ${b}">`c` $ ${d}</p>');
  });

  it("escapes double quotes in attributes, but leaves entities alone", () => {
    const t = render(`const t = <p title='say "hi"' data-x="a &amp; b" />;`);
    expect(t).toBe('<p title="say &quot;hi&quot;" data-x="a &amp; b"></p>');
  });

  it("writes attributes without a value as they are", () => {
    expect(render(`const t = <input disabled />;`)).toBe("<input disabled>");
  });

  it("doesn't close void elements, but closes any other", () => {
    const t = render(`
      const t = <><input type="text" /><col /><calendar-month /><div /></>;
    `);

    expect(t).toBe(
      '<input type="text"><col><calendar-month></calendar-month><div></div>',
    );
  });

  it("interpolates expressions, as children and attribute values", () => {
    const t = render(`
      const label = "Next";
      const part = "button next";
      const t = <button part={part}>{label}</button>;
    `);

    expect(t).toBe('<button part="button next">Next</button>');
  });

  it("compiles jsx within expressions", () => {
    const t = render(`
      const cell = <td />;
      const t = <tr>{[cell, cell].join("")}</tr>;
    `);

    expect(t).toBe("<tr><td></td><td></td></tr>");
  });

  it("drops comments", () => {
    expect(render(`const t = <p>{/* a comment */}text</p>;`)).toBe(
      "<p>text</p>",
    );
  });

  it("keeps line numbers the same", () => {
    const code = `
      const t = (
        <p>
          <b>
            text
          </b>
        </p>
      );
      const after = "line 9";
    `;

    const out = transform(code);
    expect(out.split("\n").length).toBe(code.split("\n").length);
    expect(out.split("\n")[8]).toContain("line 9");
  });

  it("leaves files using another jsx runtime alone", () => {
    const code = `/** @jsxImportSource test-jsx */\nconst t = <p />;`;
    expect(transform(code)).toBeUndefined();
  });

  it("leaves files other than tsx alone", () => {
    expect(transform(`const t = 1;`, "/src/example.ts")).toBeUndefined();
  });

  it("fails on components, with the file and line", () => {
    expect(() => transform(`\nconst t = <Month />;`)).toThrow(
      "<Month> is not supported, only HTML elements are (/src/example.tsx:2)",
    );
  });

  it("fails on spread attributes, with the file and line", () => {
    expect(() => transform(`\n\nconst t = <p {...props} />;`)).toThrow(
      "Spread attributes are not supported (/src/example.tsx:3)",
    );
  });
});
