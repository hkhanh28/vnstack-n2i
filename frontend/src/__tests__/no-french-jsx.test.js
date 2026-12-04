// Grep-style guard: no French UI copy may be hard-coded in pages/ or
// components/ JSX anymore — everything lives in i18n.js (the allow-list).
// Content (exhibits, rooms, milestones, quiz, glossary, voices) is served by
// the backend / static JSON and never belongs in component files, so only
// i18n.js is exempt. Comments are stripped before scanning; the check looks
// for (a) any accented French text and (b) a curated list of unaccented
// French chrome phrases (the "Mon carnet" case), restricted to visible copy:
// JSX text nodes and quoted UI attributes.
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Vitest runs with cwd = frontend/ (see vite.config test env).
const SRC = join(process.cwd(), 'src')
const TARGETS = ['pages', 'components'].flatMap((dir) =>
  readdirSync(join(SRC, dir))
    .filter((file) => file.endsWith('.jsx'))
    .map((file) => join(SRC, dir, file))
)
// Root-level chrome files with UI text live outside pages/ and components/.
TARGETS.push(join(SRC, 'ChatWidget.jsx'), join(SRC, 'ui.jsx'))

const ACCENTED = /[àâäéèêëîïôöùûüçœæÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]/

// Unaccented French chrome phrases that must never appear as literals in JSX.
const PHRASES = [
  'Mon carnet', 'Retour à', 'Accueil', 'Salles', 'La Roue', 'Frise',
  'Histoire', 'Envoyer', 'Suivant', 'Précédent', 'Réessayer', 'Chargement',
  'Commencer', 'Souvenirs', 'Mode enfant', 'Essayez', 'Jetons', 'Fermer',
  'Lecture', 'Vitesse', 'Notre méthode', 'Comment ça marche', 'Voir la fiche',
  'Voir :', 'Entrer dans le musée', 'Année', 'Carnet', 'Salle', 'Langue',
  'Entrée', 'Mémoire du musée', 'Roue',
]

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
}

// Keep only *visible* copy: JSX text nodes (>…<) and quoted UI attribute
// values (aria-label, alt, placeholder, title). Code identifiers such as
// CarnetPage or /carnet must never trip the guard.
function visibleCopy(source) {
  const runs = []
  const textRe = />([^<]*[A-Za-zÀ-ÿ][^<]*)</g
  let match
  while ((match = textRe.exec(source))) runs.push(match[1])
  const attrRe = /\b(?:aria-label|alt|placeholder|title|label)\s*=\s*"([^"]*)"/g
  while ((match = attrRe.exec(source))) runs.push(match[1])
  return runs.join('\n')
}

describe('French UI text in component JSX', () => {
  for (const file of TARGETS) {
    const visible = visibleCopy(stripComments(readFileSync(file, 'utf8')))
    const hits = PHRASES.filter((phrase) => visible.includes(phrase))
    if (ACCENTED.test(visible)) hits.push('accented French characters')
    it(`${file.replace(SRC + '/', '')} keeps French out of JSX literals`, () => {
      expect(hits).toEqual([])
    })
  }
})
