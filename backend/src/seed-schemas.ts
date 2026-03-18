/**
 * Per-service OpenAPI 3.0 schemas for seed data.
 * Each service key maps to a function (serviceName, version) → schema object.
 */

function base(title: string, version: string, description: string) {
  return { openapi: '3.0.0', info: { title, version, description } };
}

// Common error responses (no body)
const R = {
  badRequest:   { '400': { description: 'Bad request — invalid parameters' } },
  unauthorized: { '401': { description: 'Unauthorized — missing or invalid token' } },
  forbidden:    { '403': { description: 'Forbidden — insufficient permissions' } },
  notFound:     { '404': { description: 'Not found' } },
  conflict:     { '409': { description: 'Conflict — resource already exists' } },
  unprocessable:{ '422': { description: 'Unprocessable entity — business rule violation' } },
  tooMany:      { '429': { description: 'Too many requests — rate limit exceeded' } },
  noContent:    { '204': { description: 'No content' } },
};

function merge(...objs: object[]) {
  return Object.assign({}, ...objs);
}

// Helpers to build common response shapes
function jsonBody(schema: object) {
  return { 'application/json': { schema } };
}

function objResp(description: string, properties: Record<string, object>, required?: string[]) {
  const schema: Record<string, unknown> = { type: 'object', properties };
  if (required) schema.required = required;
  return { description, content: jsonBody(schema) };
}

function listResp(description: string, itemProperties: Record<string, object>) {
  return {
    description,
    content: jsonBody({
      type: 'object',
      properties: {
        data: { type: 'array', items: { type: 'object', properties: itemProperties } },
        total: { type: 'integer', description: 'Total matching records' },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    }),
  };
}

function reqBody(properties: Record<string, object>, required?: string[]) {
  const schema: Record<string, unknown> = { type: 'object', properties };
  if (required) schema.required = required;
  return { required: true, content: jsonBody(schema) };
}

// ── Payment Gateway ───────────────────────────────────────────────────────────

export const paymentGatewaySchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Payment Gateway', '1.0.0', 'Stripe-backed charge and refund API.'),
    paths: {
      '/charges': {
        post: {
          summary: 'Create a charge',
          requestBody: reqBody({
            amount:   { type: 'integer',  description: 'Amount in smallest currency unit (e.g. cents)' },
            currency: { type: 'string',   description: 'ISO 4217 currency code, e.g. USD' },
            source:   { type: 'string',   description: 'Card token from the tokenisation service' },
          }, ['amount', 'currency', 'source']),
          responses: merge(
            { '201': objResp('Charge created', {
              id:       { type: 'string',  description: 'Unique charge ID' },
              amount:   { type: 'integer', description: 'Charged amount in cents' },
              currency: { type: 'string',  description: 'Currency code' },
              status:   { type: 'string',  description: 'pending | succeeded | failed', enum: ['pending', 'succeeded', 'failed'] },
              createdAt:{ type: 'string',  format: 'date-time' },
            }) },
            R.badRequest, R.unprocessable,
          ),
        },
      },
      '/charges/{chargeId}': {
        get: {
          summary: 'Retrieve a charge',
          parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge(
            { '200': objResp('Charge object', {
              id:       { type: 'string' },
              amount:   { type: 'integer' },
              currency: { type: 'string' },
              status:   { type: 'string', enum: ['pending', 'succeeded', 'failed'] },
              source:   { type: 'string',  description: 'Masked card token' },
              createdAt:{ type: 'string',  format: 'date-time' },
            }) },
            R.notFound,
          ),
        },
      },
      '/refunds': {
        post: {
          summary: 'Create a refund',
          requestBody: reqBody({
            chargeId: { type: 'string',  description: 'ID of the charge to refund' },
            amount:   { type: 'integer', description: 'Amount to refund (omit for full refund)' },
          }, ['chargeId']),
          responses: merge(
            { '201': objResp('Refund created', {
              id:       { type: 'string' },
              chargeId: { type: 'string' },
              amount:   { type: 'integer' },
              status:   { type: 'string', enum: ['pending', 'succeeded'] },
            }) },
            R.badRequest, R.notFound, R.unprocessable,
          ),
        },
      },
    },
  },
  '2.0.0': {
    ...base('Payment Gateway', '2.0.0', 'Multi-currency settlement support.'),
    paths: {
      '/charges': {
        get: {
          summary: 'List charges',
          parameters: [
            { name: 'currency', in: 'query', schema: { type: 'string' }, description: 'ISO 4217 code' },
            { name: 'limit',    in: 'query', schema: { type: 'integer' }, description: 'Max results (default 20)' },
            { name: 'after',    in: 'query', schema: { type: 'string' }, description: 'Cursor for pagination' },
          ],
          responses: merge(
            { '200': listResp('Paginated charge list', {
              id:       { type: 'string' },
              amount:   { type: 'integer' },
              currency: { type: 'string' },
              status:   { type: 'string', enum: ['pending', 'succeeded', 'failed'] },
              createdAt:{ type: 'string', format: 'date-time' },
            }) },
            R.unauthorized,
          ),
        },
        post: {
          summary: 'Create a charge',
          requestBody: reqBody({
            amount:         { type: 'integer', description: 'Amount in smallest currency unit' },
            currency:       { type: 'string',  description: 'ISO 4217 currency code' },
            source:         { type: 'string',  description: 'Card token' },
            idempotencyKey: { type: 'string',  description: 'Unique key for safe retries' },
          }, ['amount', 'currency', 'source']),
          responses: merge(
            { '201': objResp('Charge created', {
              id:       { type: 'string' },
              amount:   { type: 'integer' },
              currency: { type: 'string' },
              status:   { type: 'string', enum: ['pending', 'succeeded', 'failed'] },
              createdAt:{ type: 'string', format: 'date-time' },
            }) },
            R.badRequest, R.conflict, R.unprocessable,
          ),
        },
      },
      '/charges/{chargeId}': {
        get: {
          summary: 'Retrieve a charge',
          parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge(
            { '200': objResp('Charge object', {
              id: { type: 'string' }, amount: { type: 'integer' }, currency: { type: 'string' },
              status: { type: 'string', enum: ['pending', 'succeeded', 'failed'] },
              createdAt: { type: 'string', format: 'date-time' },
            }) },
            R.notFound,
          ),
        },
        patch: {
          summary: 'Update charge metadata',
          parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            metadata: { type: 'object', description: 'Arbitrary key-value pairs to attach to the charge' },
          }, ['metadata']),
          responses: merge({ '200': objResp('Updated charge', { id: { type: 'string' }, metadata: { type: 'object' } }) }, R.notFound),
        },
      },
      '/charges/{chargeId}/capture': {
        post: {
          summary: 'Capture an authorized charge',
          parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ amount: { type: 'integer', description: 'Partial capture amount (omit for full capture)' } }),
          responses: merge({ '200': objResp('Captured charge', { id: { type: 'string' }, status: { type: 'string' } }) }, R.notFound, R.unprocessable),
        },
      },
      '/refunds': {
        post: {
          summary: 'Create a refund',
          requestBody: reqBody({
            chargeId: { type: 'string',  description: 'ID of the charge to refund' },
            amount:   { type: 'integer', description: 'Amount to refund in cents (omit for full refund)' },
            reason:   { type: 'string',  description: 'Reason code', enum: ['duplicate', 'fraudulent', 'requested_by_customer'] },
          }, ['chargeId']),
          responses: merge({ '201': objResp('Refund created', { id: { type: 'string' }, amount: { type: 'integer' }, status: { type: 'string' } }) }, R.badRequest, R.notFound, R.unprocessable),
        },
      },
      '/settlements': {
        get: {
          summary: 'List settlements',
          parameters: [
            { name: 'currency', in: 'query', schema: { type: 'string' } },
            { name: 'from', in: 'query', schema: { type: 'string' }, description: 'ISO 8601 date' },
            { name: 'to',   in: 'query', schema: { type: 'string' }, description: 'ISO 8601 date' },
          ],
          responses: merge({ '200': listResp('Settlement list', { id: { type: 'string' }, amount: { type: 'integer' }, currency: { type: 'string' }, settledAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.unauthorized),
        },
      },
    },
  },
  '4.2.0': {
    ...base('Payment Gateway', '4.2.0', 'PCI DSS v4.0 compliant. Microservice architecture.'),
    paths: {
      '/charges': {
        get: {
          summary: 'List charges',
          parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'after', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': listResp('Charges', { id: { type: 'string' }, amount: { type: 'integer' }, currency: { type: 'string' }, status: { type: 'string' } }) }, R.unauthorized, R.tooMany),
        },
        post: {
          summary: 'Create a charge',
          requestBody: reqBody({
            amount:          { type: 'integer', description: 'Amount in smallest currency unit' },
            currency:        { type: 'string',  description: 'ISO 4217 code' },
            paymentMethodId: { type: 'string',  description: 'Saved payment method ID' },
            idempotencyKey:  { type: 'string',  description: 'Unique key to prevent duplicate charges' },
          }, ['amount', 'currency', 'paymentMethodId']),
          responses: merge({ '201': objResp('Charge', { id: { type: 'string' }, status: { type: 'string' }, amount: { type: 'integer' } }) }, R.badRequest, R.conflict, R.unprocessable),
        },
      },
      '/charges/{chargeId}': {
        get: { summary: 'Get charge', parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Charge', { id: { type: 'string' }, amount: { type: 'integer' }, status: { type: 'string' } }) }, R.notFound) },
        patch: {
          summary: 'Update metadata',
          parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ metadata: { type: 'object', description: 'Key-value metadata pairs' } }, ['metadata']),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, metadata: { type: 'object' } }) }, R.notFound),
        },
      },
      '/charges/{chargeId}/capture': {
        post: { summary: 'Capture authorized charge', parameters: [{ name: 'chargeId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Captured', { id: { type: 'string' }, status: { type: 'string' } }) }, R.notFound, R.unprocessable) },
      },
      '/refunds': {
        get: { summary: 'List refunds', responses: merge({ '200': listResp('Refunds', { id: { type: 'string' }, chargeId: { type: 'string' }, amount: { type: 'integer' } }) }, R.unauthorized) },
        post: {
          summary: 'Issue refund',
          requestBody: reqBody({
            chargeId: { type: 'string',  description: 'Charge to refund' },
            amount:   { type: 'integer', description: 'Refund amount in cents (omit for full)' },
            reason:   { type: 'string',  description: 'Reason for refund', enum: ['duplicate', 'fraudulent', 'requested_by_customer'] },
          }, ['chargeId']),
          responses: merge({ '201': objResp('Refund', { id: { type: 'string' }, chargeId: { type: 'string' }, amount: { type: 'integer' }, status: { type: 'string' } }) }, R.badRequest, R.notFound, R.unprocessable),
        },
      },
      '/payment-methods': {
        get: { summary: 'List saved payment methods', responses: merge({ '200': listResp('Payment methods', { id: { type: 'string' }, type: { type: 'string' }, last4: { type: 'string' }, expiryMonth: { type: 'integer' }, expiryYear: { type: 'integer' } }) }, R.unauthorized) },
        post: {
          summary: 'Attach payment method',
          requestBody: reqBody({
            type:  { type: 'string', description: 'Payment method type', enum: ['card', 'bank_account'] },
            token: { type: 'string', description: 'Tokenised card or bank account reference' },
          }, ['type', 'token']),
          responses: merge({ '201': objResp('Attached', { id: { type: 'string' }, type: { type: 'string' }, last4: { type: 'string' } }) }, R.badRequest),
        },
      },
      '/payment-methods/{pmId}': {
        delete: { summary: 'Detach payment method', parameters: [{ name: 'pmId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/audit-events': {
        get: { summary: 'PCI audit log', parameters: [{ name: 'from', in: 'query', schema: { type: 'string' } }, { name: 'to', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': listResp('Audit events', { id: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.forbidden) },
      },
    },
  },
};

// ── Identity & Access ─────────────────────────────────────────────────────────

export const identitySchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Identity & Access', '1.0.0', 'JWT-based authentication.'),
    paths: {
      '/auth/token': {
        post: {
          summary: 'Obtain access token',
          requestBody: reqBody({
            email:    { type: 'string', format: 'email', description: 'User email address' },
            password: { type: 'string', description: 'User password' },
          }, ['email', 'password']),
          responses: merge(
            { '200': objResp('Token issued', {
              accessToken:  { type: 'string', description: 'JWT access token' },
              tokenType:    { type: 'string', description: 'Always "Bearer"' },
              expiresIn:    { type: 'integer', description: 'Expiry in seconds' },
            }) },
            R.badRequest, { '401': { description: 'Invalid credentials' } },
          ),
        },
      },
      '/auth/logout': {
        post: { summary: 'Revoke session', responses: merge(R.noContent, R.unauthorized) },
      },
    },
  },
  '2.0.0': {
    ...base('Identity & Access', '2.0.0', 'OAuth 2.0 + OpenID Connect.'),
    paths: {
      '/oauth/authorize': {
        get: {
          summary: 'Authorization endpoint',
          parameters: [
            { name: 'response_type', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'client_id',     in: 'query', required: true, schema: { type: 'string' } },
            { name: 'redirect_uri',  in: 'query', required: true, schema: { type: 'string' } },
            { name: 'scope',         in: 'query', schema: { type: 'string' } },
          ],
          responses: merge({ '302': { description: 'Redirect to login or redirect_uri' } }, R.badRequest),
        },
      },
      '/oauth/token': {
        post: {
          summary: 'Token endpoint',
          requestBody: reqBody({
            grant_type:    { type: 'string', description: 'OAuth grant type', enum: ['authorization_code', 'refresh_token', 'client_credentials'] },
            code:          { type: 'string', description: 'Authorization code (for authorization_code grant)' },
            refresh_token: { type: 'string', description: 'Refresh token (for refresh_token grant)' },
            client_id:     { type: 'string', description: 'OAuth client ID' },
            client_secret: { type: 'string', description: 'OAuth client secret' },
          }, ['grant_type']),
          responses: merge(
            { '200': objResp('Token response', {
              access_token:  { type: 'string' },
              token_type:    { type: 'string' },
              expires_in:    { type: 'integer' },
              refresh_token: { type: 'string' },
              id_token:      { type: 'string', description: 'OpenID Connect ID token' },
            }) },
            R.badRequest, R.unauthorized,
          ),
        },
      },
      '/oauth/userinfo': {
        get: {
          summary: 'OpenID userinfo',
          responses: merge(
            { '200': objResp('User claims', { sub: { type: 'string' }, email: { type: 'string' }, name: { type: 'string' }, email_verified: { type: 'boolean' } }) },
            R.unauthorized,
          ),
        },
      },
      '/sessions': {
        get: {
          summary: 'List active sessions',
          responses: merge(
            { '200': listResp('Sessions', { sessionId: { type: 'string' }, device: { type: 'string' }, ip: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) },
            R.unauthorized,
          ),
        },
      },
      '/sessions/{sessionId}': {
        delete: { summary: 'Revoke session', parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
    },
  },
  '4.0.0': {
    ...base('Identity & Access', '4.0.0', 'Zero-trust continuous verification.'),
    paths: {
      '/oauth/token': {
        post: {
          summary: 'Token endpoint',
          requestBody: reqBody({
            grant_type:         { type: 'string', enum: ['authorization_code', 'refresh_token', 'client_credentials'] },
            code:               { type: 'string',  description: 'Authorization code' },
            refresh_token:      { type: 'string',  description: 'Refresh token' },
            client_id:          { type: 'string',  description: 'OAuth client ID' },
            client_secret:      { type: 'string',  description: 'OAuth client secret' },
            device_fingerprint: { type: 'string',  description: 'Device fingerprint for zero-trust verification' },
          }, ['grant_type']),
          responses: merge({ '200': objResp('Tokens', { access_token: { type: 'string' }, refresh_token: { type: 'string' }, expires_in: { type: 'integer' }, trust_score: { type: 'number', description: 'Device trust score 0–1' } }) }, R.badRequest, R.unauthorized, R.forbidden),
        },
      },
      '/oauth/revoke': {
        post: {
          summary: 'Revoke token',
          requestBody: reqBody({ token: { type: 'string', description: 'Token to revoke' }, token_type_hint: { type: 'string', enum: ['access_token', 'refresh_token'] } }, ['token']),
          responses: merge({ '200': { description: 'Token revoked' } }, R.badRequest),
        },
      },
      '/sessions': {
        get: { summary: 'List active sessions', responses: merge({ '200': listResp('Sessions', { sessionId: { type: 'string' }, device: { type: 'string' }, trustScore: { type: 'number' }, lastSeen: { type: 'string', format: 'date-time' } }) }, R.unauthorized) },
      },
      '/sessions/{sessionId}': {
        delete: { summary: 'Revoke session', parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/users/{userId}/trust-score': {
        get: { summary: 'Get device trust score', parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Trust score', { userId: { type: 'string' }, score: { type: 'number', description: 'Score 0–1; below 0.5 triggers step-up auth' }, factors: { type: 'array', items: { type: 'string' } } }) }, R.notFound, R.forbidden) },
      },
      '/policies': {
        get: { summary: 'List access policies', responses: merge({ '200': listResp('Policies', { id: { type: 'string' }, effect: { type: 'string', enum: ['allow', 'deny'] }, subjects: { type: 'array', items: { type: 'string' } } }) }, R.forbidden) },
        post: {
          summary: 'Create policy',
          requestBody: reqBody({
            effect:    { type: 'string', enum: ['allow', 'deny'], description: 'Policy effect' },
            subjects:  { type: 'array',  items: { type: 'string' }, description: 'User or group IDs' },
            resources: { type: 'array',  items: { type: 'string' }, description: 'Resource patterns (e.g. "payment:*")' },
            rules:     { type: 'array',  items: { type: 'object' }, description: 'Condition rules' },
          }, ['effect', 'subjects', 'resources']),
          responses: merge({ '201': objResp('Policy created', { id: { type: 'string' }, effect: { type: 'string' } }) }, R.badRequest, R.forbidden),
        },
      },
      '/policies/{policyId}': {
        put: {
          summary: 'Update policy',
          parameters: [{ name: 'policyId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ effect: { type: 'string' }, subjects: { type: 'array', items: { type: 'string' } }, resources: { type: 'array', items: { type: 'string' } } }),
          responses: merge({ '200': objResp('Updated policy', { id: { type: 'string' }, effect: { type: 'string' } }) }, R.notFound, R.forbidden),
        },
        delete: { summary: 'Delete policy', parameters: [{ name: 'policyId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound, R.forbidden) },
      },
    },
  },
};

// ── Notifications ─────────────────────────────────────────────────────────────

export const notificationsSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Notifications', '1.0.0', 'Email notification delivery via SendGrid.'),
    paths: {
      '/notifications/send': {
        post: {
          summary: 'Send notification',
          requestBody: reqBody({
            to:         { type: 'string', format: 'email', description: 'Recipient email address' },
            templateId: { type: 'string', description: 'SendGrid template ID' },
            variables:  { type: 'object', description: 'Template variable substitutions' },
          }, ['to', 'templateId']),
          responses: merge({ '201': objResp('Notification queued', { id: { type: 'string' }, status: { type: 'string', enum: ['queued', 'sent', 'failed'] } }) }, R.badRequest, R.unprocessable),
        },
      },
      '/notifications/{id}': {
        get: {
          summary: 'Get notification status',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Notification', { id: { type: 'string' }, to: { type: 'string' }, status: { type: 'string', enum: ['queued', 'sent', 'failed'] }, sentAt: { type: 'string', format: 'date-time' } }) }, R.notFound),
        },
      },
    },
  },
  '3.0.0': {
    ...base('Notifications', '3.0.0', 'Unified multi-channel delivery pipeline.'),
    paths: {
      '/notifications/send': {
        post: {
          summary: 'Send notification',
          requestBody: reqBody({
            channel:    { type: 'string',  description: 'Delivery channel', enum: ['email', 'sms', 'push', 'in-app'] },
            recipient:  { type: 'string',  description: 'Email, phone number, or device token depending on channel' },
            templateId: { type: 'string',  description: 'Template ID' },
            variables:  { type: 'object',  description: 'Template variables' },
            priority:   { type: 'string',  description: 'Delivery priority', enum: ['low', 'normal', 'high'] },
          }, ['channel', 'recipient', 'templateId']),
          responses: merge({ '201': objResp('Notification sent', { id: { type: 'string' }, channel: { type: 'string' }, status: { type: 'string' } }) }, R.badRequest, R.unprocessable),
        },
      },
      '/notifications/{id}': {
        get: { summary: 'Get notification', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Notification', { id: { type: 'string' }, channel: { type: 'string' }, status: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
      },
      '/notifications/{id}/status': {
        get: { summary: 'Delivery status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Status', { id: { type: 'string' }, status: { type: 'string', enum: ['queued', 'dispatched', 'delivered', 'failed'] }, attempts: { type: 'integer' }, deliveredAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
      },
      '/templates': {
        get: { summary: 'List templates', parameters: [{ name: 'channel', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': listResp('Templates', { id: { type: 'string' }, name: { type: 'string' }, channel: { type: 'string' }, subject: { type: 'string' } }) }, R.unauthorized) },
        post: {
          summary: 'Create template',
          requestBody: reqBody({
            name:      { type: 'string', description: 'Template name' },
            channel:   { type: 'string', enum: ['email', 'sms', 'push'], description: 'Target channel' },
            subject:   { type: 'string', description: 'Email subject (required for email channel)' },
            body:      { type: 'string', description: 'Template body with {{variable}} placeholders' },
            variables: { type: 'array', items: { type: 'string' }, description: 'List of required variable names' },
          }, ['name', 'channel', 'body']),
          responses: merge({ '201': objResp('Template created', { id: { type: 'string' }, name: { type: 'string' }, channel: { type: 'string' } }) }, R.badRequest),
        },
      },
      '/templates/{id}': {
        get: { summary: 'Get template', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Template', { id: { type: 'string' }, name: { type: 'string' }, body: { type: 'string' }, channel: { type: 'string' } }) }, R.notFound) },
        put: {
          summary: 'Update template',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ name: { type: 'string' }, subject: { type: 'string' }, body: { type: 'string' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, name: { type: 'string' } }) }, R.notFound, R.badRequest),
        },
        delete: { summary: 'Delete template', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/preferences/{userId}': {
        get: { summary: 'Get user preferences', parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Preferences', { userId: { type: 'string' }, email: { type: 'boolean', description: 'Opt-in to email notifications' }, sms: { type: 'boolean' }, push: { type: 'boolean' } }) }, R.notFound) },
        put: {
          summary: 'Update preferences',
          parameters: [{ name: 'userId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ email: { type: 'boolean' }, sms: { type: 'boolean' }, push: { type: 'boolean' } }),
          responses: merge({ '200': objResp('Updated preferences', { userId: { type: 'string' }, email: { type: 'boolean' }, sms: { type: 'boolean' }, push: { type: 'boolean' } }) }, R.badRequest),
        },
      },
    },
  },
};

// ── FX Rates ──────────────────────────────────────────────────────────────────

export const fxRatesSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('FX Rates', '1.0.0', 'Daily mid-market rates.'),
    paths: {
      '/rates': {
        get: {
          summary: 'Get current rates',
          parameters: [
            { name: 'base',    in: 'query', required: true, schema: { type: 'string' }, description: 'Base currency (ISO 4217)' },
            { name: 'symbols', in: 'query', schema: { type: 'string' }, description: 'Comma-separated target currencies, e.g. GBP,EUR' },
          ],
          responses: merge(
            { '200': objResp('Exchange rates', {
              base:      { type: 'string',  description: 'Base currency code' },
              date:      { type: 'string',  format: 'date', description: 'Rate date' },
              rates:     { type: 'object',  description: 'Map of currency code → exchange rate', additionalProperties: { type: 'number' } },
            }) },
            R.badRequest,
          ),
        },
      },
    },
  },
  '2.0.0': {
    ...base('FX Rates', '2.0.0', 'Historical time-series + real-time rates.'),
    paths: {
      '/rates': {
        get: {
          summary: 'Get latest rates',
          parameters: [{ name: 'base', in: 'query', required: true, schema: { type: 'string' } }, { name: 'symbols', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Rates', { base: { type: 'string' }, timestamp: { type: 'integer', description: 'Unix timestamp' }, rates: { type: 'object', additionalProperties: { type: 'number' } } }) }, R.badRequest, R.tooMany),
        },
      },
      '/rates/convert': {
        post: {
          summary: 'Convert amount',
          requestBody: reqBody({
            from:   { type: 'string',  description: 'Source currency code (ISO 4217)' },
            to:     { type: 'string',  description: 'Target currency code (ISO 4217)' },
            amount: { type: 'number',  description: 'Amount to convert' },
            date:   { type: 'string',  format: 'date', description: 'Historical date (omit for latest rate)' },
          }, ['from', 'to', 'amount']),
          responses: merge({ '200': objResp('Conversion result', { from: { type: 'string' }, to: { type: 'string' }, amount: { type: 'number' }, result: { type: 'number' }, rate: { type: 'number' } }) }, R.badRequest, R.unprocessable),
        },
      },
      '/rates/history': {
        get: {
          summary: 'Historical rate series',
          parameters: [
            { name: 'base',    in: 'query', required: true, schema: { type: 'string' } },
            { name: 'symbols', in: 'query', schema: { type: 'string' } },
            { name: 'from',    in: 'query', required: true, schema: { type: 'string' }, description: 'ISO 8601 date' },
            { name: 'to',      in: 'query', required: true, schema: { type: 'string' }, description: 'ISO 8601 date' },
          ],
          responses: merge({ '200': objResp('Rate history', { base: { type: 'string' }, series: { type: 'object', description: 'Map of date → rates object', additionalProperties: { type: 'object' } } }) }, R.badRequest),
        },
      },
      '/rates/alerts': {
        get: { summary: 'List rate alerts', responses: merge({ '200': listResp('Alerts', { id: { type: 'string' }, pair: { type: 'string' }, threshold: { type: 'number' }, direction: { type: 'string' } }) }, R.unauthorized) },
        post: {
          summary: 'Create rate alert',
          requestBody: reqBody({
            pair:       { type: 'string',  description: 'Currency pair, e.g. USD/EUR' },
            threshold:  { type: 'number',  description: 'Rate threshold that triggers the alert' },
            direction:  { type: 'string',  enum: ['above', 'below'], description: 'Trigger when rate goes above or below threshold' },
            webhookUrl: { type: 'string',  format: 'uri', description: 'URL to POST when alert fires' },
          }, ['pair', 'threshold', 'direction', 'webhookUrl']),
          responses: merge({ '201': objResp('Alert created', { id: { type: 'string' }, pair: { type: 'string' }, threshold: { type: 'number' } }) }, R.badRequest),
        },
      },
      '/rates/alerts/{id}': {
        delete: { summary: 'Delete alert', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
    },
  },
};

// ── Customer Profile ──────────────────────────────────────────────────────────

export const customerProfileSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Customer Profile', '1.0.0', 'Basic profile CRUD.'),
    paths: {
      '/customers': {
        post: {
          summary: 'Create customer',
          requestBody: reqBody({
            firstName:   { type: 'string', description: 'Customer first name' },
            lastName:    { type: 'string', description: 'Customer last name' },
            email:       { type: 'string', format: 'email', description: 'Contact email address' },
            dateOfBirth: { type: 'string', format: 'date', description: 'Date of birth (YYYY-MM-DD)' },
          }, ['firstName', 'lastName', 'email']),
          responses: merge({ '201': objResp('Customer created', { id: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.conflict),
        },
      },
      '/customers/{id}': {
        get: {
          summary: 'Get customer',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Customer', { id: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string' }, dateOfBirth: { type: 'string', format: 'date' } }) }, R.notFound),
        },
        put: {
          summary: 'Update customer',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string', format: 'email' } }),
          responses: merge({ '200': objResp('Updated customer', { id: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string' } }) }, R.badRequest, R.notFound),
        },
      },
    },
  },
  '3.0.0': {
    ...base('Customer Profile', '3.0.0', 'GDPR-compliant profile management.'),
    paths: {
      '/customers': {
        get: {
          summary: 'Search customers',
          parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }, { name: 'kycStatus', in: 'query', schema: { type: 'string' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }],
          responses: merge({ '200': listResp('Customers', { id: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string' }, kycStatus: { type: 'string', enum: ['pending', 'verified', 'rejected'] } }) }, R.unauthorized, R.forbidden),
        },
        post: {
          summary: 'Create customer',
          requestBody: reqBody({
            firstName:   { type: 'string',  description: 'First name' },
            lastName:    { type: 'string',  description: 'Last name' },
            email:       { type: 'string',  format: 'email', description: 'Email address' },
            dateOfBirth: { type: 'string',  format: 'date', description: 'Date of birth' },
            nationality: { type: 'string',  description: 'ISO 3166-1 alpha-2 country code' },
          }, ['firstName', 'lastName', 'email', 'dateOfBirth']),
          responses: merge({ '201': objResp('Customer', { id: { type: 'string' }, email: { type: 'string' }, kycStatus: { type: 'string' } }) }, R.badRequest, R.conflict),
        },
      },
      '/customers/{id}': {
        get: { summary: 'Get customer', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Customer', { id: { type: 'string' }, firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string' }, kycStatus: { type: 'string' }, gdprConsent: { type: 'boolean' } }) }, R.notFound, R.forbidden) },
        put: {
          summary: 'Update customer',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ firstName: { type: 'string' }, lastName: { type: 'string' }, email: { type: 'string', format: 'email' }, nationality: { type: 'string' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, email: { type: 'string' } }) }, R.badRequest, R.notFound),
        },
        delete: { summary: 'GDPR erasure request', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound, R.unprocessable) },
      },
      '/customers/{id}/kyc': {
        get: { summary: 'Get KYC status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('KYC status', { customerId: { type: 'string' }, status: { type: 'string', enum: ['pending', 'verified', 'rejected'] }, updatedAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        post: {
          summary: 'Submit KYC documents',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            documentType: { type: 'string', enum: ['passport', 'id_card', 'driving_licence'], description: 'Identity document type' },
            documentRef:  { type: 'string', description: 'Reference ID of the uploaded document' },
          }, ['documentType', 'documentRef']),
          responses: merge({ '201': objResp('KYC submitted', { status: { type: 'string' }, submittedAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.conflict),
        },
      },
      '/customers/{id}/data-export': {
        post: { summary: 'Request data portability export', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '201': objResp('Export job created', { jobId: { type: 'string' }, estimatedReadyAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
      },
    },
  },
};

// ── Document Storage ──────────────────────────────────────────────────────────

export const documentStorageSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Document Storage', '1.0.0', 'S3-backed upload with virus scanning.'),
    paths: {
      '/documents': {
        post: {
          summary: 'Upload document',
          requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary', description: 'File to upload' }, category: { type: 'string', description: 'Document category (e.g. kyc, contract)' }, ownerId: { type: 'string', description: 'ID of the entity that owns this document' } }, required: ['file', 'ownerId'] } } } },
          responses: merge({ '201': objResp('Document uploaded', { id: { type: 'string' }, filename: { type: 'string' }, size: { type: 'integer', description: 'File size in bytes' }, status: { type: 'string', enum: ['scanning', 'clean', 'infected'] } }) }, R.badRequest, { '415': { description: 'Unsupported media type' } }),
        },
        get: {
          summary: 'List documents',
          parameters: [{ name: 'ownerId', in: 'query', schema: { type: 'string' } }, { name: 'category', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': listResp('Documents', { id: { type: 'string' }, filename: { type: 'string' }, category: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.unauthorized),
        },
      },
      '/documents/{id}': {
        get: { summary: 'Get document metadata', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Document', { id: { type: 'string' }, filename: { type: 'string' }, category: { type: 'string' }, size: { type: 'integer' }, status: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.forbidden) },
        delete: { summary: 'Delete document', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound, R.forbidden) },
      },
      '/documents/{id}/download': {
        get: { summary: 'Download document', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': { description: 'Binary file stream' } }, R.notFound, R.forbidden) },
      },
    },
  },
  '2.0.0': {
    ...base('Document Storage', '2.0.0', 'Retention policies, versioning, and archiving.'),
    paths: {
      '/documents': {
        post: {
          summary: 'Upload document',
          requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' }, category: { type: 'string' }, ownerId: { type: 'string' }, retentionDays: { type: 'integer', description: 'Days to retain before auto-deletion' } }, required: ['file', 'ownerId'] } } } },
          responses: merge({ '201': objResp('Uploaded', { id: { type: 'string' }, filename: { type: 'string' }, version: { type: 'integer' }, retentionExpiresAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, { '415': { description: 'Unsupported media type' } }),
        },
        get: { summary: 'List documents', parameters: [{ name: 'ownerId', in: 'query', schema: { type: 'string' } }, { name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' }, description: 'active | archived | expired' }], responses: merge({ '200': listResp('Documents', { id: { type: 'string' }, filename: { type: 'string' }, status: { type: 'string' }, version: { type: 'integer' } }) }, R.unauthorized) },
      },
      '/documents/{id}': {
        get: { summary: 'Get metadata', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Document', { id: { type: 'string' }, filename: { type: 'string' }, version: { type: 'integer' }, category: { type: 'string' }, status: { type: 'string' }, retentionExpiresAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.forbidden) },
        patch: {
          summary: 'Update metadata / retention',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ category: { type: 'string' }, retentionDays: { type: 'integer', description: 'New retention period in days' }, tags: { type: 'array', items: { type: 'string' } } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, category: { type: 'string' }, retentionExpiresAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.badRequest),
        },
        delete: { summary: 'Delete document', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound, R.forbidden) },
      },
      '/documents/{id}/versions': {
        get: { summary: 'List document versions', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': listResp('Versions', { version: { type: 'integer' }, size: { type: 'integer' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
      },
      '/documents/{id}/download': {
        get: { summary: 'Download document', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'version', in: 'query', schema: { type: 'integer' }, description: 'Version number (default: latest)' }], responses: merge({ '200': { description: 'Binary file stream' } }, R.notFound, R.forbidden) },
      },
      '/documents/{id}/archive': {
        post: { summary: 'Archive document', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Archived', { id: { type: 'string' }, status: { type: 'string' } }) }, R.notFound, R.unprocessable) },
      },
    },
  },
};

// ── Audit Log ─────────────────────────────────────────────────────────────────

export const auditLogSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Audit Log', '1.0.0', 'Append-only event log.'),
    paths: {
      '/events': {
        get: {
          summary: 'Query events',
          parameters: [
            { name: 'entityType', in: 'query', schema: { type: 'string' } },
            { name: 'entityId',   in: 'query', schema: { type: 'string' } },
            { name: 'actor',      in: 'query', schema: { type: 'string' } },
            { name: 'from',       in: 'query', schema: { type: 'string' } },
            { name: 'to',         in: 'query', schema: { type: 'string' } },
            { name: 'limit',      in: 'query', schema: { type: 'integer' } },
          ],
          responses: merge({ '200': listResp('Audit events', { id: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, entityType: { type: 'string' }, entityId: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.forbidden),
        },
      },
      '/events/{id}': {
        get: {
          summary: 'Get event detail',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Audit event', { id: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, entityType: { type: 'string' }, entityId: { type: 'string' }, diff: { type: 'object', description: 'Before/after field values' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.forbidden),
        },
      },
    },
  },
  '2.0.0': {
    ...base('Audit Log', '2.0.0', 'Real-time streaming + CloudEvents spec.'),
    paths: {
      '/events': {
        get: {
          summary: 'Query events',
          parameters: [
            { name: 'entityType', in: 'query', schema: { type: 'string' } },
            { name: 'entityId',   in: 'query', schema: { type: 'string' } },
            { name: 'actor',      in: 'query', schema: { type: 'string' } },
            { name: 'action',     in: 'query', schema: { type: 'string' } },
            { name: 'from',       in: 'query', schema: { type: 'string' } },
            { name: 'to',         in: 'query', schema: { type: 'string' } },
            { name: 'limit',      in: 'query', schema: { type: 'integer' } },
            { name: 'cursor',     in: 'query', schema: { type: 'string' } },
          ],
          responses: merge({ '200': listResp('Audit events', { id: { type: 'string' }, specversion: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, entityType: { type: 'string' }, entityId: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.forbidden),
        },
      },
      '/events/{id}': {
        get: { summary: 'Get event', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Event', { id: { type: 'string' }, action: { type: 'string' }, actor: { type: 'string' }, diff: { type: 'object' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.forbidden) },
      },
      '/streams': {
        get: { summary: 'List SIEM export streams', responses: merge({ '200': listResp('Streams', { id: { type: 'string' }, destination: { type: 'string' }, active: { type: 'boolean' } }) }, R.forbidden) },
        post: {
          summary: 'Create export stream',
          requestBody: reqBody({
            destination: { type: 'string', enum: ['siem', 's3', 'webhook'], description: 'Export destination type' },
            filters:     { type: 'object', description: 'Event filter rules' },
            format:      { type: 'string', enum: ['json', 'cef', 'leef'], description: 'Output format' },
          }, ['destination']),
          responses: merge({ '201': objResp('Stream created', { id: { type: 'string' }, destination: { type: 'string' }, active: { type: 'boolean' } }) }, R.badRequest, R.forbidden),
        },
      },
      '/streams/{id}': {
        patch: {
          summary: 'Update stream config',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ filters: { type: 'object' }, active: { type: 'boolean', description: 'Enable or disable the stream' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, active: { type: 'boolean' } }) }, R.notFound),
        },
        delete: { summary: 'Delete stream', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
    },
  },
};

// ── Webhooks ──────────────────────────────────────────────────────────────────

export const webhooksSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Webhooks', '1.0.0', 'HMAC-SHA256 signed webhook delivery.'),
    paths: {
      '/webhooks': {
        get: {
          summary: 'List webhooks',
          responses: merge({ '200': listResp('Webhooks', { id: { type: 'string' }, url: { type: 'string' }, events: { type: 'array', items: { type: 'string' } }, active: { type: 'boolean' } }) }, R.unauthorized),
        },
        post: {
          summary: 'Register webhook',
          requestBody: reqBody({
            url:    { type: 'string', format: 'uri', description: 'HTTPS endpoint to receive events' },
            events: { type: 'array',  items: { type: 'string' }, description: 'Event types to subscribe to, e.g. ["payment.succeeded"]' },
            secret: { type: 'string', description: 'Signing secret used to verify HMAC signatures' },
          }, ['url', 'events', 'secret']),
          responses: merge({ '201': objResp('Webhook registered', { id: { type: 'string' }, url: { type: 'string' }, events: { type: 'array', items: { type: 'string' } } }) }, R.badRequest),
        },
      },
      '/webhooks/{id}': {
        get: { summary: 'Get webhook', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Webhook', { id: { type: 'string' }, url: { type: 'string' }, events: { type: 'array', items: { type: 'string' } }, active: { type: 'boolean' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        put: {
          summary: 'Update webhook',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ url: { type: 'string', format: 'uri' }, events: { type: 'array', items: { type: 'string' } }, active: { type: 'boolean', description: 'Enable or disable the webhook' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, url: { type: 'string' }, active: { type: 'boolean' } }) }, R.notFound, R.badRequest),
        },
        delete: { summary: 'Delete webhook', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/webhooks/{id}/test': {
        post: {
          summary: 'Send test event',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ eventType: { type: 'string', description: 'Event type to simulate' }, payload: { type: 'object', description: 'Custom payload (optional; defaults to sample payload)' } }, ['eventType']),
          responses: merge({ '200': objResp('Test result', { delivered: { type: 'boolean' }, httpStatus: { type: 'integer' }, durationMs: { type: 'integer' } }) }, R.notFound, R.unprocessable),
        },
      },
      '/webhooks/{id}/deliveries': {
        get: {
          summary: 'List delivery attempts',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' }, description: 'success | failed | pending' }],
          responses: merge({ '200': listResp('Deliveries', { deliveryId: { type: 'string' }, eventType: { type: 'string' }, status: { type: 'string' }, httpStatus: { type: 'integer' }, attemptedAt: { type: 'string', format: 'date-time' } }) }, R.notFound),
        },
      },
    },
  },
};

// ── Feature Flags ─────────────────────────────────────────────────────────────

export const featureFlagsSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Feature Flags', '1.0.0', 'Boolean flags with per-user targeting.'),
    paths: {
      '/flags': {
        get: { summary: 'List flags', responses: merge({ '200': listResp('Flags', { key: { type: 'string' }, enabled: { type: 'boolean' }, description: { type: 'string' } }) }, R.unauthorized) },
        post: {
          summary: 'Create flag',
          requestBody: reqBody({
            key:          { type: 'string',  description: 'Unique flag identifier (e.g. new-checkout-flow)' },
            defaultValue: { type: 'boolean', description: 'Default value when no targeting rule matches' },
            description:  { type: 'string',  description: 'Human-readable description of the flag' },
          }, ['key', 'defaultValue']),
          responses: merge({ '201': objResp('Flag created', { key: { type: 'string' }, enabled: { type: 'boolean' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.conflict),
        },
      },
      '/flags/{key}': {
        get: { summary: 'Get flag', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Flag', { key: { type: 'string' }, enabled: { type: 'boolean' }, defaultValue: { type: 'boolean' }, description: { type: 'string' } }) }, R.notFound) },
        patch: {
          summary: 'Update flag',
          parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ enabled: { type: 'boolean', description: 'Globally enable or disable the flag' }, defaultValue: { type: 'boolean' }, rules: { type: 'array', items: { type: 'object' }, description: 'Targeting rules evaluated in order' } }),
          responses: merge({ '200': objResp('Updated', { key: { type: 'string' }, enabled: { type: 'boolean' } }) }, R.notFound),
        },
        delete: { summary: 'Delete flag', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/flags/{key}/evaluate': {
        post: {
          summary: 'Evaluate flag for context',
          parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            userId:     { type: 'string',  description: 'User to evaluate targeting rules for' },
            attributes: { type: 'object',  description: 'Additional targeting attributes (e.g. country, plan)' },
          }, ['userId']),
          responses: merge({ '200': objResp('Evaluation result', { key: { type: 'string' }, value: { type: 'boolean' }, reason: { type: 'string', description: 'How the value was determined', enum: ['default', 'targeting_rule', 'forced'] } }) }, R.notFound),
        },
      },
    },
  },
  '2.0.0': {
    ...base('Feature Flags', '2.0.0', 'Multivariate flags + analytics.'),
    paths: {
      '/flags': {
        get: { summary: 'List flags', parameters: [{ name: 'type', in: 'query', schema: { type: 'string' }, description: 'boolean | string | number | json' }], responses: merge({ '200': listResp('Flags', { key: { type: 'string' }, type: { type: 'string' }, enabled: { type: 'boolean' } }) }, R.unauthorized) },
        post: {
          summary: 'Create flag',
          requestBody: reqBody({
            key:              { type: 'string', description: 'Unique flag key' },
            type:             { type: 'string', enum: ['boolean', 'string', 'number', 'json'], description: 'Value type' },
            variations:       { type: 'array',  items: { type: 'object' }, description: 'Possible variation values' },
            defaultVariation: { type: 'string', description: 'Key of the default variation' },
          }, ['key', 'type', 'variations', 'defaultVariation']),
          responses: merge({ '201': objResp('Flag created', { key: { type: 'string' }, type: { type: 'string' }, enabled: { type: 'boolean' } }) }, R.badRequest, R.conflict),
        },
      },
      '/flags/{key}': {
        get: { summary: 'Get flag', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Flag', { key: { type: 'string' }, type: { type: 'string' }, enabled: { type: 'boolean' }, variations: { type: 'array', items: { type: 'object' } } }) }, R.notFound) },
        patch: {
          summary: 'Update flag',
          parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ enabled: { type: 'boolean' }, variations: { type: 'array', items: { type: 'object' } }, rolloutPercentage: { type: 'number', description: 'Percentage of traffic to expose (0–100)' } }),
          responses: merge({ '200': objResp('Updated', { key: { type: 'string' }, enabled: { type: 'boolean' } }) }, R.notFound, R.badRequest),
        },
        delete: { summary: 'Archive flag', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/flags/{key}/evaluate': {
        post: {
          summary: 'Evaluate flag',
          parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ userId: { type: 'string' }, attributes: { type: 'object' } }, ['userId']),
          responses: merge({ '200': objResp('Evaluation', { key: { type: 'string' }, value: {}, reason: { type: 'string' }, variationKey: { type: 'string' } }) }, R.notFound),
        },
      },
      '/flags/{key}/analytics': {
        get: { summary: 'Flag impression stats', parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }, { name: 'from', in: 'query', schema: { type: 'string' } }, { name: 'to', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': objResp('Analytics', { key: { type: 'string' }, impressions: { type: 'integer' }, uniqueUsers: { type: 'integer' }, variationBreakdown: { type: 'object', additionalProperties: { type: 'integer' } } }) }, R.notFound) },
      },
    },
  },
};

// ── Search ────────────────────────────────────────────────────────────────────

export const searchSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Search', '1.0.0', 'Elasticsearch-backed full-text search.'),
    paths: {
      '/search': {
        get: {
          summary: 'Full-text search',
          parameters: [
            { name: 'q',       in: 'query', required: true, schema: { type: 'string' }, description: 'Search query' },
            { name: 'index',   in: 'query', schema: { type: 'string' }, description: 'customers | transactions | documents (default: all)' },
            { name: 'filters', in: 'query', schema: { type: 'string' }, description: 'JSON-encoded filter object' },
            { name: 'limit',   in: 'query', schema: { type: 'integer' } },
            { name: 'offset',  in: 'query', schema: { type: 'integer' } },
          ],
          responses: merge(
            { '200': objResp('Search results', {
              total:   { type: 'integer', description: 'Total matching documents' },
              hits:    { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, index: { type: 'string' }, score: { type: 'number' }, source: { type: 'object' } } }, description: 'Result documents with relevance scores' },
              took:    { type: 'integer', description: 'Query time in milliseconds' },
            }) },
            R.badRequest, R.tooMany,
          ),
        },
      },
      '/search/suggest': {
        get: {
          summary: 'Autocomplete suggestions',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }, { name: 'index', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Suggestions', { suggestions: { type: 'array', items: { type: 'string' } } }) }, R.badRequest),
        },
      },
      '/search/reindex': {
        post: {
          summary: 'Trigger reindex (admin)',
          requestBody: reqBody({
            index: { type: 'string', description: 'Index name to reindex (omit for all)' },
            scope: { type: 'string', enum: ['full', 'incremental'], description: 'Reindex scope' },
          }),
          responses: merge({ '202': { description: 'Accepted — reindex job queued' } }, R.forbidden),
        },
      },
    },
  },
};

// ── Rate Limiter ──────────────────────────────────────────────────────────────

export const rateLimiterSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Rate Limiter', '1.0.0', 'Fixed-window rate limiting per API key.'),
    paths: {
      '/limits': {
        get: { summary: 'List configured limits', responses: merge({ '200': listResp('Limit rules', { id: { type: 'string' }, apiKey: { type: 'string' }, windowSecs: { type: 'integer' }, maxRequests: { type: 'integer' } }) }, R.forbidden) },
        post: {
          summary: 'Create limit rule',
          requestBody: reqBody({
            apiKey:      { type: 'string',  description: 'API key to apply the rule to' },
            scope:       { type: 'string',  description: 'Alternative: scope identifier (endpoint, service)' },
            windowSecs:  { type: 'integer', description: 'Window duration in seconds' },
            maxRequests: { type: 'integer', description: 'Maximum requests allowed in the window' },
          }, ['windowSecs', 'maxRequests']),
          responses: merge({ '201': objResp('Rule created', { id: { type: 'string' }, windowSecs: { type: 'integer' }, maxRequests: { type: 'integer' } }) }, R.badRequest, R.conflict),
        },
      },
      '/limits/{id}': {
        patch: {
          summary: 'Update rule',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ maxRequests: { type: 'integer' }, windowSecs: { type: 'integer' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, maxRequests: { type: 'integer' }, windowSecs: { type: 'integer' } }) }, R.notFound, R.badRequest),
        },
        delete: { summary: 'Delete rule', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/check': {
        post: {
          summary: 'Check rate limit for a key',
          requestBody: reqBody({
            apiKey:   { type: 'string', description: 'API key to check' },
            endpoint: { type: 'string', description: 'Target endpoint (e.g. POST /charges)' },
          }, ['apiKey']),
          responses: merge({ '200': objResp('Rate limit status', { allowed: { type: 'boolean', description: 'Whether the request is allowed' }, remaining: { type: 'integer', description: 'Requests remaining in window' }, resetAt: { type: 'string', format: 'date-time', description: 'When the window resets' } }) }, R.tooMany),
        },
      },
    },
  },
  '1.1.0': {
    ...base('Rate Limiter', '1.1.0', 'Sliding window + burst allowance.'),
    paths: {
      '/limits': {
        get: { summary: 'List rules', parameters: [{ name: 'scope', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': listResp('Rules', { id: { type: 'string' }, scope: { type: 'string' }, algorithm: { type: 'string' }, maxRequests: { type: 'integer' }, burstAllowance: { type: 'integer' } }) }, R.forbidden) },
        post: {
          summary: 'Create rule',
          requestBody: reqBody({
            scope:          { type: 'string',  description: 'Scope identifier (apiKey, service, user)' },
            algorithm:      { type: 'string',  enum: ['fixed', 'sliding'], description: 'Rate limiting algorithm' },
            windowSecs:     { type: 'integer', description: 'Window size in seconds' },
            maxRequests:    { type: 'integer', description: 'Max allowed requests per window' },
            burstAllowance: { type: 'integer', description: 'Extra requests allowed in burst scenarios' },
          }, ['scope', 'algorithm', 'windowSecs', 'maxRequests']),
          responses: merge({ '201': objResp('Rule', { id: { type: 'string' }, scope: { type: 'string' }, algorithm: { type: 'string' }, maxRequests: { type: 'integer' } }) }, R.badRequest, R.conflict),
        },
      },
      '/limits/{id}': {
        get: { summary: 'Get rule', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Rule', { id: { type: 'string' }, algorithm: { type: 'string' }, maxRequests: { type: 'integer' }, burstAllowance: { type: 'integer' } }) }, R.notFound) },
        patch: {
          summary: 'Update rule',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ maxRequests: { type: 'integer' }, windowSecs: { type: 'integer' }, burstAllowance: { type: 'integer' }, active: { type: 'boolean' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, active: { type: 'boolean' } }) }, R.notFound),
        },
        delete: { summary: 'Delete rule', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/check': {
        post: {
          summary: 'Check + decrement counter',
          requestBody: reqBody({
            apiKey:   { type: 'string',  description: 'API key to check' },
            endpoint: { type: 'string',  description: 'Target endpoint' },
            cost:     { type: 'integer', description: 'Request cost to deduct from budget (default 1)' },
          }, ['apiKey']),
          responses: merge({ '200': objResp('Check result', { allowed: { type: 'boolean' }, remaining: { type: 'integer' }, resetAt: { type: 'string', format: 'date-time' }, burstRemaining: { type: 'integer' } }) }, R.tooMany),
        },
      },
      '/status/{apiKey}': {
        get: { summary: 'Get current usage', parameters: [{ name: 'apiKey', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Usage', { apiKey: { type: 'string' }, used: { type: 'integer' }, limit: { type: 'integer' }, remaining: { type: 'integer' }, resetAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
      },
    },
  },
};

// ── Reporting ─────────────────────────────────────────────────────────────────

export const reportingSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Reporting', '1.0.0', 'Monthly statement PDF generation.'),
    paths: {
      '/reports': {
        get: {
          summary: 'List reports',
          parameters: [{ name: 'type', in: 'query', schema: { type: 'string' } }, { name: 'from', in: 'query', schema: { type: 'string' } }, { name: 'to', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': listResp('Reports', { id: { type: 'string' }, type: { type: 'string' }, status: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.unauthorized),
        },
        post: {
          summary: 'Generate report',
          requestBody: reqBody({
            type:   { type: 'string',  enum: ['statement', 'transaction', 'audit'], description: 'Report type' },
            period: { type: 'string',  description: 'Reporting period in YYYY-MM format' },
            format: { type: 'string',  enum: ['pdf', 'csv'], description: 'Output format' },
          }, ['type', 'period', 'format']),
          responses: merge({ '201': objResp('Report job created', { id: { type: 'string' }, status: { type: 'string', enum: ['pending', 'processing', 'ready'] }, estimatedReadyAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.unprocessable),
        },
      },
      '/reports/{id}': {
        get: { summary: 'Get report status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Report', { id: { type: 'string' }, type: { type: 'string' }, status: { type: 'string' }, format: { type: 'string' }, downloadUrl: { type: 'string', description: 'Pre-signed download URL (when ready)' } }) }, R.notFound) },
        delete: { summary: 'Delete report', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/reports/{id}/download': {
        get: { summary: 'Download report file', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': { description: 'PDF or CSV file stream' } }, R.notFound, { '202': { description: 'Report still generating' } }) },
      },
    },
  },
  '2.0.0': {
    ...base('Reporting', '2.0.0', 'Async job queue for large reports.'),
    paths: {
      '/reports': {
        get: {
          summary: 'List reports',
          parameters: [{ name: 'type', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' }, description: 'pending | processing | ready | failed' }, { name: 'limit', in: 'query', schema: { type: 'integer' } }],
          responses: merge({ '200': listResp('Reports', { id: { type: 'string' }, type: { type: 'string' }, status: { type: 'string', enum: ['pending', 'processing', 'ready', 'failed'] }, format: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.unauthorized),
        },
        post: {
          summary: 'Queue report generation',
          requestBody: reqBody({
            type:        { type: 'string',  enum: ['statement', 'transaction', 'audit', 'reconciliation'], description: 'Report type' },
            period:      { type: 'string',  description: 'ISO 8601 period (e.g. 2024-01 or 2024-Q1)' },
            format:      { type: 'string',  enum: ['pdf', 'csv', 'xlsx'], description: 'Output file format' },
            filters:     { type: 'object',  description: 'Additional report filters' },
            notifyEmail: { type: 'string',  format: 'email', description: 'Email to notify when report is ready' },
          }, ['type', 'period', 'format']),
          responses: merge({ '202': objResp('Job queued', { id: { type: 'string' }, status: { type: 'string' }, estimatedReadyAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.unprocessable),
        },
      },
      '/reports/{id}': {
        get: { summary: 'Get report + status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Report', { id: { type: 'string' }, type: { type: 'string' }, status: { type: 'string' }, format: { type: 'string' }, downloadUrl: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        delete: { summary: 'Cancel or delete report', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
      '/reports/{id}/download': {
        get: { summary: 'Download when ready', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': { description: 'File stream (PDF, CSV, or XLSX)' } }, { '202': { description: 'Still processing' } }, R.notFound) },
      },
      '/schedules': {
        get: { summary: 'List scheduled reports', responses: merge({ '200': listResp('Schedules', { id: { type: 'string' }, cron: { type: 'string' }, reportType: { type: 'string' }, active: { type: 'boolean' } }) }, R.unauthorized) },
        post: {
          summary: 'Create schedule',
          requestBody: reqBody({
            reportConfig: { type: 'object', description: 'Report configuration (type, format, filters)' },
            cron:         { type: 'string', description: 'Cron expression, e.g. "0 8 1 * *" for 1st of month at 08:00' },
            recipients:   { type: 'array', items: { type: 'string', format: 'email' }, description: 'Email addresses to deliver the report to' },
          }, ['reportConfig', 'cron', 'recipients']),
          responses: merge({ '201': objResp('Schedule created', { id: { type: 'string' }, cron: { type: 'string' }, nextRunAt: { type: 'string', format: 'date-time' } }) }, R.badRequest),
        },
      },
      '/schedules/{id}': {
        patch: {
          summary: 'Update schedule',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ cron: { type: 'string' }, active: { type: 'boolean' }, recipients: { type: 'array', items: { type: 'string', format: 'email' } } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, active: { type: 'boolean' }, nextRunAt: { type: 'string', format: 'date-time' } }) }, R.notFound),
        },
        delete: { summary: 'Delete schedule', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound) },
      },
    },
  },
};

// ── Onboarding ────────────────────────────────────────────────────────────────

export const onboardingSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Onboarding', '1.0.0', 'Digital onboarding flow for new customers.'),
    paths: {
      '/onboarding/sessions': {
        post: {
          summary: 'Start onboarding session',
          requestBody: reqBody({
            email:       { type: 'string', format: 'email', description: 'Applicant email address' },
            firstName:   { type: 'string', description: 'Applicant first name' },
            lastName:    { type: 'string', description: 'Applicant last name' },
            nationality: { type: 'string', description: 'ISO 3166-1 alpha-2 country code' },
          }, ['email', 'firstName', 'lastName']),
          responses: merge({ '201': objResp('Session created', { sessionId: { type: 'string' }, status: { type: 'string', enum: ['started', 'kyc_pending', 'selfie_pending', 'complete', 'rejected'] }, expiresAt: { type: 'string', format: 'date-time' } }) }, R.badRequest, R.conflict),
        },
      },
      '/onboarding/sessions/{sessionId}': {
        get: {
          summary: 'Get session status',
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Session', { sessionId: { type: 'string' }, status: { type: 'string' }, steps: { type: 'array', items: { type: 'object', properties: { step: { type: 'string' }, status: { type: 'string' } } } } }) }, R.notFound),
        },
      },
      '/onboarding/sessions/{sessionId}/kyc': {
        post: {
          summary: 'Submit KYC document',
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            documentType: { type: 'string', enum: ['passport', 'id_card', 'driving_licence'], description: 'Identity document type' },
            documentRef:  { type: 'string', description: 'Reference ID from the document upload step' },
          }, ['documentType', 'documentRef']),
          responses: merge({ '201': objResp('KYC submitted', { status: { type: 'string' }, nextStep: { type: 'string' } }) }, R.badRequest, R.notFound, R.unprocessable),
        },
      },
      '/onboarding/sessions/{sessionId}/selfie': {
        post: {
          summary: 'Submit liveness selfie',
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            imageBase64: { type: 'string', description: 'Base64-encoded selfie image' },
            uploadUrl:   { type: 'string', format: 'uri', description: 'Pre-signed S3 URL (alternative to imageBase64)' },
          }),
          responses: merge({ '200': objResp('Selfie accepted', { livenessScore: { type: 'number', description: 'Liveness confidence score 0–1' }, status: { type: 'string' } }) }, R.badRequest, R.notFound, R.unprocessable),
        },
      },
      '/onboarding/sessions/{sessionId}/complete': {
        post: {
          summary: 'Finalise onboarding',
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Onboarding complete', { customerId: { type: 'string' }, status: { type: 'string', enum: ['approved', 'manual_review'] } }) }, R.notFound, R.unprocessable),
        },
      },
    },
  },
};

// ── Locate Us ─────────────────────────────────────────────────────────────────

export const locateUsSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Locate Us', '1.0.0', 'Branch and ATM locator.'),
    paths: {
      '/locations': {
        get: {
          summary: 'List locations',
          parameters: [
            { name: 'type',   in: 'query', schema: { type: 'string' }, description: 'branch | atm' },
            { name: 'lat',    in: 'query', schema: { type: 'number' }, description: 'Latitude of search origin' },
            { name: 'lng',    in: 'query', schema: { type: 'number' }, description: 'Longitude of search origin' },
            { name: 'radius', in: 'query', schema: { type: 'integer' }, description: 'Search radius in metres' },
          ],
          responses: merge({ '200': listResp('Locations', { id: { type: 'string' }, type: { type: 'string', enum: ['branch', 'atm'] }, name: { type: 'string' }, address: { type: 'string' }, lat: { type: 'number' }, lng: { type: 'number' }, distanceM: { type: 'integer', description: 'Distance in metres from search origin' } }) }, R.badRequest),
        },
      },
      '/locations/{id}': {
        get: {
          summary: 'Get location detail',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Location', { id: { type: 'string' }, type: { type: 'string' }, name: { type: 'string' }, address: { type: 'string' }, lat: { type: 'number' }, lng: { type: 'number' }, phone: { type: 'string' }, openingHours: { type: 'object' } }) }, R.notFound),
        },
      },
    },
  },
  '3.0.0': {
    ...base('Locate Us', '3.0.0', 'Accessibility filters + opening hours.'),
    paths: {
      '/locations': {
        get: {
          summary: 'List locations',
          parameters: [
            { name: 'type',       in: 'query', schema: { type: 'string' } },
            { name: 'lat',        in: 'query', schema: { type: 'number' } },
            { name: 'lng',        in: 'query', schema: { type: 'number' } },
            { name: 'radius',     in: 'query', schema: { type: 'integer' } },
            { name: 'accessible', in: 'query', schema: { type: 'boolean' }, description: 'Wheelchair accessible only' },
            { name: 'openNow',    in: 'query', schema: { type: 'boolean' } },
          ],
          responses: merge({ '200': listResp('Locations', { id: { type: 'string' }, type: { type: 'string' }, name: { type: 'string' }, address: { type: 'string' }, accessible: { type: 'boolean' }, isOpen: { type: 'boolean' }, distanceM: { type: 'integer' } }) }, R.badRequest),
        },
      },
      '/locations/{id}': {
        get: {
          summary: 'Get location detail',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Location', { id: { type: 'string' }, type: { type: 'string' }, name: { type: 'string' }, address: { type: 'string' }, lat: { type: 'number' }, lng: { type: 'number' }, accessible: { type: 'boolean' }, openingHours: { type: 'object', description: 'Map of day → { open: string, close: string }' } }) }, R.notFound),
        },
      },
      '/locations/{id}/availability': {
        get: {
          summary: 'Real-time ATM availability',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: merge({ '200': objResp('Availability', { id: { type: 'string' }, online: { type: 'boolean' }, cashAvailable: { type: 'boolean' }, lastCheckedAt: { type: 'string', format: 'date-time' } }) }, R.notFound),
        },
      },
    },
  },
};

// ── Contact Us ────────────────────────────────────────────────────────────────

export const contactUsSchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Contact Us', '1.0.0', 'Support ticket creation and tracking.'),
    paths: {
      '/tickets': {
        get: {
          summary: 'List tickets',
          parameters: [{ name: 'status', in: 'query', schema: { type: 'string' }, description: 'open | pending | resolved | closed' }, { name: 'customerId', in: 'query', schema: { type: 'string' } }],
          responses: merge({ '200': listResp('Tickets', { id: { type: 'string' }, subject: { type: 'string' }, status: { type: 'string', enum: ['open', 'pending', 'resolved', 'closed'] }, category: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.unauthorized),
        },
        post: {
          summary: 'Create ticket',
          requestBody: reqBody({
            subject:     { type: 'string', description: 'Brief ticket subject' },
            description: { type: 'string', description: 'Detailed description of the issue' },
            category:    { type: 'string', description: 'Issue category', enum: ['billing', 'technical', 'account', 'fraud', 'other'] },
            customerId:  { type: 'string', description: 'Customer ID raising the ticket' },
          }, ['subject', 'description', 'customerId']),
          responses: merge({ '201': objResp('Ticket created', { id: { type: 'string' }, subject: { type: 'string' }, status: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.badRequest),
        },
      },
      '/tickets/{id}': {
        get: { summary: 'Get ticket', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Ticket', { id: { type: 'string' }, subject: { type: 'string' }, description: { type: 'string' }, status: { type: 'string' }, category: { type: 'string' }, assignedTo: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        patch: {
          summary: 'Update status',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            status:     { type: 'string', enum: ['open', 'pending', 'resolved', 'closed'], description: 'New ticket status' },
            assignedTo: { type: 'string', description: 'Agent user ID to assign the ticket to' },
            note:       { type: 'string', description: 'Internal note for the status change' },
          }),
          responses: merge({ '200': objResp('Updated ticket', { id: { type: 'string' }, status: { type: 'string' }, assignedTo: { type: 'string' } }) }, R.notFound, R.badRequest),
        },
      },
      '/tickets/{id}/messages': {
        get: { summary: 'Get messages', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': listResp('Messages', { messageId: { type: 'string' }, authorId: { type: 'string' }, body: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        post: {
          summary: 'Add message',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            body:        { type: 'string', description: 'Message body' },
            authorId:    { type: 'string', description: 'ID of the message author' },
            attachments: { type: 'array',  items: { type: 'string' }, description: 'Document IDs to attach' },
          }, ['body', 'authorId']),
          responses: merge({ '201': objResp('Message added', { messageId: { type: 'string' }, body: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } }) }, R.notFound),
        },
      },
    },
  },
};

// ── Data Pipeline (unpublished) ───────────────────────────────────────────────

export const dataPipelineSchemas: Record<string, object> = {
  '0.1.0': {
    ...base('Data Pipeline', '0.1.0', 'Alpha — internal ETL, not for external use.'),
    paths: {
      '/pipelines': {
        get: { summary: 'List pipelines', responses: merge({ '200': listResp('Pipelines', { id: { type: 'string' }, name: { type: 'string' }, source: { type: 'string' }, destination: { type: 'string' }, active: { type: 'boolean' } }) }, R.forbidden) },
        post: {
          summary: 'Create pipeline',
          requestBody: reqBody({
            name:        { type: 'string', description: 'Pipeline name' },
            source:      { type: 'string', description: 'Source connection string or type' },
            destination: { type: 'string', description: 'Destination connection string or type' },
            schema:      { type: 'object', description: 'Field mapping schema' },
            schedule:    { type: 'string', description: 'Cron expression for scheduled runs' },
          }, ['name', 'source', 'destination']),
          responses: merge({ '201': objResp('Pipeline created', { id: { type: 'string' }, name: { type: 'string' }, active: { type: 'boolean' } }) }, R.badRequest, R.forbidden),
        },
      },
      '/pipelines/{id}': {
        get: { summary: 'Get pipeline', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Pipeline', { id: { type: 'string' }, name: { type: 'string' }, source: { type: 'string' }, destination: { type: 'string' }, schedule: { type: 'string' }, active: { type: 'boolean' } }) }, R.notFound, R.forbidden) },
        patch: {
          summary: 'Update pipeline',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ schedule: { type: 'string' }, active: { type: 'boolean' }, transformRules: { type: 'array', items: { type: 'object' }, description: 'Field transformation rules' } }),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, active: { type: 'boolean' } }) }, R.notFound, R.forbidden),
        },
        delete: { summary: 'Delete pipeline', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge(R.noContent, R.notFound, R.forbidden) },
      },
      '/pipelines/{id}/runs': {
        get: { summary: 'List run history', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' }, description: 'running | success | failed' }], responses: merge({ '200': listResp('Runs', { runId: { type: 'string' }, status: { type: 'string' }, rowsProcessed: { type: 'integer' }, startedAt: { type: 'string', format: 'date-time' }, completedAt: { type: 'string', format: 'date-time' } }) }, R.notFound) },
        post: { summary: 'Trigger manual run', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '201': objResp('Run started', { runId: { type: 'string' }, status: { type: 'string' } }) }, R.notFound, R.unprocessable) },
      },
    },
  },
};

// ── Security (unpublished) ────────────────────────────────────────────────────

export const securitySchemas: Record<string, object> = {
  '1.0.0': {
    ...base('Security', '1.0.0', 'Internal threat detection — not public.'),
    paths: {
      '/threats': {
        get: {
          summary: 'List detected threats',
          parameters: [
            { name: 'severity', in: 'query', schema: { type: 'string' }, description: 'low | medium | high | critical' },
            { name: 'from',     in: 'query', schema: { type: 'string' } },
            { name: 'to',       in: 'query', schema: { type: 'string' } },
          ],
          responses: merge({ '200': listResp('Threats', { id: { type: 'string' }, type: { type: 'string' }, severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] }, status: { type: 'string', enum: ['open', 'investigating', 'resolved'] }, detectedAt: { type: 'string', format: 'date-time' } }) }, R.forbidden),
        },
      },
      '/threats/{id}': {
        get: { summary: 'Get threat detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Threat', { id: { type: 'string' }, type: { type: 'string' }, severity: { type: 'string' }, description: { type: 'string' }, affectedResources: { type: 'array', items: { type: 'string' } }, status: { type: 'string' } }) }, R.notFound, R.forbidden) },
        patch: {
          summary: 'Update status (triage)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({
            status: { type: 'string', enum: ['open', 'investigating', 'resolved'], description: 'Updated triage status' },
            notes:  { type: 'string', description: 'Analyst notes' },
          }, ['status']),
          responses: merge({ '200': objResp('Updated threat', { id: { type: 'string' }, status: { type: 'string' }, updatedAt: { type: 'string', format: 'date-time' } }) }, R.notFound, R.forbidden),
        },
      },
      '/scans': {
        post: {
          summary: 'Trigger vulnerability scan',
          requestBody: reqBody({
            target:   { type: 'string', description: 'Target resource or IP range to scan' },
            scanType: { type: 'string', enum: ['full', 'quick'], description: 'Scan depth' },
          }, ['target']),
          responses: merge({ '201': objResp('Scan started', { scanId: { type: 'string' }, status: { type: 'string' }, estimatedDurationSecs: { type: 'integer' } }) }, R.badRequest, R.forbidden),
        },
      },
    },
  },
  '2.0.0': {
    ...base('Security', '2.0.0', 'CVE feed + automated remediation.'),
    paths: {
      '/threats': {
        get: { summary: 'List threats', parameters: [{ name: 'severity', in: 'query', schema: { type: 'string' } }, { name: 'source', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': listResp('Threats', { id: { type: 'string' }, severity: { type: 'string' }, source: { type: 'string' }, status: { type: 'string' }, detectedAt: { type: 'string', format: 'date-time' } }) }, R.forbidden) },
      },
      '/threats/{id}': {
        get: { summary: 'Get threat', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Threat', { id: { type: 'string' }, severity: { type: 'string' }, description: { type: 'string' }, cveIds: { type: 'array', items: { type: 'string' } }, status: { type: 'string' } }) }, R.notFound, R.forbidden) },
        patch: {
          summary: 'Triage threat',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: reqBody({ status: { type: 'string', enum: ['open', 'investigating', 'resolved'] }, assignee: { type: 'string', description: 'Analyst user ID' }, notes: { type: 'string' } }, ['status']),
          responses: merge({ '200': objResp('Updated', { id: { type: 'string' }, status: { type: 'string' }, assignee: { type: 'string' } }) }, R.notFound, R.forbidden),
        },
      },
      '/cves': {
        get: { summary: 'Query CVE feed', parameters: [{ name: 'severity', in: 'query', schema: { type: 'string' }, description: 'CVSS severity filter' }, { name: 'product', in: 'query', schema: { type: 'string' } }], responses: merge({ '200': listResp('CVEs', { cveId: { type: 'string' }, severity: { type: 'string' }, cvssScore: { type: 'number' }, product: { type: 'string' }, publishedAt: { type: 'string', format: 'date-time' } }) }, R.forbidden) },
      },
      '/remediations/{cveId}': {
        get: { summary: 'Get remediation suggestions', parameters: [{ name: 'cveId', in: 'path', required: true, schema: { type: 'string' } }], responses: merge({ '200': objResp('Remediations', { cveId: { type: 'string' }, steps: { type: 'array', items: { type: 'string' } }, patchAvailable: { type: 'boolean' }, urgency: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] } }) }, R.notFound, R.forbidden) },
      },
      '/scans': {
        post: {
          summary: 'Trigger scan',
          requestBody: reqBody({
            target:         { type: 'string',  description: 'Scan target (IP, CIDR, or hostname)' },
            scanType:       { type: 'string',  enum: ['full', 'quick'], description: 'Scan depth' },
            autoRemediate:  { type: 'boolean', description: 'Automatically apply available patches' },
          }, ['target']),
          responses: merge({ '201': objResp('Scan started', { scanId: { type: 'string' }, status: { type: 'string' }, autoRemediate: { type: 'boolean' } }) }, R.badRequest, R.forbidden),
        },
      },
    },
  },
};

// ── Lookup map ────────────────────────────────────────────────────────────────

export const SERVICE_SCHEMAS: Record<string, Record<string, object>> = {
  'Payment Gateway': paymentGatewaySchemas,
  'Identity & Access': identitySchemas,
  'Notifications': notificationsSchemas,
  'FX Rates': fxRatesSchemas,
  'Customer Profile': customerProfileSchemas,
  'Document Storage': documentStorageSchemas,
  'Audit Log': auditLogSchemas,
  'Webhooks': webhooksSchemas,
  'Feature Flags': featureFlagsSchemas,
  'Search': searchSchemas,
  'Rate Limiter': rateLimiterSchemas,
  'Reporting': reportingSchemas,
  'Onboarding': onboardingSchemas,
  'Locate Us': locateUsSchemas,
  'Contact Us': contactUsSchemas,
  'Data Pipeline': dataPipelineSchemas,
  'Security': securitySchemas,
};

/** Returns the schema for a given service+version, or the closest earlier version, or a minimal fallback. */
export function getSchema(serviceName: string, version: string): object {
  const schemas = SERVICE_SCHEMAS[serviceName];
  if (!schemas) {
    return {
      openapi: '3.0.0',
      info: { title: serviceName, version },
      paths: {},
    };
  }
  // Exact match first
  if (schemas[version]) return schemas[version];
  // Otherwise return the schema with the highest version number that is ≤ this version
  const keys = Object.keys(schemas).sort();
  let best = keys[0];
  for (const k of keys) {
    if (k <= version) best = k;
  }
  // Return the found schema but update the version number in info
  const found = schemas[best] as Record<string, unknown>;
  return {
    ...found,
    info: { ...(found.info as object), version },
  };
}
