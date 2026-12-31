// what the docs know of each component's API comes from the custom elements
// manifest, which is generated from the source. see cem-plugin.js
import manifest from "../../dist/custom-elements.json";

interface ApiItem {
  name: string;
  description?: string;
  type?: { text: string };
  default?: string;
  attribute?: string;
  kind?: string;
  parameters?: ApiItem[];
  optional?: boolean;
  return?: { type?: { text: string } };
}

interface Element {
  tagName: string;
  members?: ApiItem[];
  events?: ApiItem[];
  slots?: ApiItem[];
  cssParts?: ApiItem[];
  cssProperties?: ApiItem[];
}

interface Section {
  title: string;
  items: (element: Element) => ApiItem[] | undefined;
  /** The heading of each column, and the html of its cell for a given item */
  columns: Record<string, (item: ApiItem) => string>;
}

const escape = (text = "") =>
  text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const code = (text = "") => `<code>${escape(text)}</code>`;

/** escapes the text, and treats anything in backticks as code */
const format = (text = "") =>
  escape(text).replace(/`([^`]+)`/g, "<code>$1</code>");

const signature = ({ name, parameters = [], return: returns }: ApiItem) =>
  `${name}(${parameters
    .map((p) => `${p.name}${p.optional ? "?" : ""}: ${p.type?.text}`)
    .join(", ")}) => ${returns?.type?.text ?? "void"}`;

// cells which several sections have in common
const name = (item: ApiItem) => code(item.name);
const description = (item: ApiItem) => format(item.description);
const type = (item: ApiItem) => code(item.type?.text);
const initial = (item: ApiItem) => (item.default ? code(item.default) : "-");

/** Each section of the API, in the order they are shown */
export const sections: Record<string, Section> = {
  props: {
    title: "Properties and attributes",
    items: (element) => element.members?.filter((m) => m.kind === "field"),
    columns: {
      Property: name,
      Attribute: (item) => (item.attribute ? code(item.attribute) : "-"),
      Description: description,
      Type: type,
      Default: initial,
    },
  },
  events: {
    title: "Events",
    items: (element) => element.events,
    columns: { Name: name, Description: description, Type: type },
  },
  methods: {
    title: "Methods",
    items: (element) => element.members?.filter((m) => m.kind === "method"),
    columns: {
      Name: (item) => code(signature(item)),
      Parameters: ({ parameters = [] }) =>
        parameters
          .map((p) => `${code(p.name)} - ${format(p.description)}`)
          .join("<br>") || "-",
      Description: description,
    },
  },
  cssprops: {
    title: "CSS Custom Properties",
    items: (element) => element.cssProperties,
    columns: { Name: name, Description: description, Default: initial },
  },
  parts: {
    title: "CSS Parts",
    items: (element) => element.cssParts,
    columns: { Name: name, Description: description },
  },
  slots: {
    title: "Slots",
    items: (element) => element.slots,
    columns: {
      Name: (item) => (item.name ? code(item.name) : "Default slot"),
      Description: description,
    },
  },
};

export function getElement(tag: string): Element {
  const element = (manifest.modules as { declarations: Element[] }[])
    .flatMap((m) => m.declarations)
    .find((d) => d.tagName === tag);

  if (!element) {
    throw new Error(`<${tag}> is not in the custom elements manifest`);
  }

  return element;
}
