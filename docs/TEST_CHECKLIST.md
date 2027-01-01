# VSmart Store — Manual Test Checklist

Run after every update, before telling customers. Tick each item on a real phone.

## Login & accounts
- [ ] Admin login (vbkcustomersupport16) opens app + admin portal customer list loads
- [ ] Wholesale login (VBKWHOLESALE16) opens wholesale portal
- [ ] Wrong password shows clear error
- [ ] Logout really logs out (reopen app -> login screen)
- [ ] Sign-up form: State/District readable, validation messages clear

## Billing
- [ ] Add product to cart, quantity change, total correct
- [ ] Voice billing (mic permission) adds correct item
- [ ] Barcode scan adds correct item
- [ ] Bill save -> stock reduces, sales history shows bill
- [ ] UPI QR shows correct amount; bank QR if set
- [ ] Print bill (Bluetooth printer, Android) / share bill on WhatsApp
- [ ] Return / cancel bill restores stock

## Stock
- [ ] Add product with photo -> photo uploads small/compressed, shows in grid
- [ ] Edit price/stock, low-stock alert appears
- [ ] Excel import and export work
- [ ] Stock bill photo attach (private) opens again later

## B2B & chat
- [ ] B2B post publish, order place, order status update
- [ ] Chat text + photo send/receive on second account
- [ ] Notifications arrive

## Vault & private files
- [ ] Secret vault upload -> reopen app -> file opens
- [ ] Photo vault, bank QR upload and view
- [ ] Logged-out browser cannot open private file URL

## Offline & sync
- [ ] Airplane mode: app opens, billing works offline
- [ ] Back online: offline bills/stock sync, no duplicates
- [ ] Second device login sees updated stock

## Devices & alignment
- [ ] Small phone (<=380px): grids 2-column, bottom nav labels fit, no overlap
- [ ] Normal phone: floating buttons above bottom nav, content not hidden
- [ ] Tablet: content centred, product grid wider, no stretch
- [ ] Desktop: app max-width centred, website sections aligned
- [ ] Remote camera pairing with PIN works; wrong PIN rejected

## Backup & errors
- [ ] Profile drawer -> Download Backup saves JSON with products/sales
- [ ] Error Log button shows count / copies log

## Website
- [ ] Homepage carousel visible, contrast readable, language switch + back to English
- [ ] APK download link works, privacy/terms load
