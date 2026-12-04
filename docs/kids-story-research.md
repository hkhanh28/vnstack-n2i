# Kids story research — Eddie et la Mémoire perdue

Reviewed on 4 December 2026. Short review of five services' public pages and official help, within the ten-minute research budget. No account-only app behavior was tested. These are interaction patterns, not permission to reuse any story, illustration, recording, character or interface artwork.

## 1. Storyline Online

- **Layout and vocabulary:** a searchable illustrated book catalogue leads to a video and educator activities; recommended grades help adults choose suitable language. [Catalogue](https://storylineonline.net/), [programme](https://storylineonline.net/about-us/).
- **Read aloud:** narrated illustrations with optional English/Spanish captions; the FAQ documents captions, not synchronized highlighting inside a separate story text. [FAQ](https://storylineonline.net/comments-and-questions/).
- **Rewards and our choice:** no personal sticker system was established by these pages. Keep the pleasure of choosing and discussing a story; add our own permanent souvenirs without view counts, rankings or required viewing.

## 2. Epic

- **Layout and vocabulary:** browse book covers by topic, age and format; educators can filter by reading level. Keep a small, readable chapter catalogue and common words. [Read-to-me catalogue](https://www.getepic.com/explore/read-to-me), [educator features](https://www.getepic.com/educators/).
- **Read aloud:** Read-to-Me follows illustrated pages with narration, automatic page turns and adjustable speed. The reviewed help does not establish sentence highlighting; implement that ourselves with manual start and readable text. [Audio help](https://support.getepic.com/hc/en-us/articles/204962039-Does-Epic-have-Audiobooks-and-Read-to-Me-books).
- **Rewards and our choice:** badges celebrate reading milestones; the wider system also includes daily goals and streaks. Keep a deterministic souvenir for each finished chapter, with no streaks or targets. [Badge examples](https://www.getepic.com/in/readerpillar), [goals explained](https://support.getepic.com/hc/en-us/articles/45797785703565-How-do-Audiobooks-and-Read-to-Me-Books-count-toward-reading-goals-on-Epic).

## 3. Khan Academy Kids

- **Layout and vocabulary:** a Books/Reading library offers independent reading or listening, with fiction, nonfiction and beginning-reader material. Choose one short passage per chapter and a concrete closing question. [Books guide](https://khankids.zendesk.com/hc/en-us/articles/4409036780955-Learn-more-about-the-books-in-the-Khan-Academy-Kids-app).
- **Read aloud:** Read to Me highlights text during narration; the literacy page explicitly describes word highlighting. Our simpler unit will be the sentence, with optional narration and manual page control. [Literacy features](https://www.khanacademy.org/kids/ela).
- **Rewards and our choice:** completion checkmarks and character-room collections make progress visible. Use a permanent album and a freely chosen reading order, with no collection loss. [Official home guide](https://khankids.zendesk.com/hc/en-us/articles/360006764812-Parent-and-Home-Account-Users-Getting-Started-and-creating-an-account-with-Khan-Academy-Kids).

## 4. Lingokids

- **Layout and vocabulary:** activities grouped by subject use large buttons, symbols and voice guidance for young learners; language adapts to their level. Keep visible icons alongside short labels. [Kids area](https://help.lingokids.com/hc/en-us/articles/115004901125-What-is-the-kids-area), [interaction approach](https://lingokids.com/why-lingokids/interactive-not-passive).
- **Read aloud:** voice-over supports navigation; synchronized story-sentence highlighting is not confirmed by these sources. Keep narration controls beside the full, continuously readable passage.
- **Rewards and our choice:** five activity stars unlock stickers for an album/scene book; claiming has no time limit, but the star counter resets daily. Keep the album idea with one fixed souvenir per chapter, no reset, random packs or daily requirement. [Reward rules](https://help.lingokids.com/hc/en-us/articles/18393545177874-How-does-the-reward-system-work).

## 5. Lalilo

- **Layout and vocabulary:** a world map accompanies foundational reading activities; library tabs collect treasures, badges and stories. Primarily K–2 material supports short sentences and concrete nature vocabulary. [Implementation guide, pages 3 and 6](https://resources.lalilo.com/Implementation_Guide_Lalilo.pdf#page=3).
- **Read aloud:** reward stories can be listened to again from the library; the reviewed guide does not establish sentence highlighting. Make every Eddie chapter available immediately, with optional read aloud and unlimited revisits. [Student experience, page 6](https://resources.lalilo.com/Implementation_Guide_Lalilo.pdf#page=6).
- **Rewards and our choice:** lesson badges and world treasures record effort; three badges unlock a story. Keep encouragement and a visible album, while leaving all reading unlocked and avoiding automatic narration. [Reward explanation](https://blog.lalilo.com/comment-maintenir-la-motivation-des-eleves/).

## Decisions for our original story

- Twelve chapters, all open: one illustration, one 60–90-word passage and one question each. Short sentences, familiar words, at least 20px text, generous spacing and a larger-text option.
- A suggested chapter is an invitation, never a deadline. Store local progress defensively. Souvenirs never expire; no points, streaks, locks, advertisements or external links in the child-facing experience.
- Sentence highlighting must accompany explicit play/pause/stop, follow the selected language and preserve readable text without audio. Sound effects start muted; animation respects reduced motion.
- All text is newly written; future SVG scenes and souvenirs will be original. No source media was copied or downloaded.

## Content schema and factual checks

`backend/data/story.json` contains two locale objects, `fr` and `en`. Each has `title`, `intro`, and `chapters`. Chapter fields are `id`, `year`, `title`, `text`, `room_id`, `question`, `kind`, and `source_id`. Stable IDs, years, rooms, kinds and source IDs match across locales; prose is independently phrased. `text` alone is the 60–90-word passage; the closing question is separate. `kind` distinguishes `history` from `projection`; Eddie and Lumie are fictional throughout.

The requested `backend/data/history.json` does **not** exist in the inspected `origin/main` snapshot, `5394ce1`. Existing history lives in `frontend/public/data/milestones.json`; actual room IDs and the imagined exhibits live in `backend/data/exhibits.json`. Those files are the checks for this milestone. Historical scenes preserve their limits; future scenes explicitly say they are invented. The reader visits representations in a museum, rather than altering the documented events.

| Chapter ID | Year | Room ID | Source ID | Check preserved in the story |
| --- | --- | --- | --- | --- |
| eddie-2006 | 2006 | health | reprogramming-2006 | Laboratory work used mouse cells; no claim of a treatment. |
| eddie-2009 | 2009 | space | kepler-2009 | A launched telescope measures recurring dips in starlight; a dip is not proof by itself. |
| eddie-2012 | 2012 | space | curiosity-2012 | A rover reaches Mars and studies rocks; no claim of discovered life. |
| eddie-2015 | 2015 | nature | paris-agreement-2015 | Countries adopt an agreement; promises still need action. |
| eddie-2019 | 2019 | energy | solar-cost-2019 | Average electricity costs at large solar installations fell since 2010; no claim about every household bill. |
| eddie-2022 | 2022 | space | webb-images-2022 | First scientific images appear in July; colors represent processed measurements. |
| eddie-2028 | 2028 | nature | pave-eponge | Invented porous paving directs some rain towards a school garden. |
| eddie-2031 | 2031 | energy | solar-skin | Invented curtain converts part of the daylight into electricity. |
| eddie-2033 | 2033 | society | maglev-loop | Invented train handle is lowered after children cannot reach it. |
| eddie-2038 | 2038 | culture | table-vibrante | Invented table separates musical vibrations felt through its surface. |
| eddie-2042 | 2042 | energy | batterie-du-quartier | Invented reused batteries serve shared equipment, with priorities chosen together. |
| eddie-2046 | 2046 | culture | nappe-des-recettes | Invented embroidered cloth shares a family recipe recording with permission and subtitles. |

Historical source IDs refer to `milestones.json`; projection source IDs refer to `exhibits.json`. The supporting institutional links are already attached to the corresponding history records. The future exhibits are inspiration for fiction, not verified predictions. After the owner confirmed the i18n merge, the branch was rebased onto `99de00e`; the reading page, storyteller mode and automated content and interaction tests implement these choices. See `docs/KIDS-STORY.md` for the verification guide.
