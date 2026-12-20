# PAK-Courier

Explore client and admin workflows for parcel booking in Pakistan. Try spreadsheet uploads, courier permissions, shipment tracking and label previews with fictional data. Bookings and payments are simulated.

## Run locally

Use Node.js 24. No external packages, courier keys or preset passwords are required.

```sh
npm run build
node test.mjs
npm run dev
```

Open http://127.0.0.1:4173 and create your own test accounts. The local server uses a single simulated identity and an in-memory SQLite database. Restarting clears the data. Keep it on localhost and use dummy shipment details only.

Third-party notices for Inter and Lucide are included under ui/.
