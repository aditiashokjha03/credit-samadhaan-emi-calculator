# Credit Samadhaan — Loan EMI Calculator

A simple, zero-dependency loan EMI calculator built with plain HTML, CSS, and JavaScript, styled after [Credit Samadhaan](https://creditsamadhaan.com/guides/how-to-improve-cibil-score/).

## Features

- **Inputs:** Loan amount (`₹`), annual interest rate (`% p.a.`), and tenure with a **Years / Months** toggle
- **Synced sliders & validation:** Real-time calculation with inline error checks and Indian numbering (`en-IN`, Lakh/Cr shorthand)
- **Quick presets:** Home Loan, Car Loan, and Personal Loan defaults
- **Visual breakdown:** Live monthly EMI readout, principal-vs-interest SVG donut chart, and total payable summary
- **Repayment schedule:** Collapsible year-by-year amortization table (handles `0%` interest and partial years cleanly)
- **CIBIL context:** Notes how timely EMI payments affect your CIBIL score, linking to the [Credit Samadhaan CIBIL guide](https://creditsamadhaan.com/guides/how-to-improve-cibil-score/)

## Formula

```text
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
```

- `P` — Principal loan amount
- `r` — Monthly interest rate (`annualRate / 12 / 100`)
- `n` — Number of monthly instalments

## Run locally

No build step is required — open `index.html` directly in any browser, or serve the folder with any static HTTP server.
