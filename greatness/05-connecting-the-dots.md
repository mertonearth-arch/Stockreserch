# Chapter 5 — Connecting the Dots

> "Creativity is just connecting things. When you ask creative people how they did something, they feel a little guilty because they didn't really do it, they just saw something."
> — Steve Jobs, *Wired*, 1996

> "No scientific discovery is named after its original discoverer."
> — Stigler's law of eponymy (1980), which Stephen Stigler attributed to Robert Merton, proving itself

[← Chapter 4](04-archetypes.md) · [Index](README.md) · [Next: Counterexamples & Shadows →](06-counterexamples-and-shadows.md)

The dots connect in four ways:
1. **Lineages**: who trained, funded or inspired whom (§5.1)
2. **The Rosetta Stone**: the same principle discovered under different names in different fields (§5.2)
3. **Convergences**: the same law apparently found independently in different fields (§5.3). Some of these are real convergences and some are resemblances I noticed, which is weaker
4. **Confluences**: breakthroughs credited to one person that were actually networks (§5.4)

Then §5.5 asks what the network's shape says about greatness itself, and §5.6 covers the hidden connections most people miss.

> The interactive version of this chapter (search, filter and click any person to see their connections) is in [`atlas.html`](atlas.html). Open it in a browser. The underlying data is in [`network.json`](network.json).

---

## 5.1 Lineages: the family trees of greatness

The strongest single data point here comes from Harriet Zuckerman (*Scientific Elite*, 1977): **48 of 92 US Nobel laureates had worked under older laureates.** That is consistent with greatness travelling through apprenticeship, but Zuckerman herself flagged the confound: elite mentors *select* promising students as well as train them. What the laureates said they gained was **taste and standards**: what counts as an important problem and a good-enough answer.

### 5.1.1 Physics: the quantum family tree

```mermaid
flowchart LR
  Thomson["J.J. Thomson"] --> Rutherford
  Rutherford --> Bohr
  Rutherford --> Chadwick
  Rutherford --> Kapitza
  Rutherford --> Cockcroft["Cockcroft & Walton"]
  Sommerfeld --> Heisenberg
  Sommerfeld --> Pauli
  Sommerfeld --> Debye
  Sommerfeld --> Bethe
  Born --> Oppenheimer
  Born -. assistant .-> Heisenberg
  Bohr -. Copenhagen .-> Heisenberg
  Bohr -. Copenhagen .-> Pauli
  Bohr --> Wheeler
  Wheeler --> Feynman
  Wheeler --> Thorne["Kip Thorne"]
  Fermi --> Segre["Segrè"]
  Fermi --> Chamberlain
  Fermi --> Lee["T.D. Lee"]
  Fermi --> Steinberger
  Poincare["Poincaré & Mach (read at the Olympia Academy)"] -.-> Einstein
  Grossmann -. math help .-> Einstein
  Besso -. sounding board .-> Einstein
  Planck -. early champion .-> Einstein
  Oppenheimer --> LosAlamos["Los Alamos"]
  Fermi --> LosAlamos
  Bethe --> LosAlamos
  Feynman --> LosAlamos
```

**What it shows:**
- **Rutherford** (Manchester, Cavendish) and **Sommerfeld** (Munich) were *talent multipliers*. Sommerfeld reportedly supervised more future Nobel laureates than any other physicist, and was nominated many times himself without ever winning. **Some of the greatest "greats" are the people who made other greats.**
- **Copenhagen** (Bohr's institute) worked as a **scene**: everyone passed through it.
- **Einstein's dots are mostly peers, not masters.** His Olympia Academy reading group, Besso, Grossmann's mathematics, Planck's sponsorship. Einstein is a genuine **counterexample** to the lineage rule: no master trained him. What he did have was a *scene* and a *sponsor*, which is a weaker claim than "lineage".
- **Los Alamos** (1943–45) brought several lineages together into one temporary scene, with **Groves** (a systems architect) commanding **Oppenheimer** (a synthesizer). (See confluences, §5.4.)

### 5.1.2 Bell Labs → Silicon Valley → the quants

The most consequential lab in history connects quality control, information theory, gambling theory, semiconductors, Silicon Valley and quantitative finance.

```mermaid
flowchart LR
  subgraph BL["Bell Labs (Mervin Kelly, director)"]
    Shewhart
    Shannon
    JKelly["John L. Kelly Jr."]
    Shockley
    Hamming
    Bardeen["Bardeen & Brattain"]
    Unix["Thompson & Ritchie (Unix, C)"]
  end
  Shewhart --> Deming --> Japan["Japan / JUSE 1950"] --> Ohno["Ohno (Toyota)"]
  Turing -. 1943 visit .-> Shannon
  Shannon --> Thorp
  JKelly -->|Kelly criterion| Thorp
  Thorp --> Quant["Quant finance"]
  Shockley --> Eight["'Traitorous Eight' 1957"]
  Eight --> Fairchild
  Fairchild --> Intel
  Fairchild --> Valentine["Don Valentine → Sequoia"]
  Fairchild --> Markkula
  Grove["Andy Grove"] --> Intel
  Rock["Arthur Rock"] -->|funds| Fairchild
  Rock -->|funds| Intel
  Rock -->|funds| Apple
  Markkula --> Apple
  Valentine --> Apple
  PARC["Xerox PARC (GUI, Ethernet)"] -. 1979 visit .-> Apple
  Drucker -->|MBO| Grove
  Grove -->|OKRs| Doerr["John Doerr"] --> Google
  Unix --> Linux["Torvalds (Linux)"]
  IDA["IDA codebreakers (Simons, Baum)"] --> RenTech["Renaissance Technologies"]
  IBM["IBM speech group (Mercer, Brown)"] --> RenTech
  Berlekamp --> RenTech
  DEShaw["D.E. Shaw (quant fund)"] --> Bezos
```

**What it shows:**
- **Mervin Kelly's institutional design** (mixed disciplines, long corridors, long horizons, monopoly funding) produced the transistor, information theory, Unix, C, the Kelly criterion, PDCA via Shewhart, and Hamming's philosophy of research.
- **Shockley's negative leverage** (Chapter 2): his management drove out the eight who created Fairchild. Fairchild's spin-offs ("Fairchildren") include Intel, AMD and, through people and money, Sequoia and Kleiner Perkins. **A toxic genius can seed a region by repelling talent.**
- **A dot most people miss: Shannon → Thorp → quant finance.** Shannon and Thorp built a wearable roulette computer in 1961. Shannon pointed Thorp to Kelly's 1956 paper. Thorp applied Kelly sizing to blackjack (*Beat the Dealer*, 1962) and then to markets (Princeton Newport Partners). Information theory, gambling and portfolio sizing are a single lineage.
- **Renaissance Technologies** hired from codebreaking (IDA), speech recognition (IBM) and coding theory (Berlekamp), and almost never from Wall Street. **Its edge was imported from other fields**, the Rosetta Stone principle in action (§5.2).
- **Management lineage:** Drucker's management by objectives → Grove's OKRs at Intel → Doerr, who learned them at Intel in the 1970s → Google (1999).
- **Bezos came from a quant fund** (D.E. Shaw, 1990–94), which helps explain Amazon's data-driven, experiment-heavy culture.

### 5.1.3 Investing: three dynasties and a heresy

```mermaid
flowchart LR
  Graham["Benjamin Graham"] --> Buffett
  Graham --> Schloss["Walter Schloss"]
  Graham --> Ruane["Bill Ruane"]
  Graham --> Kahn["Irving Kahn"]
  Fisher["Philip Fisher"] --> Buffett
  Munger <--> Buffett
  Munger --> LiLu["Li Lu"]
  Cialdini -. Influence .-> Munger
  Kahneman["Kahneman & Tversky"] --> Thaler --> BF["Behavioral finance"]
  Kahneman -. parallel .-> Munger
  Popper["Karl Popper"] --> Soros
  Soros <--> Rogers["Jim Rogers"]
  Soros --> Druckenmiller
  Robertson["Julian Robertson"] --> Mandel["Lone Pine"]
  Robertson --> Halvorsen["Viking"]
  Robertson --> Coleman["Tiger Global"]
  Robertson --> Hwang["Bill Hwang → Archegos (2021 collapse)"]
  Shannon --> Thorp
  Thorp --> Simons["Quant lineage (Simons et al.)"]
  Gould["Stephen Jay Gould"] -. paradox of skill .-> Mauboussin
  Miller["Bill Miller"] --> Mauboussin
  Samuelson -->|1974 'Challenge to Judgment'| Bogle["John Bogle → index fund 1976"]
  Keynes -. convergent value approach .-> Graham
```

**What it shows:**
- **The Graham dynasty.** Buffett's 1984 talk "The Superinvestors of Graham-and-Doddsville" made the case that a *common intellectual origin* (price vs. value, margin of safety) predicted the outperformance of a group of investors. **Caveat:** Buffett chose the group after the fact. That is a survivorship-laden sample, though its consistency across very different portfolios is still notable.
- **The Popper → Soros heresy.** Soros took Popper's fallibilism (all theories are probably wrong somehow) and his opposition to dogma, then built reflexivity on top (beliefs change the fundamentals they are about). A philosophy of science became a trading philosophy. **Philosophy as an edge.**
- **The Tiger dynasty shows lineage both transmitting and failing.** Many "Tiger cubs" became elite. Bill Hwang (Archegos) produced one of the largest blow-ups in history. **Same training, different risk discipline, opposite outcome.**
- **The quietly winning heresy.** Paul Samuelson's 1974 article "Challenge to Judgment" helped prompt John Bogle's first index fund (1976). Buffett, the archetypal stock picker, bet $1M in 2007 that an S&P 500 index fund would beat a selection of hedge funds over ten years, and won decisively. Over 2008–2017 the index fund compounded ≈8.5% a year (+125.8% in total). The five funds of funds compounded between ≈0.3% and ≈6.5% a year, averaging about 3% (Berkshire 2017 letter). **The greatest active investor told most people not to try to be him.** Hold onto that counter-dot.
- **Keynes** (the King's College fund) independently moved from macro "credit cycle" timing, which failed him around 1929, to concentrated, patient value investing. That is a **convergence** with Graham, reached through Keynes's own losses.

### 5.1.4 Management and quality: one idea crossing the Pacific twice

```mermaid
flowchart LR
  Taylor["F.W. Taylor (1911)"] --> Ford["Henry Ford (assembly line 1913)"]
  Ford -. overtaken by .-> Sloan["Alfred Sloan (GM)"]
  Drucker -->|studied GM, 1946| Sloan
  Shewhart --> Deming
  Deming -->|1950 lectures| JUSE["Japanese industry"]
  Toyoda["Sakichi Toyoda (jidoka)"] --> Ohno
  Ford -. flow ideas .-> Ohno
  Supermarkets["US supermarkets (pull)"] -.-> Ohno
  JUSE --> Ohno
  Ohno --> Lean["Womack, Jones & Roos, 'The Machine That Changed the World' (1990)"]
  Lean --> LeanStartup["Eric Ries, Lean Startup (2011)"]
  Drucker -->|MBO| Grove --> OKR["OKRs → Doerr → Google"]
  Walton["Sam Walton"] -. bias for action, frugality .-> Bezos
  Goldratt["Goldratt (Theory of Constraints)"] -.-> Lean
```

**What it shows:** American ideas (Taylor, Ford, Shewhart and Deming, supermarket restocking) went to Japan, merged with Toyoda's *jidoka* (stop the line at a defect), returned to the US as "lean" in 1990, and went into software as the "lean startup" in 2011. **One feedback-loop idea crossed the Pacific twice and kept improving.** Deming was largely ignored at home until the 1980 NBC documentary *If Japan Can… Why Can't We?*, a **Matthew effect in reverse**: recognition abroad before recognition at home.

### 5.1.5 Nonviolence: a 150-year relay

```mermaid
flowchart LR
  Thoreau["Thoreau, 'Civil Disobedience' (1849)"] --> Tolstoy
  Thoreau --> Gandhi
  Tolstoy -->|letters 1909–10| Gandhi
  Gandhi -->|met 1936| Thurman["Howard Thurman"]
  Thurman --> King["Martin Luther King Jr."]
  Rustin["Bayard Rustin"] --> King
  Gandhi -->|King's 1959 India trip| King
  King --> Lewis["John Lewis"]
  Gandhi -. partial .-> Mandela
  King -. parallel .-> Havel["Václav Havel ('Power of the Powerless', 1978)"]
  Gandhi -. parallel .-> Walesa["Lech Wałęsa / Solidarity"]
  Mandela --> Tutu["Tutu (TRC)"]
```

**What it shows:** a method (strategic nonviolence) improved through a relay of practitioners, each adapting it to new conditions. The Thoreau → Tolstoy → Gandhi → Thurman → King steps are documented. The lines to Havel and Wałęsa are marked *parallel*: their movements used similar methods, but I haven't found a source showing direct influence. **Mandela is the honest footnote.** He adopted armed struggle in 1961 when nonviolence seemed blocked, and later became the face of reconciliation. Methods are tools, not identities.

### 5.1.6 The science of greatness itself

```mermaid
flowchart LR
  Galton["Galton (1869)"] --> Terman["Terman (1921)"] --> Cox["Cox (1926)"]
  Poincare["Poincaré (1908)"] --> Wallas["Wallas (1926)"] --> Hadamard["Hadamard (1945)"]
  Einstein -. letter on 'combinatory play' .-> Hadamard
  deGroot["de Groot (1946)"] --> SimonChase["Simon & Chase (1973)"] --> Ericsson["Ericsson (1993)"]
  Ericsson -->|popularized, distorted| Gladwell["Gladwell (2008)"]
  Ericsson -->|challenged by| Macnamara["Macnamara (2014)"]
  Ericsson -->|challenged by| Epstein["Epstein, Range (2019)"]
  Maslow --> Seligman["Seligman (positive psychology)"] --> Duckworth["Duckworth (grit)"]
  Duckworth -->|challenged by| Crede["Credé (2017)"]
  Merton["Merton"] <--> Zuckerman
  Merton --> Matthew["Matthew effect (1968)"]
  Lotka["Lotka (1926)"] --> Price["de Solla Price (1963)"] --> SciSci["Barabási / Wang / Sinatra / Liu: Science of science"]
  Shockley -->|1957 log-normal| SciSci
  Garfield["Garfield (citation index)"] --> SciSci
  Garfield -. inspired .-> PageRank["Page & Brin, PageRank"]
  Kahneman <-->|adversarial collaboration 2009| Klein["Gary Klein"]
  Simon["Herbert Simon"] --> Kahneman
```

**What it shows:**
- **A dot most people miss:** Eugene Garfield's citation analysis, built to measure scientific influence, inspired **Google's PageRank**. The science of greatness became the backbone of the web.
- **Merton and Zuckerman**, the sociologists of scientific stratification, were colleagues and later married. The Matthew-effect paper grew partly from Zuckerman's interviews with laureates, and Merton later acknowledged her. **The paper about credit misallocation had a credit story of its own.**
- **Ideas mutate as they move:** Ericsson's nuanced deliberate practice → Gladwell's "10,000-hour rule" → critique (Macnamara, Epstein). Each step down the chain loses nuance and gains reach.

### 5.1.7 The Hungarian phenomenon ("the Martians")

```mermaid
flowchart LR
  KoMaL["KöMaL math journal (1894) & Eötvös competition"] --> Ratz["László Rátz (teacher, Fasori Gymnasium)"]
  Ratz --> vonNeumann["John von Neumann"]
  Ratz --> Wigner["Eugene Wigner (Nobel 1963)"]
  Minta["Minta Gymnasium (founded by Mór Kármán)"] --> Karman["Theodore von Kármán"]
  Minta --> Teller["Edward Teller"]
  KoMaL --> Erdos["Paul Erdős"]
  Szilard["Leó Szilárd"] --> Einstein
  Szilard -->|1939 letter| FDR["Einstein–Szilárd letter → Manhattan Project"]
  vonNeumann --> LosAlamos
  Teller --> LosAlamos
  Gabor["Dennis Gabor (holography, Nobel 1971)"]
  Grove["Andy Grove (fled 1956)"] --> Intel
  Soros["George Soros (left 1947)"] --> Quantum["Quantum Fund"]
  Kariko["Katalin Karikó (left 1985)"] --> mRNA["mRNA vaccines (Nobel 2023)"]
  Polgar["László Polgár → Susan, Sofia, Judit"]
```

**What it shows:** a small country produced an absurd share of 20th-century scientific, financial and technological leaders. The ingredients:
1. **A problem-solving culture with competitions and a journal** (KöMaL, Eötvös), which built early deliberate practice in mathematics at scale.
2. **Elite gymnasia with extraordinary teachers** (Rátz recognized von Neumann early and arranged university tutoring for him).
3. **An urgent, upwardly mobile middle class**, much of it Jewish in the emancipation era, with education as the ladder.
4. **Persecution-driven emigration** (1919–20, the 1930s–40s, 1956, the communist era). This produced Gardner's **marginality**, and **selected** for the most mobile and capable.

**Counterpoint:** this is survivorship once more. Those who perished or stayed aren't in the dataset, and the conditions (above all persecution) are neither reproducible nor desirable. **What *is* reproducible:** competitions, problem journals, great teachers spotting talent early, and high expectations.

### 5.1.8 Deep learning: three contrarian bets that converged

```mermaid
flowchart LR
  McCulloch["McCulloch & Pitts (1943)"] --> Rosenblatt["Rosenblatt, Perceptron (1958)"]
  Rosenblatt -->|criticized by| Minsky["Minsky & Papert, 'Perceptrons' (1969) → AI winter"]
  Hinton["Geoffrey Hinton"] -->|backprop 1986| Revival
  Hinton --> LeCun["Yann LeCun (postdoc with Hinton)"]
  Hinton --> Sutskever
  Hinton --> Krizhevsky
  Hinton -->|founding director| Gatsby["UCL Gatsby Unit"]
  Gatsby --> Hassabis["Hassabis & Legg met → DeepMind"]
  Li["Fei-Fei Li, ImageNet (2009)"] --> AlexNet["AlexNet 2012"]
  Huang["Jensen Huang, CUDA (2006)"] --> AlexNet
  Krizhevsky --> AlexNet
  Sutskever --> AlexNet
  Hinton --> AlexNet
  AlexNet --> DLBoom["Deep learning era"]
  Hassabis --> AlphaFold["AlphaFold → Nobel 2024"]
  Sutskever --> OpenAI
  Hinton -->|Nobel Physics 2024| Nobel
```

**What it shows:** the 2012 breakthrough needed **three independent non-consensus bets to overlap**:
1. Hinton's decades of persistence on neural networks (E plus S);
2. Fei-Fei Li's bet on a massive labeled dataset, which was initially seen as unglamorous (E);
3. Jensen Huang's bet on general-purpose GPU computing (CUDA), which looked like a distraction for a gaming-chip company (E plus T).

AlexNet trained on two NVIDIA consumer GPUs. **No single "genius" made this happen.** A network of contrarians did, and when their bets intersected, all three were vindicated together. This is a lollapalooza (Munger) at the level of a whole field.

### 5.1.9 Sports and games: coaching trees, and a counter-tree

```mermaid
flowchart LR
  Botvinnik["Botvinnik chess school"] --> Karpov
  Botvinnik --> Kasparov
  Botvinnik --> Kramnik
  Wooden["John Wooden"] -. studied by .-> TG["Tharp & Gallimore (1976)"]
  Walsh["Bill Walsh"] --> Holmgren
  Walsh --> Seifert
  Walsh --> Shanahan["Mike Shanahan"]
  Walsh --> Dungy["(via tree) Dungy, Billick, Gruden…"]
  Belichick["Bill Belichick"] -. counter-tree: mostly losing records .-> BTree["Crennel, Mangini, McDaniels, Patricia, Judge…"]
  Winter["Tex Winter (triangle)"] --> Jackson["Phil Jackson"]
  Jackson --> Jordan
  Jackson --> Kobe
  Jordan -. imitation .-> Kobe
  EarlWoods["Earl Woods"] --> Tiger
  Richard["Richard Williams"] --> Venus
  Richard --> Serena
  Bowman["Bob Bowman"] --> Phelps
  Cruyff["Johan Cruyff → La Masia"] --> Guardiola
  Cruyff --> Messi["Messi, Xavi, Iniesta (La Masia)"]
```

**What it shows:**
- **The Botvinnik school** produced three world champions. Lineage is as concentrated in chess as it is in physics.
- **Bill Walsh's tree** has produced a long line of head coaches and Super Bowl winners. **Belichick's assistants have largely failed as head coaches.** The lesson: some systems transmit (Walsh *taught* a method), and some depend on context (Belichick's system plus Tom Brady plus organizational control). **Not every great makes greats.** Teaching is a separate skill from winning.
- **Johan Cruyff's philosophy** shaped Barcelona's academy (La Masia) and Guardiola, which led to the Messi–Xavi–Iniesta generation. That is a lineage of *style* rather than of individuals.

### 5.1.10 Literature and art: editors and rivals as multipliers

```mermaid
flowchart LR
  Cezanne["Cézanne (experimental)"] --> Picasso
  Cezanne --> Braque
  Picasso <-->|"like two mountaineers roped together"| Braque
  Picasso <-->|rivalry| Matisse
  Stein["Gertrude Stein (salon)"] --> Hemingway
  Stein --> Picasso
  Pound["Ezra Pound"] -->|edited The Waste Land 1922| Eliot
  Pound --> Hemingway
  Pound --> Joyce
  Perkins["Maxwell Perkins (editor)"] --> Fitzgerald
  Perkins --> Hemingway
  Perkins --> Wolfe["Thomas Wolfe"]
  Fitzgerald -->|introduced to Perkins| Hemingway
  Brod["Max Brod"] -->|refused to burn manuscripts| Kafka
  JoBonger["Jo van Gogh-Bonger"] -->|built posthumous fame| VanGogh["Van Gogh (posthumous)"]
```

**What it shows:** **editors, salon-keepers and executors are invisible multipliers.** Pound cut *The Waste Land* roughly in half. Perkins shaped Fitzgerald, Hemingway and Wolfe. Van Gogh's fame was largely built after his death by his sister-in-law Jo van Gogh-Bonger, through exhibitions and publishing his letters. **Fame is a social process.** Greatness that is never recognized gets no credit, so the people who carry the work to an audience are part of the outcome.

---

## 5.2 The Rosetta Stone: one principle, many names

When the same principle is discovered independently in physics, investing, manufacturing, art, sport and politics, it is probably real. This table is the core "connect the dots" result.

| Principle | Science | Investing | Business | Arts | Sport / Games | Statecraft / Movements |
|---|---|---|---|---|---|---|
| **Inversion** (solve backwards; ask how to fail) | Jacobi's "invert, always invert" (attributed; no primary source); Pólya's "work backwards" (*How to Solve It*, 1945) | Munger, repeating a folk saying: "I wish I knew where I was going to die, and then I'd never go there"; Buffett's Rule No. 1 | Bezos's "working backwards" press release; Klein's pre-mortem | Subtraction: Hemingway's iceberg theory; Quiller-Couch's "murder your darlings" (1914) | Game plans built to remove the opponent's best weapon (a hallmark of Belichick's defenses) | Kennedy's ExComm, redesigned after the Bay of Pigs groupthink (Janis, *Groupthink*, 1972), plus red teams |
| **First principles** | Feynman; Einstein's thought experiments | Graham's intrinsic value; Simons trusted data over narrative | Musk's raw-materials cost of a rocket (~2% of price, by his estimate); Ohno's 5 Whys | Louis Sullivan's "form ever follows function" (1896), later a modernist slogan | The Wright brothers rebuilt lift tables from scratch; *Moneyball* (Bill James → Billy Beane) | Deng's use of "seek truth from facts" (a phrase from the ancient *Han Shu*); Lee Kuan Yew: "Our test was: does it work?" |
| **Tight feedback loops** | Popper's conjecture/refutation; Shewhart's PDCA | Soros's fallibilism; Dalio's "Pain + Reflection" | Deming and Toyota *kaizen*; the lean startup | Pixar's Braintrust; Hemingway rewrote the last page of *A Farewell to Arms* 39 times (per his *Paris Review* interview) | Wooden's minute-by-minute practice plans; video review | Gandhi's "experiments with truth"; Deng's Special Economic Zones |
| **Margin of safety / redundancy** | Engineering safety factors | Graham's margin of safety; Klarman's *Margin of Safety* (1991) | Huang's "30 days from going out of business" paranoia; Buffett's cash pile | The day job as a margin: Kafka, Einstein, Morrison, Philip Glass driving a cab and working as a plumber into his 40s | Phelps rehearsing failures | Shackleton's provisioning; Eisenhower's "planning is everything" |
| **Circle of competence / focus** | Medawar's "art of the soluble"; Hamming | Buffett's "too hard" pile | Jobs's 1997 product cut; Collins's Hedgehog Concept | Hitchcock's lifelong focus on suspense | Bolt focusing on 100m/200m | Gandhi's focus on salt (1930), one symbol to unify a movement |
| **Compounding** | Hamming, relaying Hendrik Bode: "Knowledge and productivity are like compound interest"; the Matthew effect | Buffett (mostly after 60) | The flywheel (Collins, 2001; later adopted by Amazon); *kaizen* | Murakami's and King's daily quotas | Wooden: "little things make the big things happen" | Singapore's decades of steady institution-building |
| **Optionality / barbell** | Bell Labs' basic research; 3M's 15% time (from 1948) | Taleb's barbell; Thorp's fractional Kelly | Google's 70/20/10; Amazon's experiment volume | Fitzgerald sold magazine short stories to fund his novels | Many draft picks, few big contracts | FDR (1932): "It is common sense to take a method and try it: If it fails, admit it frankly and try another. But above all, try something." |
| **Recombination** (atypical combinations) | Uzzi 2013; Einstein's "combinatory play"; Koestler's "bisociation" | Munger's latticework; Soros's philosophy plus finance; RenTech's codebreakers | Jobs's calligraphy class → Mac typography | Picasso: Iberian and African sculpture + Cézanne → cubism; Miles Davis's fusion | Bruce Lee's Jeet Kune Do: "absorb what is useful…"; Boyd's thermodynamics + dogfights → energy–maneuverability theory | Lee Kuan Yew borrowed institutions globally |
| **Contrarian and right** | McClintock, Marshall, Wegener; Azoulay's "funerals" | Marks's 2×2; Templeton; Burry | Huang's CUDA; Thiel's "secret" | Stravinsky's *Rite* (1913) | **Dick Fosbury's back-first high jump** (mocked, then Olympic gold in 1968, then universal) | Churchill on Germany in the 1930s |
| **Deliberate practice** | Pólya's problem sets; Tao's "work hard" stance | Thorp drilling card counts; Buffett reading thousands of annual reports | Toyota standard work | Coltrane; Hemingway's rewrites | Ericsson's violinists; Kobe; Wooden | Churchill's rehearsed "impromptu" speeches |
| **Survival first** | Feynman on the Challenger O-rings (1986): "nature cannot be fooled" | Buffett's Rule No. 1; Kelly sizing | Grove: *Only the Paranoid Survive* | Matisse's cut-outs after surgery: adapt rather than quit | Brady's longevity regimen | Kennedy leaving Khrushchev an exit in 1962: avoid irreversible moves |
| **Scenes / teams** | Copenhagen; Bell Labs; Göttingen | Renaissance; the Graham-and-Doddsville group | Fairchild; the PayPal mafia | Paris in the 1920s; Bloomsbury; the Harlem Renaissance | La Masia; the Botvinnik school | The Indian National Congress; the SCLC |
| **Detachment / inner game** | Wiles's tolerance for years of uncertainty | Graham's "Mr. Market"; Buffett's indifference to quotes | Inamori's Zen practice; Jobs's Zen | Tharp's rituals | Waitzkin; Phil Jackson's *Sacred Hoops*; Gallwey's *The Inner Game of Tennis* (1974) | Mandela; Stockdale's Epictetus; Frankl |
| **Writing as thinking** | Feynman's notebooks; Einstein's letters | Buffett's annual letters; Howard Marks's memos (since 1990) | Bezos's six-page memos; Grove's books | Woolf's diaries | Wooden's practice notebooks | Churchill's histories; Mandela's prison letters |

**How to use the Rosetta Stone:** when you face a problem in your field, **look along the row**. Someone in another field has probably solved a version of it, under a different name. That's how RenTech imported speech recognition into markets, how Ohno imported the supermarket into car-making, and how Boyd imported thermodynamics into air combat.

---

## 5.3 Convergences: the same law found independently

A pattern discovered **independently** by people in different fields, using different methods, is the strongest evidence a qualitative synthesis can offer. **But check what "independent discovery" means in each row.** Many of these people weren't looking for the same law. *I* noticed the resemblance afterwards, and a mind looking for connections will find them (that's apophenia, and the Texas sharpshooter fallacy is its statistical form). So the confidence column counts only the rows backed by data.

| Law | Independent discoverers | Confidence |
|---|---|---|
| **Outcomes are multiplicative → heavy tails** | Shockley (lab publication data, 1957); Lykken (genetics, 1992); Simonton (historiometry, 1999); Inamori (management slogan) and Munger ("lollapalooza") as analogies | Medium: heavy tails are certain, but cumulative advantage also produces them |
| **Explore, then exploit** | Liu et al. (career data, 2021); March (organizations, 1991); Gittins (mathematics, 1979); Bloom (talent phases, 1985); Côté/Epstein (sport sampling); Chandrasekhar (personal practice) | Medium–high: one strong dataset (Liu); the rest is theory or resemblance |
| **Mastery follows a three-stage arc** (rules → precision → transcendence) | Bloom (education); Dreyfus (philosophy/AI); Tao (mathematics); shu-ha-ri (Japanese martial arts); Galenson's artists | Medium: partly true by definition (any skill has beginners and experts) |
| **Creativity is recombination** | Poincaré (1908); Einstein ("combinatory play"); Koestler (1964); Boyd (1976); Jobs (1996); Uzzi (2013, data); Munger (latticework) | Medium–high: Uzzi is data; the rest is introspection |
| **Tight feedback beats raw experience** | Shewhart/Deming (manufacturing); Ericsson (expertise); Kahneman & Klein (intuition); Popper (philosophy); Boyd (OODA); Dalio (investing); Tetlock (forecasting) | Very high |
| **Avoid ruin; maximize the geometric mean** | Kelly (information theory, 1956); Thorp (gambling and markets); Buffett (Rule No. 1); Taleb (barbell); Dalio (uncorrelated streams); evolutionary biology ("survive to reproduce") | Very high |
| **Credit concentrates on the already famous** | Merton (1968); Stigler (1980); Bol et al. (2018); Mauboussin; Frank | High |
| **Detach from outcomes and commit to the process** | Stoicism (Epictetus via Stockdale); the Bhagavad Gita (karma yoga); Zen (Herrigel, Jackson, Inamori); Walsh (*The Score Takes Care of Itself*); Buffett; Gallwey's *Inner Game* | Moderate (philosophical convergence, limited data) |
| **Work at the edge of your ability with immediate feedback** | Ericsson (deliberate practice); Csikszentmihalyi (flow); Vygotsky ("zone of proximal development", 1930s) | High |

---

## 5.4 Confluences: the myth of the lone genius, case by case

The pattern repeats across the century. **One person gets the credit (Matthew effect, Stigler's law). A network did the work.**

| Breakthrough | Credited to | Who also made it happen |
|---|---|---|
| **Penicillin** | Fleming (1928) | Howard Florey, Ernst Chain and Norman Heatley at Oxford (1939–41) made it a drug; Andrew Moyer's USDA lab in Peoria scaled production with corn steep liquor; US industry mass-produced it for D-Day |
| **DNA double helix** (1953) | Watson & Crick | Rosalind Franklin's X-ray data (Photo 51, shown to Watson by Wilkins without her knowledge, and her data in an MRC report); Maurice Wilkins; Erwin Chargaff's base-pairing ratios; Linus Pauling's flawed triple-helix model, which spurred urgency. Cobb & Comfort (*Nature*, 2023) argue from the archives that Franklin was closer to an equal contributor than the "stolen photo" story suggests |
| **The transistor** (1947) | Bardeen, Brattain, Shockley | Mervin Kelly's Bell Labs (funding, mandate, mixed teams); materials scientists who purified germanium and silicon |
| **The atomic bomb** | Oppenheimer | Groves (organization), Fermi (first reactor, 1942), Szilárd (the chain-reaction idea and the 1939 letter), Bethe, Teller, von Neumann (implosion), Meitner and Frisch (interpreting fission), tens of thousands of workers |
| **Deep learning** (2012) | Hinton | Fei-Fei Li (ImageNet), Jensen Huang (CUDA), Krizhevsky (implementation), Sutskever, LeCun's CNN lineage |
| **mRNA vaccines** (2020) | Karikó & Weissman | Pieter Cullis and others (lipid nanoparticles), Uğur Şahin and Özlem Türeci (BioNTech), Moderna, Barney Graham's NIH spike-protein stabilization work, Operation Warp Speed |
| **The Macintosh GUI** | Jobs | Xerox PARC (Alan Kay, Larry Tesler and others), Douglas Engelbart (the 1968 "Mother of All Demos"), Jef Raskin, Andy Hertzfeld, Bill Atkinson, Susan Kare |
| **Toyota Production System** | Ohno | Sakichi Toyoda (jidoka), Kiichiro Toyoda (just-in-time vision), Shigeo Shingo (quick changeover), Deming and the JUSE quality movement |
| **Relativity** | Einstein | Lorentz and Poincaré (transformations), Michelson–Morley (experimental anomaly), Grossmann (tensor calculus for general relativity), Hilbert (field equations nearly simultaneously, 1915), Eddington's 1919 eclipse expedition (fame) |

**The meta-lesson:** "Be a great person" is the wrong unit. The real unit is **a great node in a great network**: a person with high GREATS multipliers, positioned where several lineages and bets intersect. That makes **network position a choice you can work on.**

---

## 5.5 The shape of the network: what the graph can and cannot say

The interactive graph ([`atlas.html`](atlas.html); data in [`network.json`](network.json); full tables in [Chapter 9](09-roster.md)) holds **241 people and 30 scenes/institutions**, joined by three kinds of line that must never be pooled: **202 documented links** (trained, influenced, worked with, studied, rivalry, counterexample, family), **97 scene memberships** (my assignment of a person to a place they passed through) and **28 analogies** (parallels I drew; they claim no contact or influence). Every count below comes from `tools/build_atlas.py`.

> **Correction.** The first version of this section said that "half of the ten biggest hubs are scenes, not people", and the map's headline said greatness "travels through hubs, not lone geniuses". That was an artifact of my own data model. A scene gets its links *only* from memberships I assigned, so pooling memberships with documented links made scenes rank high by construction. With memberships removed, the top hubs are all individuals. The claim that scenes matter still stands, but it rests on outside evidence (Zuckerman; the Budapest, Copenhagen and Bell Labs histories in §5.1), not on this graph.

1. **The documented network is sparse, and most of the sparseness is my gap, not history's.** The median person has **1** documented link; 144 of 241 have one or none, and 28 have none at all (they appear only through a membership or an analogy). Read a thin node as "not yet researched here".
2. **The best-connected people are teachers, relay points and much-studied subjects.** By documented links: Picasso and Buffett (7), then Einstein, Gardner, von Neumann, King, Gandhi and Heisenberg (6), then Kahneman and Bohr (5). Two of Picasso's seven and one of Einstein's are *studied* links from researchers (Gardner, Galenson), which make a famous subject look more connected without showing any influence.
3. **The clearest teacher chains are real and short.** Thomson → Rutherford → Bohr → Wheeler → Feynman is four documented steps of training across five people. Botvinnik's school produced three world champions. Sommerfeld trained Heisenberg, Pauli and Bethe.
4. **Long chains are where connecting the dots goes wrong.** The longest documented chain in the data runs Thoreau → Tolstoy → Gandhi → Thurman → King → Ali → Bruce Lee. The first five steps pass along one idea, nonviolence. The last two don't: King gave Ali political support, and Lee studied Ali's footwork. Every link is true, and the chain as a story is false. **Transitivity is the main way dot-connecting misleads**, including in the "ten surprising connections" below, so read each one link by link.
5. **Cross-domain bridges are rare.** On documented links only, the widest bridges are Howard Gardner (4 domain groups, because he *studied* creators across fields), then Einstein, King, Poincaré, Ali and Boyd (3 each). People who carried an idea across fields, like Shannon (information theory → betting) and Popper (philosophy → Soros's trading), are where Austin's **Chance IV** luck happens. There are few of them.
6. **Principle tags agree with the theory, but I wrote both.** "Scenes and teams" is the most widely tagged principle (51 people, all 8 domain groups). Deliberate practice clusters in sport and the arts and almost vanishes in statecraft and investing, which is what the kind-vs-wicked theory predicts (Ch. 2.4). I tagged people while already holding that theory, so this shows consistency, not confirmation. A blind second coder would be the minimum test.
7. **Lineages fail as well as succeed** (from the histories, not the graph). Tiger cub → Archegos. Belichick's tree. Shockley's lab repelling its best people. Terman's study rejecting a future Nobelist. **A lineage transmits a method, but not the judgment needed to use it safely.**
8. **Scenes cluster in time and place, then dissolve** (Vienna 1900, Paris 1905–30, Göttingen until the 1933 purges, Copenhagen in the 1920s, Bell Labs in the 1940s–70s, the Budapest gymnasia around 1900–1920). The conditions that create them, such as monopoly funding, a migration wave or a political window, decay. **When you find a live scene, the window is finite.**

## 5.6 The ten most surprising connections in the atlas

Each item is a set of documented links, not a single chain of cause. Check the individual links in the map (click the item) before retelling any of them as a story.

1. **Shannon taught a card counter to size bets, and the card counter seeded quant finance** (Shannon → Kelly → Thorp → Princeton Newport → the quant industry).
2. **A philosophy of science became one of the most famous trades in history** (Popper → Soros → Druckenmiller → the 1992 sterling short).
3. **A citation index built to rank scientists inspired Google** (Garfield → PageRank).
4. **Toyota learned from American supermarkets and an American statistician, then taught America "lean"** (Shewhart → Deming → Ohno → Womack → Ries).
5. **A 4th-century Chinese text won a 21st-century Nobel** (Ge Hong → Tu Youyou → artemisinin, 2015).
6. **The worst manager in Silicon Valley's prehistory created Silicon Valley** (Shockley → the Traitorous Eight → Fairchild → Intel/Sequoia/Kleiner).
7. **Three unfashionable bets on neural networks, labeled images and gaming chips intersected in 2012**, and the AI era followed (Hinton × Li × Huang).
8. **Von Neumann, Wigner, Soros, Grove, Karikó and Erdős all came out of one small country's school culture**, and most left under pressure.
9. **The man who studied credit misallocation (Merton) learned it partly from the woman he later married (Zuckerman)**, and the law of eponymy he inspired is named after someone else (Stigler).
10. **The greatest stock picker of his era bet on the index and won** (Samuelson → Bogle; Buffett's 2007–2017 bet). It is the dot that most challenges every "copy the greats" framework, including this one.

[← Chapter 4](04-archetypes.md) · [Index](README.md) · [Next: Counterexamples & Shadows →](06-counterexamples-and-shadows.md)
