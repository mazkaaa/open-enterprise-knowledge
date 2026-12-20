import { Data, Effect } from 'effect'
import { Hono } from 'hono'
import { proxy } from 'hono/proxy'

type Bindings = { AI_SERVICE_URL?: string }

class InvalidUpstreamConfig extends Data.TaggedError('InvalidUpstreamConfig') {}
class UpstreamFailure extends Data.TaggedError('UpstreamFailure') {}

const app = new Hono<{ Bindings: Bindings }>()

app.get('/healthz', (c) => c.json({ status: 'ok' }))

app.post('/api/ai/invoke', (c) => {
  const request = c.req.raw

  const forward = Effect.gen(function* () {
    const target = yield* Effect.try({
      try: () => {
        const url = new URL(c.env?.AI_SERVICE_URL ?? '')
        if (!['http:', 'https:'].includes(url.protocol) || url.href !== `${url.origin}/`) {
          throw new Error('Expected an HTTP(S) origin')
        }
        return new URL('/invoke', url.origin)
      },
      catch: () => new InvalidUpstreamConfig(),
    })

    const headers = new Headers()
    for (const name of ['content-type', 'accept']) {
      const value = request.headers.get(name)
      if (value !== null) headers.set(name, value)
    }

    const upstream = yield* Effect.tryPromise({
      try: () => proxy(target, {
        raw: request,
        headers,
        redirect: 'manual',
        signal: request.signal,
      }),
      catch: () => new UpstreamFailure(),
    })

    if ([301, 302, 303, 307, 308].includes(upstream.status)) {
      void upstream.body?.cancel().catch(() => {})
      return yield* Effect.fail(new UpstreamFailure())
    }

    const contentType = upstream.headers.get('content-type')
    return new Response(upstream.body, {
      status: upstream.status,
      headers: contentType === null ? undefined : { 'content-type': contentType },
    })
  })

  return Effect.runPromise(forward.pipe(Effect.catchTags({
    InvalidUpstreamConfig: () => Effect.succeed(c.json({ error: 'AI service is not configured' }, 503)),
    UpstreamFailure: () => Effect.succeed(c.json({ error: 'AI service is unavailable' }, 502)),
  })))
})

export default app
