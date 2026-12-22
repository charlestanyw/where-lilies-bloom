import { createHash } from 'node:crypto'
import { get, put, BlobPreconditionFailedError } from '@vercel/blob'

// Compressed reads can carry a weak HTTP tag. Blob conditional writes
// expect the original quoted storage ETag returned by put.
const storageTag = tag => tag.replace(/^W\//, '')
const site = 'https://whereliliesbloom.vercel.app'
export default async function world(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.headers.origin !== site) return res.status(403).end()
  res.setHeader('Access-Control-Allow-Origin', site)
  res.setHeader('Access-Control-Allow-Methods', 'POST')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
    return res.status(400).end()

  const { token, action, payload, version } = req.body || {}
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
    return res.status(400).end()
  // A storage listing must not reveal the bearer credentials.
  const path = 'worlds/' + createHash('sha256').update(token).digest('hex')
  try {
    if (action === 'read') {
      const file = await get(path, { access: 'private', useCache: false })
      if (!file) return res.status(404).end()
      return res.json({ version: storageTag(file.blob.etag), payload: await new Response(file.stream).text() })
    }
    if (typeof payload !== 'string' || !/^[A-Za-z0-9+/]{60,100000}={0,2}$/.test(payload))
      return res.status(400).end()
    const options = { access: 'private', addRandomSuffix: false, contentType: 'application/octet-stream' }
    if (action === 'update' && typeof version === 'string' && /^"?[a-fA-F0-9-]{16,128}"?$/.test(version))
      options.ifMatch = version
    else if (action !== 'create') return res.status(400).end()
    const file = await put(path, payload, options)
    return res.json({ version: storageTag(file.etag) })
  } catch (err) {
    if (err instanceof BlobPreconditionFailedError) return res.status(409).end()
    console.error('World operation failed', err.name)
    return res.status(503).end()
  }
}
