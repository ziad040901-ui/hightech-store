# Logistics Integration Setup

## Overview

This project now includes:

- multi-carrier rate aggregation
- label generation
- tracking normalization
- delivery webhooks
- WMS / ERP sync endpoints
- real-time inventory reservation and SSE updates

## Main Endpoints

- `POST /api/shipping/calculate`
- `POST /api/logistics/labels`
- `GET /api/logistics/track/:carrier/:trackingNumber`
- `POST /api/logistics/webhooks/:carrier`
- `POST /api/integrations/wms/sync`
- `POST /api/integrations/wms/events`
- `POST /api/integrations/erp/invoice`
- `POST /api/integrations/erp/stock`
- `GET /api/inventory/stock/:sku`
- `POST /api/inventory/reserve`
- `POST /api/inventory/release`
- `GET /api/inventory/stream`

## Optional Environment Variables

```env
LOGISTICS_ENABLE_LIVE_API=true
LOGISTICS_USE_SANDBOX=true

LOGISTICS_SENDER_COMPANY=HighTech Store
LOGISTICS_SENDER_ADDRESS=10 Rue du Commerce
LOGISTICS_SENDER_CITY=Paris
LOGISTICS_SENDER_POSTAL_CODE=75001
LOGISTICS_SENDER_COUNTRY=FR
LOGISTICS_SENDER_EMAIL=logistics@example.com

COLISSIMO_CONTRACT=your_contract
COLISSIMO_PASSWORD=your_password
COLISSIMO_WEBHOOK_SECRET=your_colissimo_webhook_secret

CHRONOPOST_ACCOUNT_NUMBER=your_account_number
CHRONOPOST_PASSWORD=your_password
CHRONOPOST_API_KEY=your_api_key_if_used
CHRONOPOST_WEBHOOK_SECRET=your_chronopost_webhook_secret

UPS_CLIENT_ID=your_ups_client_id
UPS_CLIENT_SECRET=your_ups_client_secret
UPS_WEBHOOK_SECRET=your_ups_webhook_secret

DHL_API_KEY=your_dhl_api_key
DHL_WEBHOOK_SECRET=your_dhl_webhook_secret

WMS_API_URL=https://wms.example.com/api
WMS_API_KEY=your_wms_api_key

ERP_API_URL=https://erp.example.com/api
ERP_API_TOKEN=your_erp_api_token
ERP_COMPANY_CODE=DEFAULT
```

## Notes

- Without external credentials, the project uses mock carrier adapters so the full workflow remains usable locally.
- Carrier configuration is centralized in `src/lib/logistics.ts` with name, auth type, base URL, sandbox URL and available services.
- Carrier clients expose `getRates()`, `createLabel()` and `trackShipment()` through the `createCarrierClient()` / `createTransporter()` factory.
- Checkout recalculates shipping server-side and creates an internal order from the Stripe session.
- Successful payment reserves stock, attempts WMS sync and creates an ERP invoice.
- Delivery webhooks update order tracking and inventory state.
