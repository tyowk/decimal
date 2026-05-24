# @tyowk/decimal

Fixed-point decimal arithmetic for TypeScript and Go.

Eliminates floating-point rounding errors by representing numbers as scaled integers (×100, 2 decimal places).

## TypeScript

```
npm install @tyowk/decimal
```

### Usage

```ts
import { Decimal, d } from "@tyowk/decimal";

const a = d("19.99");
const b = d("5.50");
const total = a.add(b);
console.log(total.toString()); // "25.49"

const tax = total.mul(d("0.10"));
console.log(tax.toString()); // "2.55"
```

### API

| Method | Description |
|--------|-------------|
| `Decimal.zero()` | Create 0 |
| `Decimal.fromInt(n)` | From bigint (e.g. `5n` → `"5.00"`) |
| `Decimal.fromNumber(n)` | From number with rounding |
| `Decimal.fromRaw(n)` | From raw scaled value (e.g. `199n` → `"1.99"`) |
| `Decimal.parse(s)` | Parse string |
| `d(s)` | Shortcut for `Decimal.parse()` |
| `.add(o)` / `.sub(o)` | Addition / subtraction |
| `.mul(o)` / `.div(o)` | Multiplication / division (banker's rounding) |
| `.neg()` / `.abs()` | Negation / absolute value |
| `.eq(o)` / `.gt(o)` / `.gte(o)` / `.lt(o)` / `.lte(o)` | Comparisons |
| `.cmp(o)` | Returns `-1`, `0`, or `1` |
| `.isZero()` / `.isPositive()` / `.isNegative()` | Sign checks |
| `.toString()` | Formats as `"12.34"` |
| `.toNumber()` | Convert to number (lossy) |
| `.toBigInt()` | Truncate to integer bigint |
| `.toJSON()` | String for JSON serialization |
| `Decimal.sum(arr)` | Sum an array of Decimals |
| `.clamp(min, max)` | Clamp within range |
| `Decimal.max(a, b)` / `Decimal.min(a, b)` | Max / min |

## Go

```go
import "github.com/tyowk/decimal/go"
```

### Usage

```go
a := decimal.MustParse("19.99")
b := decimal.MustParse("5.50")
total := a.Add(b)
fmt.Println(total) // "25.49"
```

## License

MIT
