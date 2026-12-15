# Chapter 11 — Verification log

[← Chapter 10](10-sources.md) · [Index](README.md)

**Checked on 2026-12-15.** This framework was first written from memory. This log records what has since been checked against outside records, what that check found wrong, and what is still unverified.

**What "verified" means here, and what it doesn't.** A verified citation means the work exists, and its authors, year and journal match what the text says. **It does not mean the work's finding is true.** A real, correctly cited paper can still be wrong, small or unreplicated. That judgment is the evidence grade in [Chapter 10](10-sources.md), and it is mine.

---

## 11.1 Method

| What | How it was checked | Result |
|---|---|---|
| **Journal articles** (60 in the bibliography plus 15 cited only in the text) | Matched by title, authors and year in **Crossref** and **OpenAlex**. Where the first hit was a different work, it was re-searched by DOI or exact title. Abstracts were read through OpenAlex where a claim rested on a specific number | All found. Volume, issue and pages added to Chapter 10. Five entries corrected (11.3) |
| **Books** (99) | **Wikidata** and **OpenAlex** records first (72 matched automatically), then publisher pages, library catalogues and reviews by web search for the other 27 | All exist as cited. Two corrected and two dates qualified (11.3) |
| **Talks, essays and memos** (Hamming, Munger, Marks, Boyd, Graham, Kasparov, Rota, Dyson, Weinberg) | Publisher or archive pages and transcripts found by web search | All exist. Dates added. One Munger quote and two Hamming quotes corrected (11.3) |
| **People's dates** (241) | **Wikidata**, matched by exact Wikipedia article (231) or by label with manual checks (10). Disagreements were checked against Wikipedia and news reports | Two errors, one of them serious (11.2) |
| **Key numbers in the chapters** | The study's abstract or full text where reachable, otherwise two independent secondary sources | 11.4 lists what holds. 11.3 lists what didn't |

Tools that refused or rate-limited requests (Google Books, parts of Wikipedia, some university hosts) were routed around. Nothing below rests on a single blog post unless it says so.

---

## 11.2 The serious miss

**Warren Buffett died on 1 December 2026, aged 96.** Berkshire Hathaway announced it, and CNBC, NPR, CBS and Time reported it. The roster still had him as "b. 1930", several chapters described him in the present tense, and the 2026-12-13 self-review said no one in the roster had died in 2026. **That self-review statement was wrong:** I checked deaths from memory instead of against a source. Fixed throughout: his dates are now 1930–2026 and the text uses the past tense.

**Ilya Sutskever** was listed as "b. 1980s". He was born in 1986.

**Where Wikidata disagreed and I kept my value:**

| Person | Atlas | Wikidata | Why kept |
|---|---|---|---|
| Martin Seligman | b. 1942 | 1945 | Born 12 August 1942 per Wikipedia. The Wikidata value looks wrong |
| Michael Bowman (Phelps's coach) | b. 1965 | 1964 | A secondary source gives 6 April 1965. **Unresolved** |
| Yann LeCun | b. 1960 | did not match cleanly | Born 8 July 1960 per Wikipedia |
| Michael Mauboussin | b. 1964 | did not match cleanly | Born February 1964 per secondary sources |

All other 236 people matched on birth and death years.

---

## 11.3 Corrections forced by this check

| Where | Was | Now | Source of the correction |
|---|---|---|---|
| Ch. 1, Lotka (1926) | Graded A, "≈1/n²" | **A for the skew only.** The inverse-square exponent varies by field, and Coile (1977) found it fits Lotka's own data poorly | Coile, *JASIS* 28(6) |
| Ch. 1, Chase & Simon (1973) | Authors reversed; "~50,000 chunks" | "Perception in chess" is Chase & Simon (*Cognitive Psychology*); "Skill in chess" is Simon & Chase (*American Scientist*). The chunk count is an **estimate of 10,000–100,000** | Crossref; the papers' own wording |
| Ch. 1, Eisenstadt (1978) | 573 eminent people | **699**. 573 is the figure that circulates in popular accounts | OpenAlex abstract |
| Ch. 1, Ericsson et al. (1993) | "The best had ~10,000 hours… good ones ~7,800" | The best group **averaged** ~10,000 hours. Ericsson later noted half of them had fewer. The 7,800 figure was dropped as unconfirmed | Ericsson's later comments on the 10,000-hour rule |
| Ch. 1, marshmallow test | "Shrank by ~half and was mostly explained by family background" | The correlation was **half the original**, and controls for background, early ability and home environment **cut it by two-thirds** | Watts, Duncan & Quan (2018) abstract |
| Ch. 1, creativity and madness | "Weak for scientists" | Creative professions as a whole, **scientists included**, had more bipolar disorder but not more of the other disorders studied. Writers were the exception | Kyaga et al. (2013) abstract |
| Ch. 2, Munger "learning machine" | Wording and context approximate | Exact wording from the 2007 USC Law commencement address, including the line about Buffett | Transcript |
| Ch. 2, Hamming epigraph | Paraphrase presented as a quote | The exact question ("…why are you at Bell Labs working on it?"), dated 7 March 1986, with its context | Transcript of "You and Your Research" |
| Ch. 2, Hamming on important problems | Loose wording | "…are not important problems because we do not have an attack" | Same transcript |
| Ch. 2, Medallion fund | "~66% a year gross, 1988–2018" | ~66% before fees and ~39% after, but these are **simple averages of unaudited private-fund returns**. The compounded figures are lower, and how much lower is disputed (Cornell 2020; a 2024 working paper argues under 35% before fees) | Zuckerman (2019) as quoted by Cornell and others |
| Ch. 3, Munger "edge of competence" | Presented as a known quote | Marked as an **undated interview line, grade D**. I could not trace it to a primary source | — |
| Ch. 5 and Ch. 8, Buffett's ten-year bet | "≈7.1% vs ≈2.2% a year, 2008–2017" | Those were the figures **through 2016**. The final 2008–2017 score: index fund **+125.8% (≈8.5% a year)**. The five funds of funds compounded **≈0.3% to ≈6.5% a year, averaging about 3%** | Berkshire 2017 letter (Feb. 2018), as reported by several outlets |
| Ch. 6, "Darwin's precursor short workdays" | Garbled phrase | "Darwin's short working days (about four focused hours)" | Currey (2013) |
| Ch. 10, Marton (2006) | Subtitle "Nine Hungarians…" | **"Nine Jews Who Fled Hitler and Changed the World"** is the published subtitle. "Nine Hungarians" appears in some reviews and catalogues | Simon & Schuster; WorldCat |
| Ch. 10, Pencavel | "2014/2015" | 2015, *Economic Journal* 125(589) (online 2014) | Crossref |
| Ch. 10, Levitt | Year only | 2021, *Review of Economic Studies* 88(1). The NBER working paper is from 2016 | Crossref |
| Ch. 10, Pashler et al. | "et al." | Pashler, McDaniel, Rohrer & Bjork | Crossref |
| Ch. 10, Chambers & Dimson | Title missing its section label | "Retrospectives: …" | Crossref |
| Ch. 10, Inamori, Deming, Murakami | "various"; single dates | English editions 2009/2010 and 2012/2013. Deming's book was first issued in 1982 under another title. Murakami's Japanese original is 2007 | Catalogues |
| Ch. 10, missing works | 15 works cited in the text were absent from the bibliography | Added as section 10.7 | Crossref, OpenAlex |

**Fixed earlier, on 2026-12-14, after a "?" comment on the map:** Steven Weinberg was filed under Mind Sciences. He is a physicist. Four others were also misfiled: Medawar and Gould (now Life & Earth Sciences) and Rota and Hadamard (now Math & Computing). The group is now called "Mind & Social Sciences".

---

## 11.4 Key claims that held up

Each of these was checked against the study's abstract or full text, or failing that, two independent secondary sources.

| Claim | Status |
|---|---|
| Macnamara et al. (2014): practice explains 26% of variance in games, 21% in music, 18% in sports, 4% in education and under 1% in professions | Confirmed (abstract) |
| Credé et al. (2017): grit correlates ρ ≈ .84 with conscientiousness and ≈ .18 with performance | Confirmed (secondary sources agree) |
| Sisk et al. (2018): mindset interventions d ≈ 0.08 | Confirmed. The r ≈ .10 for mindset and achievement is from the paper body. The abstract says only "weak" |
| Hagger et al. (2016): ego depletion d ≈ 0.04 | Confirmed |
| Bol et al. (2018): near-threshold grant winners gained **more than twice** the later funding over 8 years | Confirmed (abstract) |
| Wuchty et al. (2007): 19.9M papers and 2.1M patents. Uzzi et al. (2013): 17.9M papers | Confirmed |
| Rohrer et al. (2015) n = 20,186. Damian & Roberts (2015) ~377,000 | Confirmed |
| Sinatra et al. (2016): the timing of a scientist's top paper is random within the career; Q factor | Confirmed |
| Liu et al. (2018, 2021): hot streaks; exploration then exploitation precedes them | Confirmed |
| Wang, Jones & Wang (2019): near-misses who stayed later outperformed near-winners | Confirmed |
| Azoulay et al. (2019): outsiders' work rises after a star's death | Confirmed |
| Choudhry et al. (2005): 52% of evaluations found performance decreasing with experience | Confirmed |
| Levitt (2021): coin-flip quitters were happier six months later | Confirmed |
| SMPY: more than 5,000 participants; ability differences within the top 1% predict outcomes | Confirmed |
| Gobet & Campitelli (2007): roughly an eightfold range in hours to master level | Confirmed |
| Zuckerman (1977): 48 of 92 US laureates had worked under laureates | Confirmed **only through secondary quotations**, not the book itself |
| Jones (2009, 2010): the age of great achievement rose ~6 years over the century | Confirmed |
| Tetlock (2005): 284 experts, 1984–2003 | Confirmed. **The forecast count varies by source** (27,500 / ~28,000 / 82,000), so the text now says "tens of thousands" |
| Barber & Odean (2000): the most active quintile earned 11.4% against the market's 17.9% (66,465 households, 1991–96) | Confirmed |
| Carlson et al. (2015): NFL bankruptcies keep accumulating for 12 years after retirement (~16%) | Confirmed |
| Tharp & Gallimore: Wooden, 2,326 coded acts, ~50% pure instruction, praise and scolding each under 7% | Confirmed |
| Munger's partnership: −31.9% (1973) and −31.5% (1974), ≈53% combined | Confirmed |
| Root-Bernstein et al. (2008): laureates ~22× more likely than other scientists to be amateur performers | Confirmed |
| Kyaga et al. (2013): writers ~50% more likely to die by suicide | Confirmed |
| Weinberg (2003): "go for the messes" | Confirmed (*Nature* 426) |
| Buffett: 90/10 index-and-bonds instruction for his wife's trust | Confirmed (2013 letter) |
| Buffett: "ovarian lottery" | Confirmed |
| Marks: "Dare to Be Great" memo, 7 September 2006 | Confirmed (Oaktree archive) |
| Boyd: "Destruction and Creation", 3 September 1976 | Confirmed (Air University edition) |

---

## 11.5 Still unverified or weak

Treat these as claims, not facts.

- **About 120 attributed quotes** in Chapters 2–4 and 7 were checked against my own knowledge only, apart from the Hamming and Munger lines above. Famous quotes are often misattributed, so before you repeat one, find it in a primary source.
- **Simonton's claim** that delinquents and depressed patients show similarly raised rates of parental loss is cited second-hand. I have not read the original studies.
- **Sisk's r ≈ .10** is from the paper body, not the abstract.
- **Barnsley et al. (1985)**, the original relative-age paper, is known only from later citations. The 1988 follow-up is confirmed.
- **Michael Bowman's birth year** (1964 or 1965) is unresolved.
- **The Medallion fund's true compounded return** is not public. Every figure for it is a reconstruction.
- **The network itself** is not a source. Every documented link is my reading of a biography, not a record I checked one by one.

**What would change my mind about the whole framework:** see the falsifiable predictions in [Chapter 6](06-counterexamples-and-shadows.md). Checking the sources made the citations accurate. It did nothing about survivorship bias, which remains the framework's deepest problem.

[← Chapter 10](10-sources.md) · [Index](README.md)
