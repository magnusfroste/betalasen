# Betala sen?

A Skolappar app for åk 7–9: what "buy now, pay later", instalments and the minimum payment really cost.
Plain HTML, CSS and JavaScript, no build step, no packages. Every shop, payment service ("Sennu"),
price, fee and rate is an invented example; the app says so.

## Stations
Each station starts with a live model to try (and, in one, a prediction first), then a challenge of
5–6 generated tasks that climb from Nivå 1 to a Kluring. A first miss gives a hint (and, for typical
mistakes, a note on that mistake); a second miss shows the worked solution and the task comes back at the
end with new numbers. Only right-on-the-first-try counts for the stars. Each result ends with
"Det här kan du nu".

1. **Kassan** – an invented checkout: a hoodie, a phone or a concert ticket; pay now, invoice in 30 days,
   split in 3 or 12-month instalments; on time, one reminder or forgotten completely. The receipt shows
   fees, interest, the total and how many per cent more it costs.
2. **Månadsbudgeten** – sliders for veckopeng (×52/12), extra jobs and a summer job spread over 12 months
   against subscriptions, mobile plan, food, clothes and saving; a stacked bar and what is left.
3. **Skulden som växer** – predict first how long the minimum payment (3 %, at least 100 kr) takes, then a
   model with debt, monthly rate and payment; a chart of a fixed payment against the minimum payment.
4. **Kreditkollen** – order the chain from a missed due date to a betalningsanmärkning (drag or arrow
   buttons), then five true/false statements about credit checks and records of non-payment.
5. **Planera köpet** – one purchase three ways (save first, instalments, invoice in 30 days) on a timeline,
   with the cost and when the thing is yours; ends with a discussion question.
6. **Slutkollen** – eight mixed questions from a bank of 25 (the starter's quiz).

## Lgr22
- HKK.7-9.2.1 Ungas privatekonomi. Konsumtion och ekonomisk planering, däribland att göra en budget.
- HKK.7-9.2.2 Att handla på kredit, teckna abonnemang samt låna och spara pengar.
- MA.7-9.5.3 Procent och förändringsfaktor för att uttrycka förändring samt beräkningar med procent i vardagliga situationer och inom olika ämnesområden.
- MA.7-9.6.3 Enkla matematiska modeller och hur de kan användas i olika situationer.
- SH.7-9.2.1 Hur hushållens, företagens, bankernas och det offentligas ekonomi hänger samman. Orsaker till förändringar i samhällsekonomin och vilka effekter de kan få.

## Facts used (Sweden)
Reminder fee at most 60 kr (only if agreed beforehand); collection fee (inkassokrav) at most 180 kr;
default interest is the reference rate + 8 percentage points unless agreed otherwise; for a private person
a betalningsanmärkning can be registered by a credit reference agency once Kronofogden has decided the debt
must be paid, and it stays three years; the person gets a copy when a credit check is made; under 18 no debt
without the guardian's consent; from 16 you decide over money you earned by your own work; the cost cap for
high-cost credit. Simplifications (also in the teacher view): interest is added once a month, instalments
are straight amortisation, default interest is not computed in kronor.

## Files
`app.js` content (models, task generators, task runner), `core.js` the starter's engine (unchanged),
`index.html`, `style.css` (starter) + `app.css` (this app), `icon.svg`, `manifest.webmanifest`,
`curriculum.json`, `card.png`. Play data via `window.skolappar?.event(...)`: `round_start`, `level`,
`hint`, `round_done`, `sound_off`. Nothing typed is stored; only stars and the sound setting in localStorage.
