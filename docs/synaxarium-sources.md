# Synaxarium sources and licensing

Checked 2026-12-23. Conclusion: **no openly-licensed full Synaxarium dataset
(English or Arabic) was found that this app can safely bundle.** The app
therefore ships a curated selection of major commemorations with short
original summaries (`src/lib/synaxarium.ts`, 121 entries across 114 of 365
days) and links out to St-Takla for the full daily text. The calendar page
states this coverage honestly in English and Arabic.

Verification note, 2026-12-24: the older V2.3.0-era note that St Mary of
Egypt sits on 3 Baramouda (= 11 April), with 11 April never verified, is
closed. The correction recorded below stands: she is on **6 Baramouda**
(= 14 April; 11 April 2026 resolves to 3 Baramouda 1742 AM and has no
curated entry). The Coptic date is authoritative; across the leap cycle
the Coptic and Gregorian leap days cancel before April, so 6 Baramouda
stays on 14 April. This conversion and entry lookup are pinned by unit
tests in `tests/synaxarium.test.ts`. No entry text was changed.

## What was checked

| Source | What it offers | Licence status found | Used here? |
| --- | --- | --- | --- |
| coptic.io / `abanobmikaeel/coptic.io` (https://github.com/abanobmikaeel/coptic.io, docs https://coptic.io/docs) | API + offline data bundle with daily Synaxarium (EN/AR), calendar, Katameros readings | Repository is MIT, **but** its Synaxarium entries cite CopticChurch.net as their origin, and whether the MIT licence covers redistributing the full Arabic Synaxarium offline is an open, unanswered question in the repo: https://github.com/abanobmikaeel/coptic.io/issues/141 (opened 2026-12-18). A repo licence cannot grant rights in a third party's text. | No text imported. Revisit if issue #141 is answered with documented permission. |
| `randogoth/coptic-synaxarium` (https://github.com/randogoth/coptic-synaxarium, moved to https://code.randogoth.com/randogoth/coptic-synaxarium) | Complete Synaxarium JSON in English | README says "Free to use!" and credits the English translation of St. George Coptic Orthodox Church, Chicago. That informal note is not a licence from the church; another project tracking the same question marks its entries `draft` pending written permission: https://github.com/cguirgu/pharos/issues/18 | No text imported. |
| St-Takla.org Synaxarium (https://st-takla.org/Full-Free-Coptic-Books/Coptic-Synaxarium-or-Synaxarion_English/Eng-Synexarium-or-Synexarion-index.html) | Full daily Synaxarium in English and Arabic | No licence or reuse terms shown on the Synaxarium pages (independently noted at https://orthodoxia-study.vercel.app/en/sources/). | Linked out only (Katameros/Synaxarium), no text copied. |
| CopticChurch.net Synaxarium | Full daily Synaxarium (EN/AR); upstream source cited by coptic.io and tasbeha.org | No licence/terms found. | No. |
| Tasbeha.org | Hymns library; saint pages sourced from copticchurch.net | No licence for Synaxarium text found. | No. |
| Printed/Archive.org editions, e.g. "Coptic Synaxarium: Lives of Saints" (https://archive.org/stream/copticsynaxarium0000anon/copticsynaxarium0000anon_djvu.txt) | Scanned book | © 2006 Oxford Publishing House, "All Rights Reserved" on the title page. | No. |
| *Synaxarium Alexandrinum* (Forget, 1905; https://onlinebooks.library.upenn.edu/webbin/book/lookupid?key=ha100227085) | Scholarly edition of the medieval Arabic Synaxarium (Arabic text with Latin apparatus) | Old enough to be public domain in many jurisdictions, but it is a scholarly Arabic/Latin edition, not a usable EN/AR daily text for the app, and digitisation rights/quality were not verified. | Not used; noted as a possible future route with specialist help. |

## What the current entries are based on

- **Dates and titles** of the commemorations added in the 2026-12-23 expansion
  were checked against the published day-index of the Chicago Synaxarium
  edition (titles only — facts, not text): https://www.bombaxo.com/coptic-synaxarium/
  Entries carry `source: 'synaxarium-index'` in `src/lib/synaxarium.ts`.
- Spot corrections to pre-existing entries were cross-checked against
  independent references, e.g. St Abanoub on 24 Abib
  (https://saintsencyclopedia.com/saints/st-abanoub/,
  https://st-takla.org/Full-Free-Coptic-Books/Coptic-Synaxarium-or-Synaxarion_English/11-Abeeb/Coptic-Calendar_24-Epep.html)
  and St Moses the Black on 24 Paona (https://popeshenouda.org.eg/en/anba-moses-the-black/).
  Also corrected: St John the Evangelist 8 Bashans → 4 Toba, St Mary of Egypt
  3 Baramouda → 6 Baramouda, Annunciation to Zacharias 22 Koiak → 26 Tout
  (22 Koiak is the Archangel Gabriel commemoration).
- **Summaries** (EN and AR) are short and written originally for this app; no
  Synaxarium translation text is reproduced.
- Feast/fast dates were audited against published Coptic calendars, e.g.
  https://saintokeen.com/coptic-calendar/ (including the rule that when
  29 Koiak falls on 8 January the Nativity is kept on 7 January),
  https://orthodoxbiblestudy.com/series/intro-to-the-coptic-church/coptic-calendar-months
  and https://orthodoxbiblestudy.com/series/fasts/coptic-orthodox-fasting-calendar
  (2027: Jonah fast 22–24 Feb, Great Lent 8 Mar–1 May, Pascha 2 May,
  Pentecost 20 Jun, Apostles' fast 21 Jun–11 Jul, Virgin's fast 7–21 Aug).

## Exact remaining gap for the full Synaxarium

1. A rights holder's written permission or a clearly licensed dataset for the
   full daily text — most promising: (a) the answer to coptic.io issue #141
   above, (b) written permission from St. George Coptic Orthodox Church,
   Chicago for its English translation (the randogoth/pharos route), or
   (c) permission from St-Takla.org / CopticChurch.net for their EN/AR texts.
2. Until then, ~251 of 365 days have no curated entry, and days that do have
   one show only the major commemoration(s), not every saint of the day.
3. The official Katameros readings have the same licensing shape; the app
   keeps its devotional cycle and links to St-Takla (see `src/lib/readings.ts`).
