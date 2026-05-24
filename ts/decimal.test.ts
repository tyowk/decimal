import { Decimal, d, FACTOR, SCALE } from "./decimal";

test("constants", () => {
  expect(SCALE).toBe(2);
  expect(FACTOR).toBe(100n);
});

describe("zero()", () => {
  it("is 0.00", () => {
    const z = Decimal.zero();
    expect(z.toString()).toBe("0.00");
    expect(z.toRaw()).toBe(0n);
    expect(z.isZero()).toBe(true);
  });
});

describe("fromInt()", () => {
  it.each([
    [0n, "0.00"],
    [1n, "1.00"],
    [-1n, "-1.00"],
    [1_000_000n, "1000000.00"],
  ])("fromInt(%s) = %s", (input, expected) => {
    expect(Decimal.fromInt(input).toString()).toBe(expected);
  });
});

describe("fromNumber()", () => {
  it.each([
    [0, "0.00"],
    [1.5, "1.50"],
    [-3.14, "-3.14"],
    [0.005, "0.01"],
    [0.004, "0.00"],
    [99.999, "100.00"],
    [-0.005, "-0.01"],
  ])("fromNumber(%s) = %s", (input, expected) => {
    expect(Decimal.fromNumber(input).toString()).toBe(expected);
  });
});

describe("fromRaw()", () => {
  it.each([
    [199n, "1.99"],
    [-5n, "-0.05"],
    [5n, "0.05"],
    [0n, "0.00"],
    [1n, "0.01"],
    [9n, "0.09"],
    [10n, "0.10"],
    [100n, "1.00"],
  ])("fromRaw(%s) = %s", (raw, expected) => {
    expect(Decimal.fromRaw(raw).toString()).toBe(expected);
  });
});

describe("parse() — valid", () => {
  it.each([
    ["0", "0.00"],
    ["0.00", "0.00"],
    ["1", "1.00"],
    ["1.0", "1.00"],
    ["1.00", "1.00"],
    ["1.5", "1.50"],
    ["1.99", "1.99"],
    ["-1.99", "-1.99"],
    ["-0.01", "-0.01"],
    ["0.05", "0.05"],
    ["0.50", "0.50"],
    ["100", "100.00"],
    ["9999999.99", "9999999.99"],

    ["1.005", "1.01"],
    ["1.994", "1.99"],
    ["1.995", "2.00"],
    ["0.001", "0.00"],
    ["0.009", "0.01"],
    ["-1.005", "-1.01"],
  ])("parse(%j) = %j", (input, expected) => {
    expect(d(input).toString()).toBe(expected);
  });
});

describe("parse() — invalid", () => {
  it.each([[""], ["-"], ["."], ["1.2.3"], ["1-2"], ["abc"], ["1,000"], [" 1.00"], ["1 .00"], ["--1"]])(
    "parse(%j) throws",
    (input) => {
      expect(() => d(input)).toThrow();
    },
  );
});

describe("toString() zero-padding", () => {
  it.each([
    [0n, "0.00"],
    [1n, "0.01"],
    [5n, "0.05"],
    [9n, "0.09"],
    [10n, "0.10"],
    [99n, "0.99"],
    [100n, "1.00"],
    [-1n, "-0.01"],
    [-5n, "-0.05"],
    [-100n, "-1.00"],
  ])("fromRaw(%s).toString() = %j", (raw, expected) => {
    expect(Decimal.fromRaw(raw).toString()).toBe(expected);
  });
});

describe("add()", () => {
  it.each([
    ["1.00", "2.00", "3.00"],
    ["0.10", "0.20", "0.30"],
    ["1.99", "0.01", "2.00"],
    ["-1.00", "1.00", "0.00"],
    ["-5.50", "-4.50", "-10.00"],
    ["9999999.99", "0.01", "10000000.00"],
  ])("%s + %s = %s", (a, b, expected) => {
    expect(d(a).add(d(b)).toString()).toBe(expected);
  });
});

describe("sub()", () => {
  it.each([
    ["5.00", "3.00", "2.00"],
    ["0.30", "0.10", "0.20"],
    ["1.00", "1.00", "0.00"],
    ["0.00", "1.00", "-1.00"],
    ["-1.00", "-1.00", "0.00"],
  ])("%s - %s = %s", (a, b, expected) => {
    expect(d(a).sub(d(b)).toString()).toBe(expected);
  });
});

describe("mul()", () => {
  it.each([
    ["2.00", "3.00", "6.00"],
    ["1.50", "2.00", "3.00"],
    ["0.10", "0.10", "0.01"],
    ["-2.00", "3.00", "-6.00"],
    ["-2.00", "-3.00", "6.00"],

    ["2.005", "1.00", "2.01"],
    ["2.004", "1.00", "2.00"],
    ["1.50", "1.50", "2.25"],

    ["1000000.00", "1000000.00", "1000000000000.00"],
    ["9999999.99", "9999999.99", "99999999800000.00"],
  ])("%s × %s = %s", (a, b, expected) => {
    expect(d(a).mul(d(b)).toString()).toBe(expected);
  });
});

describe("div()", () => {
  it.each([
    ["6.00", "3.00", "2.00"],
    ["2.00", "3.00", "0.67"],
    ["1.00", "3.00", "0.33"],
    ["1.00", "6.00", "0.17"],
    ["-1.00", "3.00", "-0.33"],
    ["5.00", "2.00", "2.50"],
    ["0.10", "3.00", "0.03"],
    ["100.00", "3.00", "33.33"],
    ["1.00", "1.00", "1.00"],
    ["-6.00", "-3.00", "2.00"],
  ])("%s ÷ %s = %s", (a, b, expected) => {
    expect(d(a).div(d(b)).toString()).toBe(expected);
  });

  it("throws on division by zero", () => {
    expect(() => d("1.00").div(Decimal.zero())).toThrow("decimal: division by zero");
  });
});

describe("neg()", () => {
  it("negates positive", () => expect(d("1.50").neg().toString()).toBe("-1.50"));
  it("negates negative", () => expect(d("-1.50").neg().toString()).toBe("1.50"));
  it("neg of zero stays zero", () => expect(Decimal.zero().neg().toString()).toBe("0.00"));
});

describe("abs()", () => {
  it("abs of negative", () => expect(d("-9.99").abs().toString()).toBe("9.99"));
  it("abs of positive", () => expect(d("9.99").abs().toString()).toBe("9.99"));
  it("abs of zero", () => expect(Decimal.zero().abs().toString()).toBe("0.00"));
});

describe("comparisons", () => {
  const a = d("1.00"),
    b = d("2.00"),
    c = d("1.00");

  it("lt", () => {
    expect(a.lt(b)).toBe(true);
    expect(a.lt(c)).toBe(false);
  });
  it("lte", () => {
    expect(a.lte(c)).toBe(true);
    expect(b.lte(a)).toBe(false);
  });
  it("gt", () => {
    expect(b.gt(a)).toBe(true);
    expect(b.gt(b)).toBe(false);
  });
  it("gte", () => {
    expect(b.gte(b)).toBe(true);
    expect(a.gte(c)).toBe(true);
  });
  it("eq", () => {
    expect(a.eq(c)).toBe(true);
    expect(a.eq(b)).toBe(false);
  });
  it("isZero", () => {
    expect(Decimal.zero().isZero()).toBe(true);
    expect(a.isZero()).toBe(false);
  });
  it("isPositive", () => {
    expect(b.isPositive()).toBe(true);
    expect(d("-1.00").isPositive()).toBe(false);
  });
  it("isNegative", () => {
    expect(d("-1.00").isNegative()).toBe(true);
    expect(b.isNegative()).toBe(false);
  });
  it("zero is neither positive nor negative", () => {
    expect(Decimal.zero().isPositive()).toBe(false);
    expect(Decimal.zero().isNegative()).toBe(false);
  });
});

describe("cmp()", () => {
  it("returns -1, 0, 1", () => {
    expect(d("1.00").cmp(d("2.00"))).toBe(-1);
    expect(d("2.00").cmp(d("1.00"))).toBe(1);
    expect(d("1.00").cmp(d("1.00"))).toBe(0);
  });

  it("sorts an array of Decimals", () => {
    const arr = ["3.00", "1.00", "2.00", "0.50"].map(d);
    arr.sort((a, b) => a.cmp(b));
    expect(arr.map((x) => x.toString())).toEqual(["0.50", "1.00", "2.00", "3.00"]);
  });
});

describe("accessors", () => {
  it("toBigInt truncates", () => {
    expect(d("9.99").toBigInt()).toBe(9n);
  });
  it("toRaw", () => {
    expect(d("1.23").toRaw()).toBe(123n);
  });
  it("toNumber lossy", () => {
    expect(d("1.50").toNumber()).toBe(1.5);
  });
});

describe("sum()", () => {
  it("sums an array", () => {
    const total = Decimal.sum(["10.00", "20.00", "30.00"].map(d));
    expect(total.toString()).toBe("60.00");
  });

  it("sum of empty array is zero", () => {
    expect(Decimal.sum([]).toString()).toBe("0.00");
  });
});

describe("clamp()", () => {
  const min = d("0.00"),
    max = d("100.00");
  it("below min", () => expect(d("-5.00").clamp(min, max).toString()).toBe("0.00"));
  it("above max", () => expect(d("150.00").clamp(min, max).toString()).toBe("100.00"));
  it("within range", () => expect(d("50.00").clamp(min, max).toString()).toBe("50.00"));
});

describe("max() / min()", () => {
  it("max", () => expect(Decimal.max(d("1.00"), d("2.00")).toString()).toBe("2.00"));
  it("min", () => expect(Decimal.min(d("1.00"), d("2.00")).toString()).toBe("1.00"));
});

describe("JSON", () => {
  it("toJSON emits quoted string", () => {
    const payload = { amount: d("12.34") };
    expect(JSON.stringify(payload)).toBe('{"amount":"12.34"}');
  });

  it("reviver re-hydrates Decimal fields", () => {
    const json = '{"price":"19.99","qty":3}';
    const obj = JSON.parse(json, Decimal.reviver);
    expect(obj.price).toBeInstanceOf(Decimal);
    expect(obj.price.toString()).toBe("19.99");
    expect(obj.qty).toBe(3);
  });

  it("round-trip", () => {
    const original = d("9999.99");
    const json = JSON.stringify({ v: original });
    const restored = JSON.parse(json, Decimal.reviver);
    expect(restored.v.eq(original)).toBe(true);
  });

  it("negative round-trip", () => {
    const original = d("-0.05");
    const json = JSON.stringify({ v: original });
    const restored: { v: Decimal } = JSON.parse(json, Decimal.reviver);
    expect(restored.v.toString()).toBe("-0.05");
  });
});

describe("toLocaleString()", () => {
  it("formats without currency", () => {
    const s = d("1234.56").toLocaleString("en-US");
    expect(s).toContain("1,234.56");
  });
});

describe("Invoice with tax", () => {
  it("computes subtotal, tax, total correctly", () => {
    const items = ["19.99", "5.50", "129.00"].map(d);
    const subtotal = Decimal.sum(items);
    const taxRate = d("0.10");
    const tax = subtotal.mul(taxRate);
    const total = subtotal.add(tax);

    expect(subtotal.toString()).toBe("154.49");
    expect(tax.toString()).toBe("15.45");
    expect(total.toString()).toBe("169.94");
  });
});

describe("Bill split", () => {
  it("distributes remainder to last payer", () => {
    const total = d("100.00");
    const share = total.div(Decimal.fromInt(3n));
    expect(share.toString()).toBe("33.33");

    const remainder = total.sub(share.add(share));
    expect(remainder.toString()).toBe("33.34");
  });
});

describe("Balance check", () => {
  it("rejects charge greater than balance", () => {
    const balance = d("49.99");
    const charge = d("50.00");
    expect(balance.gte(charge)).toBe(false);
    expect(balance.lt(charge)).toBe(true);
  });
});

describe("FX conversion (USD → IDR)", () => {
  it("multiplies correctly at large scale", () => {
    const usd = d("100.00");
    const rate = d("16250.50");
    expect(usd.mul(rate).toString()).toBe("1625050.00");
  });
});

describe("Running balance ledger", () => {
  it("applies debits and credits correctly", () => {
    const transactions: Array<[string, string]> = [
      ["credit", "1000.00"],
      ["debit", "250.75"],
      ["debit", "19.99"],
      ["credit", "500.00"],
      ["debit", "0.01"],
    ];

    let balance = Decimal.zero();
    for (const [type, amount] of transactions) {
      const v = d(amount);
      balance = type === "credit" ? balance.add(v) : balance.sub(v);
    }

    expect(balance.toString()).toBe("1229.25");
  });
});

describe("Percentage fee calculation", () => {
  it("calculates 2.9% + 0.30 payment processing fee", () => {
    const charge = d("50.00");
    const pctFee = charge.mul(d("0.029"));
    const flatFee = d("0.30");
    const total = pctFee.add(flatFee);

    expect(pctFee.toString()).toBe("1.50");
    expect(total.toString()).toBe("1.80");
  });
});
