import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App.jsx'
vi.mock('../hooks.js', () => ({ useFetch: (path) => ({ status: 'ok', data: path === '/memory' ? { count: 0, total: 36 } : path === '/rooms' ? [{ id: 'energy', name: 'Énergie', exhibit_count: 1 }] : [{ id: 'solar-skin', name: 'Peau solaire', room: 'energy', year: 2031 }] }) }))
afterEach(() => { cleanup(); vi.unstubAllGlobals(); delete document.startViewTransition; window.location.hash = ''; localStorage.clear() })
it('keeps the newest route when native transition callbacks finish out of order', async () => {
  localStorage.setItem('vnstack.introSeen','1')
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
  const pending = []
  document.startViewTransition = vi.fn((callback) => {
    pending.push(callback)
    return { skipTransition: vi.fn(), ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() }
  })
  render(<App />)
  fireEvent.click(screen.getByRole('link',{name:'Le plan',exact:true}))
  fireEvent.click(screen.getByRole('link',{name:'Vue liste',exact:true}))
  expect(pending.length).toBe(2)
  await act(async () => { pending[1](); pending[0]() })
  expect(screen.getByRole('heading',{name:'Le musée, salle par salle'})).toBeTruthy()
  expect(screen.queryByRole('heading',{name:'Le plan du musée'})).toBeNull()
})

it('updates direct hash links even when the browser retains the same history key', async () => {
  vi.stubGlobal('scrollTo', vi.fn())
  const pending = []
  document.startViewTransition = vi.fn((callback) => {
    pending.push(callback)
    return { skipTransition: vi.fn(), ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() }
  })
  window.history.replaceState({key:'same-key'},'', '#/how-it-works')
  render(<App />)
  expect(screen.getByRole('heading',{name:'Comment ça marche ?'})).toBeTruthy()
  await act(async () => {
    window.history.replaceState({key:'same-key'},'', '#/plan')
    window.dispatchEvent(new PopStateEvent('popstate',{state:{key:'same-key'}}))
  })
  await waitFor(() => expect(pending.length).toBe(1))
  await act(async () => { pending[0]() })
  expect(screen.getByRole('heading',{name:'Six salles à explorer.'})).toBeTruthy()
})
