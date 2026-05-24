const { Decimal, d } = require("@tyowk/decimal");

const items = ["19.99", "5.50", "129.00"].map(d);
const subtotal = Decimal.sum(items);
const taxRate = d("0.10");
const tax = subtotal.mul(taxRate);
const total = subtotal.add(tax);

console.log("Subtotal:", subtotal.toString());
console.log("Tax:     ", tax.toString());
console.log("Total:   ", total.toString());
