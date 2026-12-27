# Owner's guide: running Jaismin's Boutique

This guide is for the shop owner. You don't need any coding knowledge.

## Every day
1. **Turn the shop on.** Double-click `start-shop.bat`. A window opens.
   - Keep that window open. If you close it, the shop goes offline.
   - When the window says the shop is online, customers can order at **https://www.jaismins-boutique.workers.dev**.
2. **Open the admin panel** at `/admin` on the same address. On the shop PC you can also use http://localhost:3000/admin.
3. **Check the Dashboard.** It shows bKash payments to verify, orders to process, and cash to collect. A sound plays when a new order arrives.

If the internet drops, the window reconnects by itself within about two minutes. If the PC is off, the website still opens, but it says the shop is closed and customers can't order.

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
- **Products.** Add a name in English and Bangla, price, sale price, stock, sizes and up to 8 photos. Square photos look best.
- **Categories and Coupons.** Create discount codes with a minimum order, a usage limit and an expiry date.
- **Ads.** Slider, banner or popup ads, with start and end dates. You can see how many people viewed and clicked each one.
- **Branding.**
  - Logo, home page photo, and home page video (upload one, or paste a YouTube link).
  - Brand colour: the whole website follows this one colour.
  - Home page text and the announcement bar.
- **Settings.** Shop name, bKash number, WhatsApp number, delivery charges, and the free-delivery limit.

## Safety
- Never share your admin password. Change it in **Settings → Change password**.
- After 5 wrong passwords, logins from that connection are locked for 15 minutes. You are never locked out on the shop PC itself.
- The database is backed up once a day into the `backups` folder, and the newest 30 copies are kept. You can also download a backup from **Settings**.
- Copy the `backups` folder to a USB drive or Google Drive now and then.

## Where your data lives
| What | Where |
|---|---|
| Database (orders, customers, products) | `C:\Users\<you>\mother-shop-data\shop.db` |
| Photos and videos | the `uploads` folder |
| Daily backups | the `backups` folder |

The database is kept outside OneDrive on purpose, because syncing a database while it's in use can damage it.
