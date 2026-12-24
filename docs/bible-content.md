# Canon and licensed content

Status as of 2026-12-24 (V2.4.0, shipped 2026-12-23): the Bible dataset
below is unchanged — 71,238 rights-cleared verse records, Arabic Prayer
of Manasseh still unavailable pending rights clearance. The "20 December
2026 production content release" section is the historical record of that
import. Synaxarium/Katameros licensing is tracked separately in
docs/synaxarium-sources.md (121 commemorations on 114 of 365 days,
original summaries only), and licensed Arabic audio streaming still
awaits a Faith Comes By Hearing / Digital Bible Platform agreement.

The canon scope follows the Coptic Orthodox Diocese of the Southern United States [Q&A 999](https://qa.suscopts.org/index.php?catid=188&qid=999), corroborated by [Metropolitan Youssef's answer](https://spsa.church/questions/691/). The 76 entries include 66 familiar book identifiers, seven additional books, plus the Prayer of Manasseh and Esther/Daniel additions. Psalm 151 is part of Psalms. Ordering is an app convention, not an authoritative edition ordering. The six Esther addition reference slots and three Daniel addition reference slots are internal identifiers; do not treat them as printed chapter numbers. Chapter totals are common reference numbering; actual editions may differ.

No copyrighted or unverified verse text is included. Before importing a translation, obtain the publisher's permission or documented redistribution license, including offline caching. Record the publisher, license, license URL, source URL and verified/authorized status in bible_translations. Import verse rows with translation_id, chapter_id, verse_label, verse_order, body. Use bible_verse_mappings to link aligned records across translations; never infer alignment from matching numbers. Store edition-specific chapter/verse reference crosswalks for additions. A licensed edition may be partial; the UI must show absent text clearly.

## Import procedure
After a human verifies the license includes redistribution and local caching, prepare UTF-8 JSON with a translation object (id, name, language, publisher, license, license_url, license_status, source_url), a verses array of chapter_id, verse_label, verse_order, body, and optional mappings with source and target (translation_id, chapter_id, verse_label). Run `node scripts/import-bible.mjs authorized-edition.json > edition.sql`. Review the generated SQL and apply it as an administrator to the isolated development project; never upload text or credentials to GitHub unless permission permits it. The transaction fails atomically if references or uniqueness constraints fail. A matching verse number is not evidence of alignment. The script validates input shape, not rights; rights review is mandatory.

## 20 December 2026 production content release
St-Takla's [Bible reference](https://st-takla.org/Holy-Bible_.html) identifies the Arabic Van Dyck text and the historical 1877 Jesuit supplementary translation. Its [deuterocanonical collection](https://st-takla.org/pub_Deuterocanon/Deuterocanon-Apocrypha_El-Asfar_El-Kanoneya_El-Tanya__0-index_.html) is the source for the historical Arabic additions. The [Digital Bible Society record](https://arc.dbs.org/data/scripture/ARBRCV/) independently identifies the historical Jesuit translation as public domain. St-Takla also expressly allows copying parts of scripture, which supports the one-chapter Psalm 151 excerpt. No commentary, protected editorial content or modern Jesuit revision is imported.

| Edition ID | Rights/source | Verse rows | Reference slots |
|---|---|---:|---:|
| arb-vd | [Public domain, eBible](https://ebible.org/bible/details.php?id=arb-vd) | 31,104 | 1,189 |
| arb-jesuit-1877 | Historical public domain, St-Takla and Digital Bible Society | 4,655 | 146 |
| arb-sttakla-ps151 | St-Takla scripture copying permission (single chapter) | 8 | 1 |
| eng-webbe | [Public domain, eBible](https://www.ebible.org/details.php?id=eng-webbe) | 35,363 | 1,331 |
| eng-dra-esther | [Public domain, eBible](https://www.ebible.org/details.php?id=engDRA) | 108 | 6 |

Total 71,238 verse records, 1,336/1,337 Arabic reference slots, 1,337/1,337 English reference slots. A record can contain a grouped verse reference. Arabic Prayer of Manasseh remains unavailable because the separate source's redistribution rights have not been established. The English edition supplies it. Do not equate reference-slot coverage with an academic textual review. The reader explicitly shows the edition, uses source reference labels for additions, and keeps columns independent until real alignment mappings are populated.

### Reproducing the source imports
Use eBible's VPL downloads linked from the edition detail pages, and the historical scripture-only book pages linked by the St-Takla collection. The exact downloaded ZIP SHA-256 values were:
- arb-vd_vpl.zip: d9faefd0a1ff8373277ee1a03899c1f6bff0e0d01f6949840711d6501217aecf
- eng-webbe_vpl.zip: 8560cc46f5bf05105f623ddb82b7a31ad5d81e1a4ff67446a30f5e096c9ee5d5
- engDRA_vpl.zip: dea96a526c214dedaa1a7520bcfda5e5176be1e543c2dc7d8a5d40699e750bd0

Filter to existing canon identifiers; never invent missing text. English Psalm 151 is stored as PSA-151, Prayer of Manasseh as MAN-1. For Esther additions A–F, use Douay-Rheims 1899 and historical Jesuit: A=11:2–12:6, B=13:1–7, C=13:8–14:19, D=15, E=16, F=10:4–13 and 11:1; retain the original printed chapter:verse as labels. For Greek Daniel, reference sections represent the prayer/song from 3:24–90, Susanna (13), and Bel (14); shared Daniel chapters are not duplicated. Source grouping and duplicate visible labels are preserved with unambiguous records (e.g. Sirach 29, 32b). Do not merge translations or match verses based on equal verse numbers. The English WEBBE source is reproduced without rewriting the text. Keep translation metadata gated until imported rows and coverage are validated; use the existing import script for repeatable SQL generation. The dataset itself lives in Supabase, not in this Git repository.
