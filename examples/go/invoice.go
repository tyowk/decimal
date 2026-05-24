package main

import (
	"fmt"

	"github.com/tyowk/decimal/go"
)

func main() {
	items := []string{"19.99", "5.50", "129.00"}
	subtotal := decimal.Zero()
	for _, p := range items {
		subtotal = subtotal.Add(decimal.MustParse(p))
	}
	taxRate := decimal.MustParse("0.10")
	tax := subtotal.Mul(taxRate)
	total := subtotal.Add(tax)

	fmt.Println("Subtotal:", subtotal)
	fmt.Println("Tax:     ", tax)
	fmt.Println("Total:   ", total)
}
