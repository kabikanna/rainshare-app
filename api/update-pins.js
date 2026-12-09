export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { id, lat, lng } = req.body || {}
  if (!id || lat == null || lng == null) {
    return res.status(400).json({ error: 'Missing id, lat, or lng' })
  }

  const token = process.env.GITHUB_TOKEN
  if (!token) return res.status(500).json({ error: 'GITHUB_TOKEN not configured' })

  const repo = 'kabikanna/rainshare-app'
  const path = 'public/pin-overrides.json'
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  }

  // Fetch current file + SHA
  const getRes = await fetch(apiUrl, { headers })
  if (!getRes.ok) {
    return res.status(502).json({ error: 'Failed to read pin-overrides.json from GitHub' })
  }
  const fileData = await getRes.json()
  const current = JSON.parse(Buffer.from(fileData.content, 'base64').toString('utf8'))

  // Apply update
  current[id] = { lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) }
  const updated = JSON.stringify(current, null, 2)

  // Commit back
  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `fix(pins): move ${id} to ${lat.toFixed(5)},${lng.toFixed(5)}`,
      content: Buffer.from(updated).toString('base64'),
      sha: fileData.sha,
    }),
  })

  if (!putRes.ok) {
    const err = await putRes.text()
    return res.status(502).json({ error: 'GitHub commit failed', detail: err })
  }

  res.json({ ok: true, id, lat, lng })
}
