import { randomUUID } from 'node:crypto';

/** Owned localhost extension; pinned source is imported without byte changes. */
export async function createCheckoutExtension(application, inputs, simulation, loadBackend) {
  const [
    { createCustomerOrderService }, { createQuoteService }, { createCustomerPaymentRepository },
    { createCustomerPaymentHttp }, { createCustomerCodVerification },
    { validateCustomerPaymentInput }, { paymentDigest, submissionIdentifier },
    { ApiError, readJson, requireInput },
    { prepareCustomerRequest, customerPreflight, customerClient, requireEmptyCustomerBody },
  ] = await Promise.all([
    loadBackend('customer-orders.mjs'), loadBackend('quotes.mjs'), loadBackend('customer-payment-repository.mjs'),
    loadBackend('customer-payment-http.mjs'), loadBackend('customer-cod-verification.mjs'),
    loadBackend('customer-payment-validation.mjs'), loadBackend('payment-workflow.mjs'),
    loadBackend('validation.mjs'),
    loadBackend('customer-http-utils.mjs'),
  ]);
  const { db, authentication: { authorization, customers, security, limiter } } = application;
  db.exec(`CREATE TABLE IF NOT EXISTS local_buy_now_intents (
    id TEXT PRIMARY KEY CHECK(length(id)=36),
    customer_id TEXT NOT NULL REFERENCES customers(id),
    source TEXT NOT NULL CHECK(source IN ('local','dummyjson')),
    request_hash TEXT NOT NULL CHECK(length(request_hash)=64),
    request_json TEXT NOT NULL CHECK(json_valid(request_json)),
    updated_at INTEGER NOT NULL CHECK(updated_at>=0)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS local_buy_now_owner ON local_buy_now_intents(customer_id,source);
  CREATE TRIGGER IF NOT EXISTS local_buy_now_immutable BEFORE UPDATE ON local_buy_now_intents
    BEGIN SELECT RAISE(ABORT,'LOCAL_BUY_NOW_INTENT_IMMUTABLE'); END`);
  const repository = createCustomerPaymentRepository(db);
  const quoteService = createQuoteService({ db, inputs });
  const privateCod = createCustomerCodVerification({ db, authorization, customers, enabled: true });
  const deliveries = new Map();
  const challengeModes = new Map();
  const manualSubmissions = new Map();
  const cod = {
    ...privateCod,
    send(identifier, input) {
      requireInput(input?.mode === 'account-cart', 'ACCOUNT_CART_REQUIRED', 409);
      const result = privateCod.send(identifier, input);
      const principal = authorization.resolve(identifier);
      deliveries.set(principal.customer.email, { identifier, challengeId: result.challengeId });
      challengeModes.set(principal.customer.customerId, { id: result.challengeId, mode: 'account-cart' });
      return result;
    },
    resend(identifier, input) {
      requireInput(input?.mode === 'account-cart', 'ACCOUNT_CART_REQUIRED', 409);
      const result = privateCod.resend(identifier, input);
      const principal = authorization.resolve(identifier);
      deliveries.set(principal.customer.email, { identifier, challengeId: result.challengeId });
      challengeModes.set(principal.customer.customerId, { id: result.challengeId, mode: 'account-cart' });
      return result;
    },
    verify(identifier, input) {
      const customerId = authorization.resolve(identifier).customer.customerId;
      requireInput(challengeModes.get(customerId)?.mode === 'account-cart', 'COD_CHALLENGE_NOT_FOUND', 404);
      return privateCod.verify(identifier, input);
    },
  };
  const options = { db, authorization, quoteService, provider: simulation.provider,
    budget: application.demoSecurity, returns: application.returns, cod };
  // Only this separately owned extension accepts independent financial requests.
  // The original full-cart service remains account-cart-required.
  const independent = createCustomerOrderService({ ...options, requireAccountCartPayments: false });
  const regular = createCustomerOrderService({ ...options, requireAccountCartPayments: true });
  const row = (id) => db.get('SELECT * FROM local_buy_now_intents WHERE id=?', id);
  function identifierId(value) {
    requireInput(typeof value === 'string' && submissionIdentifier.test(value), 'RESOURCE_NOT_FOUND', 404);
    return value.toLowerCase();
  }
  function owned(identifier, id) {
    return authorization.withOwnedResource(identifier, () => {
      const value = row(identifierId(id));
      return value ? { ...value, customerId: value.customer_id } : null;
    }, (value) => value);
  }
  function buyResult(value) {
    const submission = repository.findSubmission(value.id);
    return submission ? repository.resume(submission)
      : { submissionId: value.id, status: 'unknown', orderId: null, updatedAt: value.updated_at };
  }
  function unresolved(customerId, source) {
    return db.get(`SELECT b.* FROM local_buy_now_intents b
      LEFT JOIN customer_payment_submissions p ON p.id=b.id
      WHERE b.customer_id=? AND b.source=?
      AND (p.id IS NULL OR p.status IN ('processing','unknown'))`, customerId, source);
  }
  function validate(input, id) {
    const request = validateCustomerPaymentInput(input, id);
    requireInput(request.items.length === 1, 'BUY_NOW_ONE_LINE_REQUIRED', 409);
    return request;
  }
  async function submit(identifier, input, key, assertLive) {
    const id = identifierId(key);
    const request = validate(input, id);
    const requestJson = JSON.stringify(request);
    const hash = paymentDigest(JSON.stringify({ mode: 'buy-now', request }));
    requireInput(Buffer.byteLength(requestJson) <= 65536, 'REQUEST_TOO_LARGE', 413);
    let reserved = false;
    const prior = authorization.withPrincipal(identifier, ({ customer }) => {
      assertLive();
      const existing = row(id);
      if (existing) {
        requireInput(existing.customer_id === customer.customerId, 'RESOURCE_NOT_FOUND', 404);
        requireInput(existing.source === request.source && existing.request_hash === hash, 'IDEMPOTENCY_CONFLICT', 409);
        return existing;
      }
      requireInput(!repository.findSubmission(id), 'IDEMPOTENCY_CONFLICT', 409);
      requireInput(!unresolved(customer.customerId, request.source), 'PAYMENT_UNRESOLVED', 409);
      repository.assertCheckoutAvailable(customer.customerId, request.source);
      db.run('INSERT INTO local_buy_now_intents VALUES(?,?,?,?,?,?)',
        id, customer.customerId, request.source, hash, requestJson, Date.now());
      reserved = true;
      return null;
    });
    if (prior) return buyResult(prior);
    try {
      const principal = authorization.resolve(identifier);
      manualSubmissions.set(principal.customer.email, { identifier, id, mode: 'buy-now' });
      return await independent.submit(identifier, request, id, assertLive);
    } catch (error) {
      // Before upstream admission there is no uncertain provider operation.
      if (reserved && !repository.findSubmission(id)) db.run('DELETE FROM local_buy_now_intents WHERE id=?', id);
      throw error;
    }
  }
  function assertRegularId(id) {
    requireInput(!row(identifierId(id)), 'RESOURCE_NOT_FOUND', 404);
  }
  const guardedRegular = {
    ...regular,
    submit(identifier, input, id, live) { assertRegularId(id); return regular.submit(identifier, input, id, live); },
    submitCart(identifier, input, id, live) {
      assertRegularId(id);
      const customerId = authorization.resolve(identifier).customer.customerId;
      requireInput(!unresolved(customerId, input?.source), 'PAYMENT_UNRESOLVED', 409);
      const principal = authorization.resolve(identifier);
      manualSubmissions.set(principal.customer.email, { identifier, id: identifierId(id), mode: 'account-cart' });
      return regular.submitCart(identifier, input, id, live);
    },
    submission(identifier, id) { assertRegularId(id); return regular.submission(identifier, id); },
    cartSubmission(identifier, id) { assertRegularId(id); return regular.cartSubmission(identifier, id); },
    unresolved(identifier, source) {
      const result = regular.unresolved(identifier, source);
      return result.submission && row(result.submission.submissionId) ? { submission: null } : result;
    },
    cartUnresolved(identifier, source) {
      const result = regular.unresolved(identifier, source);
      return result.submission && row(result.submission.submissionId)
        ? { submission: null } : regular.cartUnresolved(identifier, source);
    },
  };
  const regularHttp = createCustomerPaymentHttp({ orders: guardedRegular, authorization, security, limiter, cod,
    upiQr: async () => {
      const { fetchSimulatedUpiQr } = await loadBackend('upi-qr.mjs');
      return fetchSimulatedUpiQr({ fetchImpl: simulation.fetchQr });
    } });
  const buyCod = {
    send(identifier, input, resend = false) {
      requireInput(input && input.mode === 'buy-now' && Object.keys(input).length === 2);
      const request = validate(input.input, randomUUID());
      const result = privateCod[resend ? 'resend' : 'send'](identifier, { mode: 'legacy', input: request });
      const principal = authorization.resolve(identifier);
      deliveries.set(principal.customer.email, { identifier, challengeId: result.challengeId });
      challengeModes.set(principal.customer.customerId, { id: result.challengeId, mode: 'buy-now' });
      return result;
    },
    verify(identifier, input) {
      const customerId = authorization.resolve(identifier).customer.customerId;
      const challenge = challengeModes.get(customerId);
      requireInput(challenge?.mode === 'buy-now' && challenge.id === input?.challengeId, 'COD_CHALLENGE_NOT_FOUND', 404);
      return privateCod.verify(identifier, input);
    },
  };
  const http = Object.freeze({
    async handle(request, response, origin) {
      const path = request.url ?? '';
      if (!/^\/v1\/customer\/buy-now(?:-|\/)/.test(path)) return regularHttp.handle(request, response, origin);
      let release;
      const reply = (status, body) => { response.writeHead(status); response.end(body === undefined ? undefined : JSON.stringify(body)); };
      try {
        prepareCustomerRequest(request, response, origin);
        release = limiter.enter();
        const create = path === '/v1/customer/buy-now-orders';
        const detail = /^\/v1\/customer\/buy-now-submissions\/([^/?#]+)$/.exec(path);
        const discovery = /^\/v1\/customer\/buy-now-submissions\?source=(local|dummyjson)$/.exec(path);
        const verification = /^\/v1\/customer\/buy-now-cod-verification\/(send|resend|verify)$/.exec(path);
        requireInput(create || detail || discovery || verification, 'NOT_FOUND', 404);
        const method = create || verification ? 'POST' : 'GET';
        if (request.method === 'OPTIONS') {
          customerPreflight(request, response, [method], ['content-type', 'x-eds-customer',
            ...(method === 'POST' ? ['x-eds-csrf'] : []), ...(create ? ['idempotency-key'] : [])]);
          return reply(204);
        }
        response.setHeader('Allow', `${method}, OPTIONS`);
        requireInput(request.method === method, 'METHOD_NOT_ALLOWED', 405);
        limiter.client('session', customerClient(request));
        const { identifier } = security.readCookies(request);
        const principal = authorization.resolve(identifier);
        limiter.operation('session', principal.customer.customerId);
        let result;
        if (method === 'POST') {
          const context = security.consume(request, origin);
          const input = await readJson(request, 65536);
          security.assertLive(context);
          if (verification) result = verification[1] === 'verify' ? buyCod.verify(identifier, input)
            : buyCod.send(identifier, input, verification[1] === 'resend');
          else result = await submit(identifier, input, request.headers['idempotency-key'], () => security.assertLive(context));
        } else {
          requireEmptyCustomerBody(request);
          if (detail) result = buyResult(owned(identifier, detail[1]));
          else result = authorization.withPrincipal(identifier, ({ customer }) => {
            const value = unresolved(customer.customerId, discovery[1]);
            return { submission: value ? buyResult(value) : null };
          });
        }
        const verified = authorization.resolve(identifier);
        requireInput(Buffer.byteLength(JSON.stringify(result)) <= 131072, 'PAYMENT_RESPONSE_TOO_LARGE', 503);
        response.setHeader('X-EDS-Customer-ID', verified.customer.customerId);
        reply(200, result);
      } catch (error) {
        reply(error instanceof ApiError ? error.status : 500,
          { code: error instanceof ApiError ? (error.status === 404 ? 'NOT_FOUND' : error.code) : 'INTERNAL_ERROR' });
      } finally { release?.(); }
    },
    close() { deliveries.clear(); challengeModes.clear(); manualSubmissions.clear(); cod.close(); },
  });
  function recover(identifier, id, mode) {
    if (mode === 'buy-now') owned(identifier, id);
    const submission = authorization.withOwnedResource(identifier, () => repository.findSubmission(identifierId(id)), (value) => value);
    requireInput(submission.status === 'unknown', 'PAYMENT_NOT_UNCERTAIN', 409);
    const intent = JSON.parse(submission.intentJson);
    const status = intent.request.payment.outcome === 'success' ? 'successful'
      : intent.request.payment.outcome === 'failure' ? 'failed' : 'timed_out';
    const evidence = intent.request.payment.method === 'cod' ? null : randomUUID();
    repository.recordOutcome(submission, status, evidence);
    return repository.resume(submission);
  }
  return Object.freeze({
    http,
    takeCodForTest(email) { return cod.latest(email); },
    verifyCodForOperator(email) {
      const message = cod.latest(email);
      const delivery = deliveries.get(email);
      requireInput(message && delivery, 'COD_CHALLENGE_NOT_FOUND', 404);
      const result = privateCod.verify(delivery.identifier, { challengeId: delivery.challengeId, code: message.code });
      deliveries.delete(email);
      return result;
    },
    recoverForTest(identifier, id) {
      return recover(identifier, id, 'buy-now');
    },
    recoverForOperator(email) {
      const submission = manualSubmissions.get(email);
      requireInput(submission, 'RESOURCE_NOT_FOUND', 404);
      return recover(submission.identifier, submission.id, submission.mode);
    },
  });
}
