# Oak & Nail Handyman Services (portfolio concept)

Single-page website for a **fictional** handyman business in Raleigh, NC. Static HTML/CSS/JS with no build step and no dependencies.

- `index.html`: the site (hero with a service picker, services, why us, how it works, gallery, about, service area, sample testimonials, FAQ, 3-step estimate form, footer)
- `about-this-project.html`: designer page with placeholders: [YOUR BRAND NAME], [YOUR EMAIL], [PORTFOLIO URL]
- `credits.html`: photo credits and licenses (CC BY / CC BY-SA / CC0 / public domain)
- `css/styles.css`, `js/main.js`, `fonts/` (Inter Tight, SIL OFL), `images/` (WebP)

## Run locally
Open `index.html` in a browser, or run `python -m http.server` in this folder and go to http://localhost:8000.

## Making the form live
The form is a **demo** and sends nothing. To connect it, set `FORM_ENDPOINT` at the top of `js/main.js` (for example a Formspree URL), then remove the demo notices in `index.html`.

All phone numbers (555 range), the email address and the testimonials are placeholders.
