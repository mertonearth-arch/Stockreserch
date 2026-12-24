# Chapter 11 — Verification log

[← Chapter 10](10-sources.md) · [Index](README.md)

**Sources and people checked on 2026-12-15. Quotations checked on 2026-12-24.** This framework was first written from memory. This log records what has since been checked against outside records, what that check found wrong, and what is still unverified.

**What "verified" means here, and what it doesn't.** A verified citation means the work exists, and its authors, year and journal match what the text says. **It does not mean the work's finding is true.** A real, correctly cited paper can still be wrong, small or unreplicated. That judgment is the evidence grade in [Chapter 10](10-sources.md), and it is mine.

---

## 11.1 Method

| What | How it was checked | Result |
|---|---|---|
| **Journal articles** (60 in the bibliography plus 9 entries in section 10.7) | Matched by title, authors and year in **Crossref** and **OpenAlex**. Where the first hit was a different work, it was re-searched by DOI or exact title. Abstracts were read through OpenAlex where a claim rested on a specific number | All found except one (Barnsley et al., 1985). Volume, issue and pages added to Chapter 10. Five entries corrected (11.3) |
| **Books** (99) | **Wikidata** and **OpenAlex** records first (72 matched automatically), then publisher pages, library catalogues and reviews by web search for the other 27 | All exist as cited. Two corrected and two dates qualified (11.3) |
| **Talks, essays and memos** (Hamming, Munger, Marks, Boyd, Graham, Kasparov, Rota, Dyson, Weinberg) | Publisher or archive pages and transcripts found by web search | All exist. Dates added. One Munger quote and two Hamming quotes corrected (11.3) |
| **People's dates** (241) | **Wikidata**, matched by exact Wikipedia article (231) or by label with manual checks (10). Disagreements were checked against Wikipedia and news reports | Two errors, one of them serious (11.2) |
| **Key numbers in the chapters** | The study's abstract or full text where reachable, otherwise two independent secondary sources | 11.4 lists what holds. 11.3 lists what didn't |
| **Quotations** (about 90 distinct, on 2026-12-24) | Primary documents where reachable, then Wikiquote and Quote Investigator, then search excerpts | About half needed a change or a warning (11.5) |

Where a site was unreachable or rate-limited (Google Books, parts of Wikipedia, some university hosts), another source was used. Nothing below rests on a single blog post unless it says so.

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

All other 235 people matched on birth and death years.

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
| Ch. 5 and Ch. 8, Buffett's ten-year bet | "≈7.1% vs ≈2.2% a year, 2008–2017" | Those were the figures **through 2016**. The final 2008–2017 score: index fund **+125.8% (≈8.5% a year)**. The five funds of funds compounded **≈0.3% to ≈6.5% a year, averaging about 3%** | Berkshire 2017 letter (Feb. 2018), read directly on 2026-12-24 |
| Ch. 6, "Darwin's precursor short workdays" | Unclear phrase | "Darwin's short working days (about four focused hours)" | Secondary accounts of his routine |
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

Each of these was checked against the study's abstract or full text, or failing that, two independent secondary sources. Two rows were first marked from memory and were re-checked on 2026-12-24 (see the end of 11.5).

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
| Root-Bernstein et al. (2008): laureates ~22× more likely than other scientists to be amateur performers | **Not confirmed.** Press reports support roughly 3× for artistic hobbies overall. ~22× appears only in the author's slide deck |
| Kyaga et al. (2013): writers ~50% more likely to die by suicide | Confirmed ("almost 50 per cent", Karolinska press release; some news reports say twice) |
| Weinberg (2003): "go for the messes" | Confirmed (*Nature* 426) |
| Buffett: 90/10 index-and-bonds instruction for his wife's trust | Confirmed (2013 letter, read directly) |
| Buffett: "ovarian lottery" | Confirmed (Giving Pledge text) |
| Marks: "Dare to Be Great" memo, 7 September 2006 | Confirmed (Oaktree archive) |
| Boyd: "Destruction and Creation", 3 September 1976 | Confirmed (Air University edition) |

---

## 11.5 Quote check, 2026-12-24

**Result: about 90 distinct quotations checked.** 41 were corrected (31 for wording, 10 for attribution or context). 7 are real or plausible but can't be pinned down, and carry a flag or a note here. 40 held up. 4 were already presented as misquotations, and that held up too.

**How strong each check is:**

- **[P] Primary document read:** Berkshire letters, the Hamming transcript, and presidential speeches at the American Presidency Project. Only eight quotations reached this level.
- **[W] Reference page read:** Wikiquote or Quote Investigator, usually with a book, page or date.
- **[S] Search excerpt only:** a search engine quoted the page or book, and I did not open the page itself. This is the weakest level. The wording is probably right, but it could still be off by a word.

### Wording that was wrong

| Where | Was | Now | Basis |
|---|---|---|---|
| Ch. 8 epigraph, Buffett | "Most institutional and individual investors will find the best way…" | "Most investors, both institutional and individual, will find that the best way…" | [P] [1996 letter](https://www.berkshirehathaway.com/letters/1996.html) |
| Ch. 8 epigraph, Marks | "You can't do the same things others do…" (2011 book) | Not confirmed in the book. Replaced by "You can't take the same actions as everyone else and expect to outperform" | [S] "I Beg to Differ" memo, 2022 |
| Ch. 7 epigraph, Bezos | "Good intentions never work, you need good mechanisms…" | "Good intentions don't work. Mechanisms do." An Amazon saying | [S] *Working Backwards* |
| Ch. 3, Jobs | "Do what you love" | "The only way to do great work is to love what you do" | [W] Stanford 2005 |
| Ch. 2, Jobs | "Focus is about saying no", tied to the product cut | "focusing is about saying no", said in May 1997, before the cut | [S] WWDC 1997 |
| Ch. 3, Bezos | "Day 2 is death" | "Day 2 is stasis," ending in "death" | [S] 2016 letter |
| Ch. 3 and 6, Walton | "…I copied from someone else" | "…I've copied from somebody else" | [S] *Made in America* |
| Ch. 2 and 5, Munger | Two different versions of "where I'm going to die" | One version, credited to "a rustic", as Munger did | [S] 1986 speech transcript |
| Ch. 4, Munger | "80 or 90 important models carry…" | "…will carry about 90% of the freight in making you a worldly-wise person" | [S] USC 1994 |
| Ch. 2, Munger | "no wise people… who" | Restored the cut words, "(over a broad subject matter area)", and added the year | [S] 2004 meeting |
| Ch. 2, Buffett on IQ | Shortened and called a paraphrase | Full wording. Copies disagree on 125 or 25 | [W] *BusinessWeek*, 1999 |
| Ch. 2, Buffett punch card | "a punch card with 20 holes" in quotation marks | Described, not quoted | [S] No primary text found |
| Ch. 3, Buffett | "very successful people say no…" | "really successful people say no…" | [S] No date or venue anywhere |
| Map, Buffett on Fisher | "85% Graham, 15% Fisher" | "I'm 15% Phil Fisher, and 85% Benjamin Graham" | [S] *Forbes*, 1 Nov 1969 |
| Ch. 2 and 8, Dalio | "15 uncorrelated return streams" | "fifteen to twenty good, uncorrelated return streams" | [S] *Principles* |
| Ch. 8, Marks | "Avoid the losers and…" | "If we avoid the losers, the winners will take care of themselves" | [S] Oaktree memo |
| Ch. 2 epigraph, Inamori | "Way of thinking × Passion × Ability" in quotation marks | Attitude × effort × ability, Kyocera's own English | [S] Kyocera |
| Ch. 3, Inamori | "to serve humankind" | "contribute to the advancement of society and humankind" | [S] Kyocera |
| Ch. 5, Huang | "30 days from bankruptcy" | "30 days from going out of business" | [S] |
| Ch. 5, Wooden | "little things make big things happen" | "…make the big things happen" | [S] *Wooden on Leadership* |
| Ch. 5, FDR | "Take a method and try it…" | "It is common sense to take a method and try it: If it fails…" | [P] [Oglethorpe, 1932](https://www.presidency.ucsb.edu/documents/address-oglethorpe-university-atlanta-georgia) |
| Ch. 6, Ford | "any color as long as it's black" | "any color that he wants so long as it is black" | [W] *My Life and Work*, 1922 |
| Ch. 3 epigraph, Fitzgerald | "ideas in mind" | "ideas in the mind" | [W] |
| Ch. 3 epigraph, Frankl | Stopped at "circumstances." | Restored "to choose one's own way" | [W] |
| Ch. 2, Pasteur | "chance favors only the prepared mind" | "In the fields of observation chance favours only the prepared mind" | [W] Lille, 1854 |
| Ch. 2, Kettering | "Keep on going and chances are you'll…" | Fuller wording, dated | [S] *The Rotarian*, 1952 |
| Ch. 2 and 5, Braque | "roped together like mountaineers" | "like two mountaineers roped together". Another translation has "a pair of climbers" | [W] Mullins, 1968 |
| Ch. 2, Churchill | "two days in one" | "two days in one—well, at least one and a half", as a friend recalled it | [S] |
| Ch. 2 and map, Polgár | "geniuses are made, not born" | "a genius is not born, but is educated and trained" | [S] *Washington Post*, 1992 |
| Ch. 5, Lee Kuan Yew | "Does it work?" | "Our test was: does it work?" | [S] Undated |
| Map, Thiel | "do few people agree" | "do very few people agree" | [W] |

### Right words, wrong credit or missing context

| Where | Correction | Basis |
|---|---|---|
| Ch. 3, 5, 7 and map, Eisenhower | "Plans are worthless, but planning is everything" is exact, but he called it a statement "I heard long ago in the Army" | [P] [1957 speech](https://www.presidency.ucsb.edu/documents/remarks-the-national-defense-executive-reserve-conference) |
| Ch. 2 and 5, Hamming | "Knowledge and productivity are like compound interest" is his explanation of what **Hendrik Bode** was telling him | [P] [Transcript](https://www.cs.virginia.edu/~robins/YouAndYourResearch.html) |
| Ch. 5, "form follows function" | Louis Sullivan (1896), "form ever follows function". Not a Bauhaus line | [W] |
| Ch. 5, "seek truth from facts" | From the *Han Shu*. Not coined by Deng or Mao | [W] |
| Ch. 3, "crossing the river by feeling the stones" | A traditional saying. Chen Yun used it in December 1980 and Deng popularized it later | [W] |
| Ch. 2 and 5, Jacobi | "Invert, always invert" is hearsay. No primary source found | [W] |
| Ch. 4, Soros | "Go for the jugular" comes from Druckenmiller's later account. Other people give other versions | [S] |
| Ch. 3, Munger | "The big money is not in the buying and selling…" is also credited to Livermore. No primary source for either | [S] |
| Ch. 2, Buffett | "Rule No. 1" is widely attributed. A checkable version is "The first rule is don't lose, and the second rule is never forget the first rule" | [W] |
| Ch. 2, Buffett | "It takes 20 years to build a reputation" is known from a 2005 book by someone else | [W] |

### Kept, but not pinned down

Bezos on doubling experiments. Munger on the "edge" of competence. Munger's "sit on your ass". Pauli's "not even wrong". Pólya on von Neumann ("the only student I was ever afraid of"). Lynch's "know what you own". Feynman's "burned out" passage, which is in the book but whose exact wording I could not confirm.

### Held up

- **[P]:** Hamming on Bell Labs and on having "an attack"; Buffett's playing field and scoreboard (2013); FDR's "bold, persistent experimentation".
- **[W] or [S]:** Feynman (fool yourself; what I cannot create; nature cannot be fooled; the notebook of things he didn't know), Medawar, Jobs (connecting things; the heaviness of being successful), Gates, Simon, Soros via Druckenmiller, Quiller-Couch, Einstein (combinatory play; dice), Berlin and Archilochus, Theodore Roosevelt, Hilbert, Erdős, Torvalds, Stephen King, Bruce Lee, Weinberg, Stigler, Catmull, Grove, Paul Graham, Stockdale via Collins, Sendall, Buffett on Marks's memos, Buffett's "ovarian lottery", Grothendieck, Wiles, Churchill's "black dog", "disagree and commit", Jordan's invented slight, and Munger's two "learning machine" lines.
- **Already presented as misquotes, and they are:** Einstein on insanity, Picasso on stealing, Edison's 10,000 ways, and Jordan's 9,000 shots (an advert).

### Mistakes in the 2026-12-15 version of this log

- **"~22×" for amateur performers among laureates was marked "Confirmed".** I had it from memory. Outside sources support roughly 3× overall. The 22× figure turned up only in a slide deck by the study's author. Downgraded here and in Chapter 2.
- **"~50% more likely to die by suicide" (Kyaga)** was also marked from memory. It has now been checked. The Karolinska press release says "almost 50 per cent".
- **"15 journal articles cited only in the text, all found."** Section 10.7 has 15 works, but only 9 rows are journal articles, and one paper in them (Barnsley et al., 1985) was never found in an index.
- **"All other 236 people matched."** The number is 235: 241 minus two errors and four disagreements.
- **"About 120 quotes".** That was a rough count that included repeats and titles.
- **"Darwin's precursor short workdays"** was called a garbled phrase. It meant that Darwin is a precursor to the post-1900 sample. The four-hours figure is supported by several secondary accounts. I have not seen Currey's text.

---

## 11.6 Still unverified or weak

Treat these as claims, not facts.

- **Most quotations** rest on a reference page or a search excerpt, not the original document (11.5). Before you repeat one in public, find it in the original.
- **Terms and slogans were not looked up one by one:** Pólya's "work backwards", Kahneman's "what you see is all there is", Dalio's "Pain + Reflection = Progress", Munger's "man with a hammer", and Lynch's "invest in what you know".
- **The number in Buffett's IQ line** (125 or 25) is unresolved. I could not reach the 1999 article.
- **Root-Bernstein's ratio tables** were not read, so no specific multiple should be quoted from that study.
- **Simonton's claim** that delinquents and depressed patients show similarly raised rates of parental loss is cited second-hand. I have not read the original studies.
- **Sisk's r ≈ .10** is from the paper body, not the abstract.
- **Barnsley et al. (1985)**, the original relative-age paper, is known only from later citations. The 1988 follow-up is confirmed.
- **Michael Bowman's birth year** (1964 or 1965) is unresolved.
- **The Medallion fund's true compounded return** is not public. Every figure for it is a reconstruction.
- **The network itself** is not a source. Every documented link is my reading of a biography, not a record I checked one by one.

**What would change my mind about the whole framework:** see the falsifiable predictions in [Chapter 6](06-counterexamples-and-shadows.md). Checking the sources made the citations accurate. It did nothing about survivorship bias, which remains the framework's deepest problem.

[← Chapter 10](10-sources.md) · [Index](README.md)
