# Owner's guide: running Jaismin's Boutique

This guide is for the shop owner. You don't need any coding knowledge.

## The shop is always on
The shop is at **https://www.jaismins-boutique.workers.dev** and the admin panel is at **/admin** on the same address.

The whole shop runs on Cloudflare, so you don't need to keep any computer on. Customers can order day and night. You can manage everything from your phone or any computer: open the admin link and sign in.

## Every day
1. Open the admin panel and look at the **Dashboard**. It shows bKash payments to verify, orders to process, and cash to collect. Keep the admin page open and a sound plays when a new order arrives.
2. Handle the new orders (see below).

## Handling an order
| Step | What to do |
|---|---|
| bKash order | Open your bKash app and find the TrxID. If it matches, press **Mark paid**. If it doesn't, call the customer. |
| COD order | Check the **delivery success rate** next to the phone number. A low rate or a "duplicate" flag means call first. |
| Confirm | Change the status to **Confirmed**. |
| Send to courier | Download **Courier CSV** from Orders or Reports and upload it to the Steadfast, Pathao or RedX website. Then add the tracking number to the order. |
| Delivered | Mark it **Delivered**. For COD, mark it paid when the cash arrives. |
| Returned | Mark it **Returned**. The stock goes back automatically. |

Fake orders: block the phone number from the order page or from **Customers**. A blocked number can't place orders.

## Products and the look of the shop
- **Products.** Add a name in English and Bangla, price, sale price, stock, sizes and up to 8 photos. Square photos look best, up to 5 MB each.
- **Categories and Coupons.** Create discount codes with a minimum order, a usage limit and an expiry date.
- **Ads.** Slider, banner or popup ads, with start and end dates. You can see how many people viewed and clicked each one.
- **Branding.**
  - Logo, home page photo, and home page video (upload one up to 24 MB, or paste a YouTube link).
  - Brand colour: the whole website follows this one colour.
  - Home page text and the announcement bar.
- **Settings.** Shop name, bKash number, WhatsApp number, delivery charges, and the free-delivery limit.

## Safety
- Never share your admin password. Change it in **Settings → Change password**.
- After 5 wrong passwords, sign-in is locked for 15 minutes from that phone or computer.
- **Locked out or forgot the password?** Whoever manages the code can run `npm run create-admin -- <username>` on their computer. It sets a new password and removes the lock.

## Backups
- A backup is saved automatically **every night**, and the last 7 days are kept on Cloudflare.
- **Settings → Download backup now** gives you a copy at any time. Download one now and then and keep it on Google Drive or a USB drive.
