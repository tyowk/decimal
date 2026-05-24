package decimal

import (
	"errors"
	"math/bits"
	"strconv"
	"unsafe"
)

const (
	Scale  = 2
	Factor = int64(100)
)

type Decimal struct {
	value int64
}

func Zero() Decimal           { return Decimal{} }
func FromInt(v int64) Decimal { return Decimal{value: v * Factor} }
func FromRaw(v int64) Decimal { return Decimal{value: v} }

func FromFloat(v float64) Decimal {
	scaled := v * float64(Factor)
	i := int64(scaled)
	if scaled-float64(i) >= 0.5 {
		i++
	} else if float64(i)-scaled > 0.5 {
		i--
	}
	return Decimal{value: i}
}

func Parse(s string) (Decimal, error) {
	if len(s) == 0 {
		return Decimal{}, errors.New("decimal: empty string")
	}

	i := 0
	neg := s[0] == '-'
	if neg {
		i++
		if i == len(s) {
			return Decimal{}, errors.New("decimal: no digits")
		}
	}

	var intPart, fracPart int64
	var fracDigits int
	dot := false
	hasDigit := false

	for ; i < len(s); i++ {
		c := s[i]
		if c == '.' {
			if dot {
				return Decimal{}, errors.New("decimal: multiple dots")
			}
			dot = true
			continue
		}
		if c < '0' || c > '9' {
			return Decimal{}, errors.New("decimal: invalid character")
		}
		hasDigit = true
		d := int64(c - '0')
		if !dot {
			intPart = intPart*10 + d
		} else {
			switch fracDigits {
			case 0, 1:
				fracPart = fracPart*10 + d
				fracDigits++
			case Scale:
				if d >= 5 {
					fracPart++
				}
				fracDigits++
			default:
			}
		}
	}

	if !hasDigit {
		return Decimal{}, errors.New("decimal: no digits")
	}
	for fracDigits < Scale {
		fracPart *= 10
		fracDigits++
	}

	v := intPart*Factor + fracPart
	if neg {
		v = -v
	}
	return Decimal{value: v}, nil
}

func MustParse(s string) Decimal {
	v, err := Parse(s)
	if err != nil {
		panic(err)
	}
	return v
}

//go:nosplit
func (d Decimal) Add(o Decimal) Decimal {
	r := d.value + o.value
	if (d.value^r)&(o.value^r) < 0 {
		panic("decimal: Add overflow")
	}
	return Decimal{value: r}
}

//go:nosplit
func (d Decimal) Sub(o Decimal) Decimal {
	r := d.value - o.value
	if (d.value^o.value)&(d.value^r) < 0 {
		panic("decimal: Sub overflow")
	}
	return Decimal{value: r}
}

//go:nosplit
func (d Decimal) Mul(o Decimal) Decimal {
	negResult := (d.value < 0) != (o.value < 0)
	a := absInt64(d.value)
	b := absInt64(o.value)
	hi, lo := bits.Mul64(uint64(a), uint64(b))
	const half = uint64(Factor / 2)
	lo2, carry := bits.Add64(lo, half, 0)
	hi2 := hi + carry
	q, _ := bits.Div64(hi2, lo2, uint64(Factor))
	result := int64(q)
	if negResult && result != 0 {
		result = -result
	}
	return Decimal{value: result}
}

//go:nosplit
func (d Decimal) Div(o Decimal) Decimal {
	if o.value == 0 {
		panic("decimal: division by zero")
	}
	negResult := (d.value < 0) != (o.value < 0)
	a := absInt64(d.value)
	b := absInt64(o.value)
	hi, lo := bits.Mul64(uint64(a), uint64(Factor))
	q, rem := bits.Div64(hi, lo, uint64(b))
	if rem*2 >= uint64(b) {
		q++
	}

	result := int64(q)
	if negResult && result != 0 {
		result = -result
	}
	return Decimal{value: result}
}

func (d Decimal) Neg() Decimal { return Decimal{value: -d.value} }

func (d Decimal) Abs() Decimal {
	if d.value < 0 {
		return Decimal{value: -d.value}
	}
	return d
}

func (d Decimal) Equal(o Decimal) bool          { return d.value == o.value }
func (d Decimal) Greater(o Decimal) bool        { return d.value > o.value }
func (d Decimal) GreaterOrEqual(o Decimal) bool { return d.value >= o.value }
func (d Decimal) Less(o Decimal) bool           { return d.value < o.value }
func (d Decimal) LessOrEqual(o Decimal) bool    { return d.value <= o.value }
func (d Decimal) IsZero() bool                  { return d.value == 0 }
func (d Decimal) IsNegative() bool              { return d.value < 0 }
func (d Decimal) IsPositive() bool              { return d.value > 0 }
func (d Decimal) Int64() int64                  { return d.value / Factor }
func (d Decimal) Float64() float64              { return float64(d.value) / float64(Factor) }
func (d Decimal) Raw() int64                    { return d.value }

func (d Decimal) String() string {
	return string(d.AppendTo(make([]byte, 0, 24)))
}

func (d Decimal) AppendTo(buf []byte) []byte {
	v := d.value
	if v < 0 {
		buf = append(buf, '-')
		v = -v
	}
	intPart := v / Factor
	fracPart := v % Factor

	buf = strconv.AppendInt(buf, intPart, 10)
	buf = append(buf, '.')
	if fracPart < 10 {
		buf = append(buf, '0')
	}
	buf = strconv.AppendInt(buf, fracPart, 10)
	return buf
}

func (d Decimal) MarshalJSON() ([]byte, error) {
	buf := make([]byte, 0, 26)
	buf = append(buf, '"')
	buf = d.AppendTo(buf)
	buf = append(buf, '"')
	return buf, nil
}

func (d *Decimal) UnmarshalJSON(b []byte) error {
	s := unsafe.String(unsafe.SliceData(b), len(b))
	if len(s) >= 2 && s[0] == '"' {
		s = s[1 : len(s)-1]
	}
	v, err := Parse(s)
	if err != nil {
		return err
	}
	*d = v
	return nil
}

//go:nosplit
func absInt64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
}
