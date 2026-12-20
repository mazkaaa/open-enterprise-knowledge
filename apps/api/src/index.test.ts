import assert from 'node:assert/strict'
import { test } from 'node:test'
import app from './index.ts'

const env = { AI_SERVICE_URL: 'http://127.0.0.1:8000' }
const invoke = '/api/ai/invoke'

test('reports API health without an upstream', async () => {
  const response = await app.request('/healthz')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('rejects missing or invalid upstream configuration before sending a request', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response())
  for (const AI_SERVICE_URL of [undefined, 'file:///tmp', 'https://example.test/private', 'https://user:pass@example.test']) {
    const response = await app.request(invoke, { method: 'POST' }, { AI_SERVICE_URL })
    assert.equal(response.status, 503)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('forwards only the intended request data and streams the response', { timeout: 5000 }, async (t) => {
  const encoder = new TextEncoder()
  const first = encoder.encode('data: first\n\n')
  const second = encoder.encode('data: second\n\n')
  let streamController!: ReadableStreamDefaultController<Uint8Array>
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      streamController = controller
      controller.enqueue(first)
    },
  })
  t.mock.method(globalThis, 'fetch', async (request: Request) => {
    assert.equal(request.url, `${env.AI_SERVICE_URL}/invoke`)
    assert.equal(request.method, 'POST')
    assert.equal(request.redirect, 'manual')
    assert.deepEqual([...request.headers], [
      ['accept', 'text/event-stream'],
      ['content-type', 'application/json'],
    ])
    assert.equal(await request.text(), '{"input":"hello"}')
    return new Response(stream, {
      status: 201,
      headers: { 'content-type': 'text/event-stream', 'set-cookie': 'upstream=private' },
    })
  })

  const response = await app.request(`${invoke}?destination=elsewhere`, {
    method: 'POST',
    body: '{"input":"hello"}',
    headers: {
      'content-type': 'application/json',
      accept: 'text/event-stream',
      authorization: 'Bearer private',
      cookie: 'session=private',
      'x-forwarded-host': 'elsewhere.test',
    },
  }, env)
  assert.equal(response.status, 201)
  assert.equal(response.headers.get('content-type'), 'text/event-stream')
  assert.equal(response.headers.get('set-cookie'), null)
  assert.ok(response.body)

  const reader = response.body.getReader()
  assert.deepEqual(await reader.read(), { value: first, done: false })
  streamController.enqueue(second)
  streamController.close()
  assert.deepEqual(await reader.read(), { value: second, done: false })
  assert.equal((await reader.read()).done, true)
})

test('preserves upstream HTTP error responses', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'invalid input' }, { status: 422 }))
  const response = await app.request(invoke, { method: 'POST' }, env)
  assert.equal(response.status, 422)
  assert.deepEqual(await response.json(), { error: 'invalid input' })
})

test('maps upstream network failures to a generic 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('upstream connection details') })
  const response = await app.request(invoke, { method: 'POST' }, env)
  assert.equal(response.status, 502)
  assert.deepEqual(await response.json(), { error: 'AI service is unavailable' })
})

test('rejects redirects without following them and discards the redirect body', async (t) => {
  let cancelled = false
  const body = new ReadableStream({ cancel: () => { cancelled = true } })
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(body, {
    status: 307,
    headers: { location: 'https://elsewhere.test' },
  }))

  const response = await app.request(invoke, { method: 'POST' }, env)
  assert.equal(response.status, 502)
  assert.equal(response.headers.get('location'), null)
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(cancelled, true)
})

test('keeps the upstream request connected to client cancellation after headers arrive', async (t) => {
  let upstreamSignal: AbortSignal | undefined
  t.mock.method(globalThis, 'fetch', async (request: Request) => {
    upstreamSignal = request.signal
    return new Response('started')
  })

  const client = new AbortController()
  const response = await app.request(invoke, { method: 'POST', signal: client.signal }, env)
  assert.equal(response.status, 200)
  assert.equal(upstreamSignal?.aborted, false)
  client.abort()
  assert.equal(upstreamSignal?.aborted, true)
})
