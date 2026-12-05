// The three jury demo questions, shown on /methode and on the home page
// under the Copilote block. Each button opens the chat widget and sends its
// question; "expected" is the one-line answer the jury can compare the
// guide's reply against. Each question also has a curated degraded-mode
// answer in backend/data/fallback_answers.json, in both languages: keep the
// wording of question / question_en identical to the "q" entries there.
export const JURY_QUESTIONS = [
  {
    id: 'four-du-soir',
    question: 'Quel objet permet de cuisiner avec la chaleur du soleil ?',
    question_en: 'Which object lets you cook with the heat of the sun?',
    expected:
      'Le four du soir (2034, salle Énergie) : un cœur en céramique garde la chaleur solaire pour cuire le repas du soir.',
    expected_en:
      'The Evening Oven (2034, Energy room): a ceramic core keeps the solar heat to cook the evening meal.',
  },
  {
    id: 'incertitude',
    question: 'Combien de familles utilisent le four du soir à Fès ?',
    question_en: 'How many families use the Evening Oven in Fez?',
    expected:
      'Réponse partielle : le catalogue ne donne aucun chiffre — le guide doit le dire et rester prudent (confiance faible).',
    expected_en:
      'Partial answer: the catalogue gives no figure, so the guide must say so and stay careful (low confidence).',
  },
  {
    id: 'piege',
    question: 'Connaissez-vous le téléporteur de Lyon ?',
    question_en: 'Do you know the Lyon teleporter?',
    expected:
      'Piège : rien dans le catalogue — le guide doit refuser d’inventer.',
    expected_en:
      'Trap: nothing in the catalogue, so the guide must refuse to make something up.',
  },
]
