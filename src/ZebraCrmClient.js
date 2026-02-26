const axios = require('axios');
const { XMLBuilder, XMLParser } = require('fast-xml-parser');
const { buildEndpointDefinitions } = require('./postman/collectionRuntime');

class ZebraCrmClient {
  constructor(options) {
    const {
      baseURL,
      headers,
      timeout = 30000,
      auth,
      collection,
      axiosConfig,
      parseXmlResponses = true,
      parseJsonResponses = true
    } = options || {};

    if (!baseURL) {
      throw new Error('baseURL is required');
    }

    this.parseXmlResponses = parseXmlResponses;
    this.parseJsonResponses = parseJsonResponses;

    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      trimValues: true,
      parseTagValue: true
    });

    this.xmlBuilder = new XMLBuilder({
      ignoreAttributes: false,
      format: false,
      suppressEmptyNode: true
    });

    this.http = axios.create({
      baseURL,
      timeout,
      headers,
      auth,
      ...axiosConfig
    });

    this.endpoints = [];
    if (collection) {
      this.installCollection(collection);
    }
  }

  installCollection(collection) {
    const endpointDefinitions = buildEndpointDefinitions(collection);
    this.endpoints = endpointDefinitions;

    for (const endpoint of endpointDefinitions) {
      if (this[endpoint.methodName]) {
        continue;
      }

      this[endpoint.methodName] = (payload, requestOptions) => {
        return this.callEndpoint(endpoint.methodName, payload, requestOptions);
      };
    }

    return endpointDefinitions;
  }

  getEndpointDefinitions() {
    return [...this.endpoints];
  }

  async callEndpoint(methodName, payload, requestOptions) {
    const endpoint = this.endpoints.find((entry) => entry.methodName === methodName);
    if (!endpoint) {
      throw new Error(`Unknown endpoint method: ${methodName}`);
    }

    return this.request({
      method: endpoint.method,
      url: endpoint.path,
      payload,
      contentType: endpoint.contentType,
      defaultBody: endpoint.defaultBody,
      ...requestOptions
    });
  }

  async request(config) {
    const {
      method = 'GET',
      url,
      payload,
      query,
      headers,
      responseType,
      contentType,
      defaultBody
    } = config;

    const requestHeaders = {
      ...(headers || {})
    };

    const bodySource = payload === undefined ? defaultBody : payload;

    const data = this.serializeBody(bodySource, contentType, requestHeaders);

    const response = await this.http.request({
      method,
      url,
      params: query,
      data,
      responseType,
      headers: requestHeaders
    });

    return {
      status: response.status,
      headers: response.headers,
      raw: response.data,
      data: this.parseResponseData(response.data, response.headers['content-type'])
    };
  }

  serializeBody(payload, explicitContentType, requestHeaders) {
    if (payload === undefined || payload === null) {
      if (explicitContentType && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = explicitContentType;
      }

      return payload;
    }

    if (typeof payload === 'string') {
      if (explicitContentType && !requestHeaders['Content-Type']) {
        requestHeaders['Content-Type'] = explicitContentType;
      }

      return payload;
    }

    const targetContentType = explicitContentType || requestHeaders['Content-Type'] || 'application/json';
    if (!requestHeaders['Content-Type']) {
      requestHeaders['Content-Type'] = targetContentType;
    }

    if (targetContentType.includes('xml')) {
      return this.xmlBuilder.build(payload);
    }

    return payload;
  }

  parseResponseData(data, contentTypeHeader) {
    if (typeof data !== 'string') {
      return data;
    }

    const contentType = String(contentTypeHeader || '').toLowerCase();

    if (this.parseXmlResponses && (contentType.includes('xml') || data.trim().startsWith('<'))) {
      try {
        return this.xmlParser.parse(data);
      } catch (error) {
        return data;
      }
    }

    if (this.parseJsonResponses && contentType.includes('json')) {
      try {
        return JSON.parse(data);
      } catch (error) {
        return data;
      }
    }

    return data;
  }
}

module.exports = {
  ZebraCrmClient
};
