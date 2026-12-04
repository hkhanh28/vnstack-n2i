import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { term } from './history-fixtures.js'
import { pageContract, setupHistoryTests, showPage } from './history-test-support.jsx'

setupHistoryTests()
const load = () => import('../pages/GlossaryPage.jsx')
pageContract({ load, content: 'Le matériel génétique.', english: 'Genetic material.' })
it('searches accent-insensitively and uses alphabet anchors without leaving the page or clearing search', async () => {
  await showPage(load, '/glossaire')
  await screen.findByText('Le matériel génétique.')
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'genetique' } })
  expect(screen.getByText('1 termes')).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'G', exact: true }))
  expect(document.activeElement.id).toBe('history-letter-G')
  expect(screen.getByRole('searchbox').value).toBe('genetique')
  expect(screen.getByRole('link', { name: /Consulter la source/ }).rel).toBe('noopener noreferrer')
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'inexistant' } })
  expect(screen.getByText('Aucun document à afficher.')).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'G', exact: true })).toBeNull()
})
it('supports a direct alphabet hash and translated alphabetical ordering', async () => {
  fetch.mockResolvedValue({ ok: true, json: async () => [term, { ...term, id: 'alpha', term: 'Arbre', term_en: 'Tree' }] })
  await showPage(load, '/glossaire', '/glossaire#history-letter-G')
  await screen.findAllByText('Le matériel génétique.')
  expect(document.activeElement.id).toBe('history-letter-G')
  expect(screen.getAllByRole('term').map((item) => item.textContent)).toEqual(['Arbre', 'Génome'])
})
