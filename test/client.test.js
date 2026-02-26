const test = require('node:test');
const assert = require('node:assert/strict');
const { ZebraCrmClient } = require('../src');

const sampleCollection = {
  item: [
    {
      name: 'Create Lead',
      request: {
        method: 'POST',
        header: [{ key: 'Content-Type', value: 'application/xml' }],
        url: {
          path: ['lead', 'create']
        },
        body: {
          mode: 'raw',
          raw: '<Lead><Source>Website</Source></Lead>'
        }
      }
    }
  ]
};

test('installs dynamic methods from collection', () => {
  const client = new ZebraCrmClient({
    baseURL: 'https://example.local',
    collection: sampleCollection
  });

  assert.equal(typeof client.createLead, 'function');
  assert.equal(client.getEndpointDefinitions().length, 1);
});

test('serializes xml objects and parses xml responses', async () => {
  const client = new ZebraCrmClient({
    baseURL: 'https://example.local',
    collection: sampleCollection
  });

  client.http.request = async (requestConfig) => {
    assert.equal(requestConfig.method, 'POST');
    assert.equal(requestConfig.url, '/lead/create');
    assert.equal(requestConfig.headers['Content-Type'], 'application/xml');
    assert.equal(typeof requestConfig.data, 'string');
    assert.match(requestConfig.data, /<Lead>/);

    return {
      status: 200,
      headers: { 'content-type': 'application/xml' },
      data: '<Response><Status>OK</Status></Response>'
    };
  };

  const response = await client.createLead({
    Lead: {
      Source: 'Website'
    }
  });

  assert.equal(response.status, 200);
  assert.equal(response.data.Response.Status, 'OK');
});

test('uses default raw request body when payload is omitted', async () => {
  const client = new ZebraCrmClient({
    baseURL: 'https://example.local',
    collection: sampleCollection
  });

  client.http.request = async (requestConfig) => {
    assert.equal(requestConfig.data, '<Lead><Source>Website</Source></Lead>');

    return {
      status: 201,
      headers: { 'content-type': 'application/json' },
      data: '{"id":123}'
    };
  };

  const response = await client.createLead();
  assert.equal(response.status, 201);
  assert.equal(response.data.id, 123);
});
