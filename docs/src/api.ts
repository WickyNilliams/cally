// what the docs know of each component's API comes from the custom elements
// manifest, which is generated from the source. see cem-plugin.js
import manifest from "../../dist/custom-elements.json";

export interface ApiItem {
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

interface Component {
  tagName: string;
  members?: ApiItem[];
  events?: ApiItem[];
  slots?: ApiItem[];
  cssParts?: ApiItem[];
  cssProperties?: ApiItem[];
}

export function getComponent(tag: string): Component {
  const component = (manifest.modules as { declarations: Component[] }[])
    .flatMap((m) => m.declarations)
    .find((d) => d.tagName === tag);

  if (!component) {
    throw new Error(`<${tag}> is not in the custom elements manifest`);
  }

  return component;
}
