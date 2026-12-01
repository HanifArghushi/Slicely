// public base URL of the demo deployment (used by metadata, robots and sitemap)
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://slicely.vercel.app").replace(/\/$/, "")

export const SITE_NAME = "Slicely"
export const SITE_DESCRIPTION =
  "Slicely is a portfolio demo of a bilingual (FI/EN) pizza ordering system with customer, kitchen and admin portals."

// clearly fictional contact details shown in the footer and on the confirmation page
export const DEMO_CONTACT = {
  address: "Demokatu 1, 00100 Helsinki",
  phoneDisplay: "+358 00 000 0000",
  phoneHref: "+358000000000",
  email: "hello@slicely.example",
}
