# zebracrm-axios-wrapper

Node.js 16-compatible Axios wrapper designed for ZebraCRM APIs and Postman collections, with first-class XML request/response handling.

## Features

- Works with Node.js 16+
- Uses Axios under the hood
- Supports XML and JSON payloads
- Parses XML responses automatically
- Dynamically installs endpoint methods from a Postman collection export

## Install

```bash
npm install zebracrm-axios-wrapper
```

## Usage

```js
const fs = require('fs');
const path = require('path');
const { ZebraCrmClient } = require('zebracrm-axios-wrapper');

const collection = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'zebracrm.postman_collection.json'), 'utf8')
);

const client = new ZebraCrmClient({
  baseURL: 'https://example.zebracrm.com',
  collection,
  headers: {
    Authorization: 'Bearer YOUR_TOKEN'
  }
});

(async () => {
  // Dynamic method names are generated from Postman request names.
  // Example: "Create Lead" -> client.createLead(...)
  const result = await client.createLead({
    Lead: {
      FirstName: 'Ada',
      LastName: 'Lovelace'
    }
  });

  console.log(result.status);
  console.log(result.data);
})();
```

## Manual Requests

```js
const response = await client.request({
  method: 'POST',
  url: '/api/leads/create',
  contentType: 'application/xml',
  payload: {
    Lead: {
      FirstName: 'Ada',
      LastName: 'Lovelace'
    }
  }
});
```

## Notes

- If the endpoint content type is XML, object payloads are converted to XML.
- String payloads are sent as-is.
- Response object includes:
  - `raw`: unmodified response body
  - `data`: parsed payload (XML/JSON when possible)

