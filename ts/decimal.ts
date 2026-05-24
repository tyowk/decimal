export const SCALE = 2;
export const FACTOR = 100n;

export class Decimal {
  readonly #v: bigint;

  private constructor(v: bigint) {
    this.#v = v;
  }

  static zero(): Decimal {
    return new Decimal(0n);
  }

  static fromInt(v: bigint): Decimal {
    return new Decimal(v * FACTOR);
  }

  static fromNumber(v: number): Decimal {
    const scaled = v * 100;
    const rounded = scaled >= 0 ? Math.floor(scaled + 0.5) : Math.ceil(scaled - 0.5);
    return new Decimal(BigInt(rounded));
  }

  static fromRaw(v: bigint): Decimal {
    return new Decimal(v);
  }

  static parse(s: string): Decimal {
    if (s.length === 0) throw new Error("decimal: empty string");

    let i = 0;
    const neg = s[0] === "-";
    if (neg) {
      i++;
      if (i === s.length) throw new Error("decimal: no digits");
    }

    let intPart = 0n;
    let fracPart = 0n;
    let fracDigits = 0;
    let dot = false;
    let hasDigit = false;

    for (; i < s.length; i++) {
      const c = s.charCodeAt(i);

      if (c === 46) {
        if (dot) throw new Error("decimal: multiple dots");
        dot = true;
        continue;
      }

      if (c < 48 || c > 57) {
        throw new Error(`decimal: invalid character '${s[i]}'`);
      }

      hasDigit = true;
      const d = BigInt(c - 48);

      if (!dot) {
        intPart = intPart * 10n + d;
      } else {
        if (fracDigits < SCALE) {
          fracPart = fracPart * 10n + d;
          fracDigits++;
        } else if (fracDigits === SCALE) {
          if (d >= 5n) fracPart++;
          fracDigits++;
        }
      }
    }

    if (!hasDigit) throw new Error("decimal: no digits");
    while (fracDigits < SCALE) {
      fracPart *= 10n;
      fracDigits++;
    }

    let v = intPart * FACTOR + fracPart;
    if (neg) v = -v;
    return new Decimal(v);
  }

  add(o: Decimal): Decimal {
    return new Decimal(this.#v + o.#v);
  }

  sub(o: Decimal): Decimal {
    return new Decimal(this.#v - o.#v);
  }

  mul(o: Decimal): Decimal {
    const product = this.#v * o.#v;
    const half = FACTOR / 2n;
    let rounded: bigint;
    if (product >= 0n) {
      rounded = (product + half) / FACTOR;
    } else {
      rounded = (product - half) / FACTOR;
    }
    return new Decimal(rounded);
  }

  div(o: Decimal): Decimal {
    if (o.#v === 0n) throw new Error("decimal: division by zero");

    const scaled = this.#v * FACTOR;
    const q = scaled / o.#v;
    const rem = scaled % o.#v;
    const absRem = rem < 0n ? -rem : rem;
    const absDivisor = o.#v < 0n ? -o.#v : o.#v;
    let result = q;
    if (absRem * 2n >= absDivisor) {
      const negative = this.#v < 0n !== o.#v < 0n;
      result += negative ? -1n : 1n;
    }
    return new Decimal(result);
  }

  neg(): Decimal {
    return new Decimal(-this.#v);
  }

  abs(): Decimal {
    return this.#v < 0n ? new Decimal(-this.#v) : this;
  }

  eq(o: Decimal): boolean {
    return this.#v === o.#v;
  }
  gt(o: Decimal): boolean {
    return this.#v > o.#v;
  }
  gte(o: Decimal): boolean {
    return this.#v >= o.#v;
  }
  lt(o: Decimal): boolean {
    return this.#v < o.#v;
  }
  lte(o: Decimal): boolean {
    return this.#v <= o.#v;
  }
  isZero(): boolean {
    return this.#v === 0n;
  }
  isPositive(): boolean {
    return this.#v > 0n;
  }
  isNegative(): boolean {
    return this.#v < 0n;
  }

  cmp(o: Decimal): -1 | 0 | 1 {
    if (this.#v < o.#v) return -1;
    if (this.#v > o.#v) return 1;
    return 0;
  }

  toBigInt(): bigint {
    return this.#v / FACTOR;
  }
  toRaw(): bigint {
    return this.#v;
  }
  toNumber(): number {
    return Number(this.#v) / 100;
  }

  toString(): string {
    let v = this.#v;
    const neg = v < 0n;
    if (neg) v = -v;

    const intPart = v / FACTOR;
    const fracPart = v % FACTOR;
    const fracStr = fracPart < 10n ? "0" + fracPart.toString() : fracPart.toString();

    return (neg ? "-" : "") + intPart.toString() + "." + fracStr;
  }

  toLocaleString(locale?: string, currency?: string): string {
    const opts: Intl.NumberFormatOptions = {
      minimumFractionDigits: SCALE,
      maximumFractionDigits: SCALE,
      ...(currency ? { style: "currency", currency } : {}),
    };
    return new Intl.NumberFormat(locale, opts).format(this.toNumber());
  }

  toJSON(): string {
    return this.toString();
  }

  static reviver(_key: string, value: unknown): unknown {
    if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value)) {
      try {
        return Decimal.parse(value);
      } catch {}
    }
    return value;
  }

  static sum(values: Decimal[]): Decimal {
    let total = 0n;
    for (const d of values) total += d.#v;
    return new Decimal(total);
  }

  clamp(min: Decimal, max: Decimal): Decimal {
    if (this.#v < min.#v) return min;
    if (this.#v > max.#v) return max;
    return this;
  }

  static max(a: Decimal, b: Decimal): Decimal {
    return a.#v >= b.#v ? a : b;
  }

  static min(a: Decimal, b: Decimal): Decimal {
    return a.#v <= b.#v ? a : b;
  }
}

export function d(s: string): Decimal {
  return Decimal.parse(s);
}
