// The three jury demo questions, shown on /methode and on the home page
// under the Copilote block. Each button opens the chat widget and sends its
// question; "expected" is the one-line answer the jury can compare the
// guide's reply against. Each question also has a curated degraded-mode
// answer in backend/data/fallback_answers.json (same wording).
export const JURY_QUESTIONS = [
  {
    id: 'four-du-soir',
    question: 'Quel objet permet de cuisiner avec la chaleur du soleil ?',
    expected:
      'Le four du soir (2034, salle Énergie) : un cœur en céramique garde la chaleur solaire pour cuire le repas du soir.',
  },
  {
    id: 'incertitude',
    question: 'Combien de familles utilisent le four du soir à Fès ?',
    expected:
      'Réponse partielle : le catalogue ne donne aucun chiffre — le guide doit le dire et rester prudent (confiance faible).',
  },
  {
    id: 'piege',
    question: 'Connaissez-vous le téléporteur de Lyon ?',
    expected:
      'Piège : rien dans le catalogue — le guide doit refuser d’inventer.',
  },
]
