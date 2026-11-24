import { Base, css, setAttr, template } from "../utils/base.js";
import {
  CalendarContext,
  type CalendarContextValue,
  type DayEvents,
} from "../calendar-base/calendar-context.js";
import reset from "../utils/reset.css?inline";

const option = template(<option part="option" />);

export const selectTemplate = (label: string) =>
  template(
    <>
      <label part="label" for="s">
        <slot name="label">{label}</slot>
      </label>
      <select id="s" part="select" />
    </>,
  );

export interface Option {
  label: string;
  value: string;
  disabled?: boolean;
}

/**
 * A select for changing one part of the date focused by a calendar
 */
export abstract class SelectBase<Props> extends Base<
  Props,
  {},
  Pick<DayEvents, "focusday">
> {
  static styles = css(reset);

  /** The part of the focused date which is chosen with the select */
  protected abstract unit: "month" | "year";

  /** The options to show, given the calendar's context */
  protected abstract getOptions(context: CalendarContextValue): Option[];

  constructor() {
    super();
    const ctx = this.consume(CalendarContext);
    const select = this.query<HTMLSelectElement>("select");
    const { options } = select;

    this.effect(() => {
      const items = this.getOptions(ctx);

      // the number of options can vary, so top up or trim as necessary
      while (options.length < items.length) {
        select.append(option.content.cloneNode(true));
      }
      while (options.length > items.length) {
        select.lastChild!.remove();
      }

      // most changes to the focused date leave these as they are
      items.forEach(({ label, value, disabled }, i) => {
        const el = options[i]!;
        setAttr(el, "label", label);
        setAttr(el, "value", value);
        setAttr(el, "disabled", disabled ? "" : null);
      });

      select.value = `${ctx.focusedDate.value[this.unit]}`;
    });

    select.addEventListener("change", () => {
      const { unit } = this;
      const focused = ctx.focusedDate.value;
      const diff = +select.value - focused[unit];

      // e.g. { months: 3 }
      this.emit("focusday", focused.add({ [`${unit}s`]: diff } as never), true);
    });
  }
}
