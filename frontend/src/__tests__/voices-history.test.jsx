import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { pageContract, setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/VoicesPage.jsx')
pageContract({ load, content: 'Je lis le carnet.', english: 'I read the notebook.' })
it('keeps the fiction banner above the list and marks every voice', async () => {
  const view = await showPage(load)
  await screen.findByText('Je lis le carnet.')
  expect(screen.getByText('Fiction')).toBeTruthy()
  const banner = screen.getByText(/Textes de fiction : aucune/), voice = screen.getByRole('heading', { name: 'Une réparatrice' })
  expect(Boolean(banner.compareDocumentPosition(voice) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  expect(view.container.querySelector('.history-voice blockquote').textContent).toBe('Je lis le carnet.')
})
it('keeps the fiction banner visible even if the collection cannot load', async () => {
  fetch.mockRejectedValue(Error('offline'))
  await showPage(load)
  await screen.findByRole('button', { name: 'Réessayer' })
  expect(screen.getByText(/Textes de fiction : aucune/)).toBeTruthy()
})
