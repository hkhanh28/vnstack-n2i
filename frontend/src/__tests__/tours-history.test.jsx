import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { pageContract, setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/ToursPage.jsx')
pageContract({ load, content: 'Huit arrêts', english: 'Eight stops' })
it('lists stop reasons and walks one stop at a time with announced count and restored focus', async () => {
  await showPage(load)
  const start = await screen.findByRole('button', { name: /Commencer/ })
  expect(screen.getAllByRole('listitem').length).toBe(2)
  expect(screen.getByText('Observer puis vérifier')).toBeTruthy()
  fireEvent.click(start)
  expect(screen.queryByText('Imaginer ensuite')).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('Arrêt 1 sur 2')
  expect(screen.getByRole('button', { name: 'Précédent' }).disabled).toBe(true)
  expect(screen.getByRole('status').getAttribute('aria-live')).toBe('polite')
  fireEvent.click(screen.getByRole('button', { name: 'Suivant' }))
  expect(screen.getByRole('status').textContent).toBe('Arrêt 2 sur 2')
  expect(screen.getByText('Projection — ce musée imagine')).toBeTruthy()
  expect(screen.queryByText('Commencer ici')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Précédent' }))
  expect(screen.getByRole('status').textContent).toBe('Arrêt 1 sur 2')
  fireEvent.click(screen.getByRole('button', { name: 'Suivant' }))
  fireEvent.click(screen.getByRole('button', { name: 'Terminer le parcours' }))
  expect(screen.getByRole('status').textContent).toContain('Parcours terminé')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /Commencer/ }))
})
