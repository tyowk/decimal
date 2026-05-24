package decimal

import (
	"encoding/json"
	"testing"
)

func TestZero(t *testing.T) {
	d := Zero()
	if d.Raw() != 0 || d.String() != "0.00" {
		t.Errorf("Zero() = %q, want \"0.00\"", d.String())
	}
}

func TestFromInt(t *testing.T) {
	for _, c := range []struct {
		in   int64
		want string
	}{
		{0, "0.00"}, {1, "1.00"}, {-1, "-1.00"}, {1_000_000, "1000000.00"},
	} {
		if got := FromInt(c.in).String(); got != c.want {
			t.Errorf("FromInt(%d) = %q, want %q", c.in, got, c.want)
		}
	}
}

func TestFromFloat(t *testing.T) {
	for _, c := range []struct {
		in   float64
		want string
	}{
		{0.0, "0.00"}, {1.5, "1.50"}, {-3.14, "-3.14"},
		{0.005, "0.01"}, {0.004, "0.00"}, {99.999, "100.00"},
	} {
		if got := FromFloat(c.in).String(); got != c.want {
			t.Errorf("FromFloat(%v) = %q, want %q", c.in, got, c.want)
		}
	}
}

func TestFromRaw(t *testing.T) {
	cases := []struct {
		raw  int64
		want string
	}{
		{199, "1.99"}, {-5, "-0.05"}, {5, "0.05"}, {0, "0.00"},
		{1, "0.01"}, {9, "0.09"}, {10, "0.10"}, {100, "1.00"},
	}
	for _, c := range cases {
		if got := FromRaw(c.raw).String(); got != c.want {
			t.Errorf("FromRaw(%d) = %q, want %q", c.raw, got, c.want)
		}
	}
}

func TestParse_Valid(t *testing.T) {
	for _, c := range []struct{ in, want string }{
		{"0", "0.00"}, {"0.00", "0.00"}, {"1", "1.00"},
		{"1.5", "1.50"}, {"1.99", "1.99"}, {"-1.99", "-1.99"},
		{"-0.01", "-0.01"}, {"0.05", "0.05"}, {"100", "100.00"},
		{"1.005", "1.01"}, {"1.994", "1.99"}, {"1.995", "2.00"},
		{"0.001", "0.00"}, {"0.009", "0.01"},
		{"9999999.99", "9999999.99"},
	} {
		got, err := Parse(c.in)
		if err != nil {
			t.Errorf("Parse(%q) err: %v", c.in, err)
			continue
		}
		if got.String() != c.want {
			t.Errorf("Parse(%q) = %q, want %q", c.in, got.String(), c.want)
		}
	}
}

func TestParse_Invalid(t *testing.T) {
	for _, s := range []string{
		"", "-", ".", "1.2.3", "1-2", "abc", "1,000", " 1.00",
	} {
		if _, err := Parse(s); err == nil {
			t.Errorf("Parse(%q) expected error", s)
		}
	}
}

func TestMustParse_Panics(t *testing.T) {
	defer func() {
		if recover() == nil {
			t.Error("MustParse should panic on bad input")
		}
	}()
	MustParse("")
}

func TestAdd(t *testing.T) {
	for _, c := range []struct{ a, b, want string }{
		{"1.00", "2.00", "3.00"}, {"0.10", "0.20", "0.30"},
		{"1.99", "0.01", "2.00"}, {"-1.00", "1.00", "0.00"},
		{"-5.50", "-4.50", "-10.00"},
	} {
		if got := MustParse(c.a).Add(MustParse(c.b)).String(); got != c.want {
			t.Errorf("%s+%s = %q, want %q", c.a, c.b, got, c.want)
		}
	}
}

func TestAdd_Overflow(t *testing.T) {
	defer func() {
		if recover() == nil {
			t.Error("Add overflow should panic")
		}
	}()
	FromRaw(9_223_372_036_854_775_807).Add(FromRaw(1))
}

func TestSub(t *testing.T) {
	for _, c := range []struct{ a, b, want string }{
		{"5.00", "3.00", "2.00"}, {"0.30", "0.10", "0.20"},
		{"1.00", "1.00", "0.00"}, {"0.00", "1.00", "-1.00"},
	} {
		if got := MustParse(c.a).Sub(MustParse(c.b)).String(); got != c.want {
			t.Errorf("%s-%s = %q, want %q", c.a, c.b, got, c.want)
		}
	}
}

func TestMul(t *testing.T) {
	for _, c := range []struct{ a, b, want string }{
		{"2.00", "3.00", "6.00"},
		{"1.50", "2.00", "3.00"},
		{"0.10", "0.10", "0.01"},
		{"-2.00", "3.00", "-6.00"},
		{"-2.00", "-3.00", "6.00"},
		{"2.005", "1.00", "2.01"},
		{"2.004", "1.00", "2.00"},
		{"1000000.00", "1000000.00", "1000000000000.00"},
		{"999999.99", "999999.99", "999999980000.00"},
	} {
		got := MustParse(c.a).Mul(MustParse(c.b)).String()
		if got != c.want {
			t.Errorf("%s×%s = %q, want %q", c.a, c.b, got, c.want)
		}
	}
}

func TestDiv(t *testing.T) {
	for _, c := range []struct{ a, b, want string }{
		{"6.00", "3.00", "2.00"},
		{"2.00", "3.00", "0.67"},
		{"1.00", "3.00", "0.33"},
		{"1.00", "6.00", "0.17"},
		{"-1.00", "3.00", "-0.33"},
		{"5.00", "2.00", "2.50"},
		{"0.10", "3.00", "0.03"},
		{"100.00", "3.00", "33.33"},
	} {
		got := MustParse(c.a).Div(MustParse(c.b)).String()
		if got != c.want {
			t.Errorf("%s÷%s = %q, want %q", c.a, c.b, got, c.want)
		}
	}
}

func TestDiv_ByZero(t *testing.T) {
	defer func() {
		if recover() == nil {
			t.Error("Div by zero should panic")
		}
	}()
	MustParse("1.00").Div(Zero())
}

func TestNegAbs(t *testing.T) {
	if MustParse("1.50").Neg().String() != "-1.50" {
		t.Error("Neg positive")
	}
	if MustParse("-1.50").Neg().String() != "1.50" {
		t.Error("Neg negative")
	}
	if Zero().Neg().String() != "0.00" {
		t.Error("Neg zero")
	}
	if MustParse("-9.99").Abs().String() != "9.99" {
		t.Error("Abs")
	}
}

func TestComparisons(t *testing.T) {
	a, b, c := MustParse("1.00"), MustParse("2.00"), MustParse("1.00")
	if !a.Less(b) || a.Less(c) {
		t.Error("Less")
	}
	if !a.LessOrEqual(c) || a.LessOrEqual(b) != false {
	}
	if !b.Greater(a) || b.Greater(b) {
		t.Error("Greater")
	}
	if !b.GreaterOrEqual(b) || !a.GreaterOrEqual(c) {
		t.Error("GreaterOrEqual")
	}
	if !a.Equal(c) || a.Equal(b) {
		t.Error("Equal")
	}
	if !Zero().IsZero() || MustParse("0.01").IsZero() {
		t.Error("IsZero")
	}
	if !b.IsPositive() || b.IsNegative() {
		t.Error("IsPositive")
	}
	if !MustParse("-1.00").IsNegative() {
		t.Error("IsNegative")
	}
}

func TestAppendTo(t *testing.T) {
	buf := make([]byte, 0, 32)
	buf = append(buf, "price="...)
	buf = MustParse("9.05").AppendTo(buf)
	if string(buf) != "price=9.05" {
		t.Errorf("AppendTo = %q, want \"price=9.05\"", buf)
	}
}

func TestJSON_RoundTrip(t *testing.T) {
	type Payload struct {
		Amount Decimal `json:"amount"`
	}
	orig := Payload{Amount: MustParse("12.34")}
	b, err := json.Marshal(orig)
	if err != nil {
		t.Fatal(err)
	}
	if string(b) != `{"amount":"12.34"}` {
		t.Errorf("Marshal = %s", b)
	}
	var got Payload
	if err := json.Unmarshal(b, &got); err != nil {
		t.Fatal(err)
	}
	if !orig.Amount.Equal(got.Amount) {
		t.Errorf("Unmarshal: got %s, want %s", got.Amount, orig.Amount)
	}
}

func TestJSON_BareNumber(t *testing.T) {
	var d Decimal
	if err := json.Unmarshal([]byte(`12.34`), &d); err != nil {
		t.Fatal(err)
	}
	if d.String() != "12.34" {
		t.Errorf("bare number unmarshal = %q", d.String())
	}
}

func TestInvoiceTotal(t *testing.T) {
	items := []string{"19.99", "5.50", "129.00"}
	taxRate := MustParse("0.10")
	subtotal := Zero()
	for _, p := range items {
		subtotal = subtotal.Add(MustParse(p))
	}
	tax := subtotal.Mul(taxRate)
	total := subtotal.Add(tax)
	if subtotal.String() != "154.49" {
		t.Errorf("subtotal = %s", subtotal)
	}
	if tax.String() != "15.45" {
		t.Errorf("tax = %s", tax)
	}
	if total.String() != "169.94" {
		t.Errorf("total = %s", total)
	}
}

func TestBillSplit(t *testing.T) {
	total := MustParse("100.00")
	share := total.Div(FromInt(3))
	if share.String() != "33.33" {
		t.Errorf("share = %s", share)
	}
	remainder := total.Sub(share.Add(share))
	if remainder.String() != "33.34" {
		t.Errorf("remainder = %s", remainder)
	}
}

func TestBalanceCheck(t *testing.T) {
	balance, charge := MustParse("49.99"), MustParse("50.00")
	if balance.GreaterOrEqual(charge) {
		t.Error("49.99 should be < 50.00")
	}
}

func TestFXConversion(t *testing.T) {
	usd := MustParse("100.00")
	rate := MustParse("16250.50")
	idr := usd.Mul(rate)
	if idr.String() != "1625050.00" {
		t.Errorf("FX = %s", idr)
	}
}

func BenchmarkParse(b *testing.B) {
	for i := 0; i < b.N; i++ {
		_, _ = Parse("1234567.89")
	}
}

func BenchmarkString(b *testing.B) {
	d := MustParse("1234567.89")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = d.String()
	}
}

func BenchmarkAppendTo(b *testing.B) {
	d := MustParse("1234567.89")
	buf := make([]byte, 0, 24)
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		buf = d.AppendTo(buf[:0])
	}
}

func BenchmarkAdd(b *testing.B) {
	a, c := MustParse("1234.56"), MustParse("789.01")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = a.Add(c)
	}
}

func BenchmarkMul(b *testing.B) {
	a, c := MustParse("1234.56"), MustParse("1.10")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = a.Mul(c)
	}
}

func BenchmarkMul_Large(b *testing.B) {
	a, c := MustParse("9999999.99"), MustParse("9999999.99")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = a.Mul(c)
	}
}

func BenchmarkDiv(b *testing.B) {
	a, c := MustParse("1234.56"), MustParse("3.00")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = a.Div(c)
	}
}
