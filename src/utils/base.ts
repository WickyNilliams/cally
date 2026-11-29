import {
  computed,
  effect,
  signal,
  untracked,
  type ReadonlySignal,
  type Signal,
} from "./signals.js";

type PropType =
  | StringConstructor
  | NumberConstructor
  | BooleanConstructor
  | FunctionConstructor;

/** maps each prop to its type (for attribute conversion) and initial value */
export type PropDefs<Props> = {
  [K in keyof Props]-?: [type: PropType, initial?: Props[K]];
};

type PropSignals<Props> = { [K in keyof Props]-?: Signal<Props[K]> };

type Setup = () => void | (() => void);

/**
 * The props of a component, as exported for use in react/vue/etc
 */
export type ComponentProps<T> = { [K in keyof Partial<T>]: Partial<T>[K] } & {};

export interface Context<T> {
  /** doubles as the name of the event used to request the context */
  name: string;
  /** the value consumers see when there is no provider */
  initial: T;
}

// incremented whenever a provider is connected, which has consumers look for
// their provider again. a provider can turn up after its consumers (e.g. the
// order in which elements are defined), or end up nearer than the one found before.
const providers = signal(0);

// classes whose props have accessors on their prototype
const finalized = new WeakSet<Function>();

const TRUTHY = /^(|true|1)$/;
const toAttr = (prop: string) => prop.replace(/[A-Z]/g, "-$&").toLowerCase();
const toProp = (attr: string) =>
  attr.replace(/-(.)/g, (_, char: string) => char.toUpperCase());

/** Creates a `<template>` from a string of HTML */
export function template(html: string) {
  const el = document.createElement("template");
  el.innerHTML = html;
  return el;
}

export function css(...styles: string[]) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles.join(""));
  return sheet;
}

/** Sets (or removes, if nullish) an attribute, only touching the DOM on change */
export function setAttr(
  el: Element,
  name: string,
  value: string | number | boolean | null | undefined,
) {
  const next = value == null ? null : `${value}`;

  if (el.getAttribute(name) !== next) {
    next == null ? el.removeAttribute(name) : el.setAttribute(name, next);
  }
}

export function setText(node: Node, text: string | number) {
  if (node.textContent !== `${text}`) {
    node.textContent = `${text}`;
  }
}

/**
 * Just enough base class to serve our needs:
 *
 * - props backed by signals, settable via attributes
 * - a shadow root stamped once from a static template
 * - effects/context that follow the connected lifecycle
 */
export abstract class Base<Props = {}> extends HTMLElement {
  static props: PropDefs<any> = {};
  static template?: HTMLTemplateElement;
  static styles?: CSSStyleSheet;

  /**
   * The platform reads this once for each class, when it is defined, before
   * any instance can be created. So it is also where we create accessors for
   * the class's props, as Lit does.
   */
  static get observedAttributes() {
    if (!finalized.has(this)) {
      finalized.add(this);

      for (const name in this.props) {
        const initial = this.props[name]![1];

        Object.defineProperty(this.prototype, name, {
          get(this: Base<any>) {
            return this.$[name]!.value;
          },
          set(this: Base<any>, value) {
            this.$[name]!.value = value ?? initial;
          },
        });
      }
    }

    return Object.keys(this.props)
      .filter((name) => this.props[name]![0] != Function)
      .map(toAttr);
  }

  /** Registers the component as a custom element */
  static define(tag: string) {
    customElements.define(tag, this as unknown as CustomElementConstructor);
  }

  /** The signals backing each prop */
  protected $ = {} as PropSignals<Props>;
  protected root = this.attachShadow({ mode: "open" });

  #setup: Setup[] = [];
  #teardown: ReturnType<Setup>[] = [];

  constructor() {
    super();
    const { props, template, styles } = this.constructor as typeof Base;
    const self = this as any;

    for (const name in props) {
      self.$[name] = signal(props[name]![1]);

      // a prop may have been set before the element was upgraded
      if (Object.hasOwn(this, name)) {
        const value = self[name];
        delete self[name];
        self[name] = value;
      }
    }

    if (styles) this.root.adoptedStyleSheets = [styles];
    if (template) this.root.append(template.content.cloneNode(true));
  }

  connectedCallback() {
    this.#teardown = this.#setup.map((fn) => fn());
  }

  disconnectedCallback() {
    for (const fn of this.#teardown) fn?.();
  }

  attributeChangedCallback(attr: string, _: unknown, value: string | null) {
    const name = toProp(attr);
    const type = (this.constructor as typeof Base).props[name]![0];

    (this as any)[name] =
      value == null
        ? value
        : type == Boolean
          ? TRUTHY.test(value)
          : type == Number
            ? // null means we fall back to the initial value. a blank value
              // would otherwise be 0, as +"" is 0
              !value.trim() || isNaN(+value)
              ? null
              : +value
            : value;
  }

  /** Registers an effect which lives for as long as the element is connected */
  protected effect(fn: () => void) {
    this.#setup.push(() => effect(fn));
  }

  protected emit(type: string, detail?: unknown, bubbles?: boolean) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles }));
  }

  protected query<T extends Element>(selector: string) {
    return this.root.querySelector<T>(selector)!;
  }

  /** Makes `value` available to any descendant, including across shadow roots */
  protected provide<T>(context: Context<T>, value: T) {
    this.addEventListener(context.name, (e) => {
      // an element may provide a context which it also consumes. the target
      // would be this for anything in its shadow root too, so check the path
      if (e.composedPath()[0] === this) return;

      e.stopPropagation();
      (e as CustomEvent<(value: T) => void>).detail(value);
    });

    this.#setup.push(() => {
      untracked(() => providers.value++);
    });
  }

  /** Gets the value of the nearest provider */
  protected consume<T extends { [K in keyof T]: ReadonlySignal<unknown> }>(
    context: Context<T>,
  ): T {
    const current = signal(context.initial);

    // this is not done upon connecting, but along with all other effects.
    // by then everything that was connected in the same task is in place.
    this.effect(() => {
      let found = context.initial;
      providers.value;

      this.dispatchEvent(
        new CustomEvent(context.name, {
          bubbles: true,
          composed: true,
          detail: (value: T) => (found = value),
        }),
      );

      current.value = found;
    });

    // each of its signals forwards to those of whichever provider is found.
    // these are lazy, so only those which are read are ever evaluated
    const forwarded: Record<string, ReadonlySignal<unknown>> = {};

    for (const key in context.initial) {
      forwarded[key] = computed(() => current.value[key]!.value);
    }

    return forwarded as T;
  }
}
