export interface PageMeta {
  title: string
  parent?: {
    label: string
    to?: string
  }
}

export function getPageMeta(pathname: string): PageMeta {
  if (pathname === '/dashboard') return { title: 'Dashboard' }
  if (pathname === '/scans/new') {
    return { title: 'New scan', parent: { label: 'Scan history', to: '/scans' } }
  }
  if (pathname === '/scans') {
    return { title: 'Scan history', parent: { label: 'Workspace' } }
  }
  if (pathname.startsWith('/vulnerabilities/')) {
    return { title: 'Vulnerability details', parent: { label: 'Vulnerabilities', to: '/vulnerabilities' } }
  }
  if (pathname === '/vulnerabilities') {
    return { title: 'Vulnerabilities', parent: { label: 'Workspace' } }
  }
  if (pathname === '/reports') {
    return { title: 'Reports', parent: { label: 'Workspace' } }
  }
  if (pathname.startsWith('/reports/')) {
    return { title: 'Report preview', parent: { label: 'Reports', to: '/reports' } }
  }
  if (pathname === '/ai-analysis') {
    return { title: 'AI analysis', parent: { label: 'Workspace' } }
  }
  if (pathname === '/settings') {
    return { title: 'Settings', parent: { label: 'Workspace' } }
  }
  return { title: 'Page not found', parent: { label: 'Workspace' } }
}
