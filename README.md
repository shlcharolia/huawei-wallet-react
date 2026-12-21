# Employee cards for Huawei Wallet

Use Node 24. Start the [API](https://github.com/shlcharolia/huawei-wallet-node/tree/feature/huawei-add-to-wallet-integration) first. Run npm ci and npm run dev. Open http://localhost:5173 and save the fictional employee, inspect the payload, open the profile and save the vCard. Use a reachable HTTPS frontend for scanning on a separate device.

For Vercel set VITE_API_URL to the Node HTTPS origin without a trailing slash. Run npm run build and publish dist. Enter the API admin token at runtime only. Never put secrets in VITE variables. Preview is illustrative. Use synthetic contacts until service eligibility, access controls and data handling are approved. See the API README for portal and live testing instructions.
