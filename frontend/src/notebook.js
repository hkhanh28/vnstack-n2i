export function sharedIds(value) {
  return [...new Set((value || '').split(',').filter((id) => /^[a-z0-9-]{1,80}$/.test(id)))].slice(0, 36)
}
export function notebookUrl(ids) {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = `/carnet?ids=${sharedIds(ids.join(',')).join(',')}`
  return url.href
}
