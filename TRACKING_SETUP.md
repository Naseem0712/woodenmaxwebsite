# Form & Event Tracking Setup Guide

## Summary of Fixes Applied

### 1. Form Submission / Email Delivery
- **Fixed:** `submitEmailDirect` in base.js now uses Web3Forms key when EmailSubmitter is not loaded
- **Added:** email-submitter.js to all 14 calculator product pages that were missing it
- **Result:** All calculator forms will now send emails (via EmailSubmitter or direct Web3Forms fallback)
- **Contact form:** Already had EmailSubmitter; sends full body with name, phone, email, city, product, message

### 2. Form Submission Counting (GA4)
- Use `generate_lead` for successful contact/quote enquiries. Do not add the calculator detail events as additional lead key events.
- Calculator detail events: `calculator_quote_submit` for a successful legacy quote form and `calculator_mobile_submit` for a successful explicit exact-price enquiry.
- Opening the PDF dialog or sending its automatic notification is not an enquiry conversion. The customer's first click on **Save PDF** emits only `calculator_pdf_download`. A paid-order email notification is not a calculator enquiry either.
- See GA4 Reports → Engagement → Events or DebugView. The event parameter `calculator_source` distinguishes `legacy`, `weos`, or `mixed` where a project includes both.

### 3. Calculator Usage
- `calculator_view` and `calculator_calculation` cover legacy and WEOS calculators. Re-rendering the same configuration does not count again; changing a valid configuration does.
- `calculator_size_change` and `calculator_material_selection` are legacy diagnostics, debounced to reduce noise.
- In GA4 Admin → Key events, keep `generate_lead` for the lead KPI. Do not count `calculator_pdf_download`, `calculator_mobile_submit` or `calculator_quote_submit` again as leads. Use an event-scoped custom dimension if reports need to break out `calculator_source`.

## Email Details in Inbox

All forms send to **info@woodenmax.com** with:
- **Subject:** Product-specific (e.g. "New Quote Request - Aluminium Sliding Window")
- **Body:** User contact (name, city, mobile, email) + product/calculator selections + calculated price

If emails are missing details:
- Check browser console (F12) for errors when user clicks Submit
- Verify Web3Forms access key is valid (dashboard.web3forms.com)
- For Worker: ensure Cloudflare Worker is deployed and route is correct
