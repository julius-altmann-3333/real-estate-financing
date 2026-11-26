# Apex Private Finance — Real Estate Financing Calculator

A responsive Bootstrap 5 front-end project with a black, gold and white visual theme.

## Files

- `index.html` — page structure and Bootstrap CDN links
- `styles.css` — custom theme and responsive styling
- `app.js` — calculator, lender comparison, amortization preview and demo form logic

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. An internet connection is required to load Bootstrap from jsDelivr.

No build step or package manager is required.

## GitHub upload

Create a new GitHub repository and upload all three application files plus this README, keeping them in the repository root. GitHub Pages can host this static front-end:

1. Open the repository's **Settings → Pages**.
2. Choose **Deploy from a branch**.
3. Select the `main` branch and `/ (root)` folder.
4. Save and wait for GitHub Pages to publish the site.

## Important implementation notes

- The lender names and interest rates are fictional sample profiles. They are not real offers, live bank rates, endorsements or integrations.
- The currency selector changes display formatting only. It does not convert exchange rates.
- Calculations are planning estimates, not a credit decision, loan offer, tax estimate or financial advice.
- The demo enquiry form validates in the browser only. It does not transmit or store information.
- Before using this with customers, connect a secure backend/API, implement consent and privacy requirements, validate inputs server-side, and obtain verified lender rate/product data.
- Real underwriting may require jurisdiction-specific rules, APR/fees, taxes, insurance, escrow, mortgage insurance rules, rate locks, affordability checks, product eligibility and lender disclosures. These are not fully represented here.
