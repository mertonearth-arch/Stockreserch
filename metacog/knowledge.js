'use strict';
// What is known about metacognition, graded by strength of evidence.
//
// Single source for metacog/WHAT-WE-KNOW.md and the Learn tab of
// metacog/lab.html — edit here, then run `node bin/metacog.js build`.
//
// Every item names a counterexample or limit. An item with nothing that cuts
// against it is a slogan, not a finding.

const GRADES = {
  robust: 'Replicated across many labs, samples and paradigms.',
  supported: 'Good evidence, but narrower conditions or few replications.',
  mixed: 'Credible studies point in different directions.',
  contested: 'The headline claim was challenged by later, stronger evidence.',
  unverified: 'Widely repeated; could not be traced to the primary data.',
  myth: 'A popular belief the evidence contradicts.',
  math: 'Follows from definitions or arithmetic; no data needed.',
  framework: 'A definition or model, not an empirical claim.',
};

// Which tool in the Lab trains or tests each finding.
const TOOLS = {
  interval: 'Interval drill',
  twochoice: 'Two-choice drill',
  journal: 'Forecast journal',
  report: 'Report',
  rule: 'A rule to adopt (no tool can do it for you)',
};

const src = (text, url) => (url ? { text: text, url: url } : { text: text });

const SECTIONS = [
  {
    id: 'basics',
    title: 'What it is and how it is measured',
    items: [
      {
        id: 'definition', grade: 'framework', tool: 'report',
        claim: 'Metacognition is monitoring your own thinking plus acting on what the monitoring says.',
        evidence: 'Flavell (1979) named it. Nelson & Narens (1990) split it into monitoring (confidence, feeling-of-knowing, judgments of learning) and control (what you do with those judgments: study more, search more, bet smaller, abstain).',
        counter: 'Monitoring that never changes control is worth nothing. A perfectly calibrated trader who sizes every position the same gets no benefit from the calibration.',
        forYou: 'Monitoring is your stated probability. Control is position size, whether to trade at all, and when to stop researching. The tools score the first; the Report shows what it implies for the second.',
        sources: [src('Flavell (1979), American Psychologist 34', 'https://doi.org/10.1037/0003-066X.34.10.906'), src('Nelson & Narens (1990), Psychology of Learning and Motivation 26')],
      },
      {
        id: 'calibration-vs-discrimination', grade: 'math', tool: 'report',
        claim: 'Calibration and discrimination are different skills, and only one of them is hard.',
        evidence: 'Calibration: of the things you call 70%, about 70% happen. Discrimination (resolution, metacognitive sensitivity): your confidence is higher on the calls that come true than on the ones that do not. The Brier score splits into reliability − resolution + uncertainty (Murphy 1973); type-2 ROC area and meta-d′/d′ separate sensitivity from raw accuracy (Maniscalco & Lau 2012; Fleming & Lau 2014).',
        counter: 'Always forecasting the base rate ("52% it closes up tomorrow") is perfectly calibrated and has zero discrimination. Going the other way, a forecaster who is 15 points overconfident but discriminates well is easy to fix: Mandel & Barnes (2014) improved analysts\' calibration with a simple transformation applied after the fact.',
        forYou: 'A tidy calibration curve is not evidence of edge. The number to watch is discrimination (AUC) and its confidence interval.',
        sources: [src('Murphy (1973), Journal of Applied Meteorology 12'), src('Maniscalco & Lau (2012), Consciousness and Cognition 21', 'https://doi.org/10.1016/j.concog.2011.09.021'), src('Fleming & Lau (2014), Frontiers in Human Neuroscience 8', 'https://doi.org/10.3389/fnhum.2014.00443'), src('Mandel & Barnes (2014), PNAS 111', 'https://www.stat.berkeley.edu/~aldous/157/Papers/mandel-barnes.pdf')],
      },
      {
        id: 'dissociable', grade: 'supported', tool: 'report',
        claim: 'How well you do a task and how well you know how well you are doing it are separate abilities.',
        evidence: 'People with matched accuracy differ reliably in how well their confidence tracks it. In one study the difference correlated with grey-matter volume in anterior prefrontal cortex (Fleming et al. 2010, n = 32).',
        counter: 'The brain link is correlational and comes from a small sample: treat it as a lead, not a fact. The behavioural dissociation is the solid part.',
        forYou: 'Being good at picking stocks would not mean you know when you are good at it, or the reverse. They have to be measured separately, and the Report does.',
        sources: [src('Fleming, Weil, Nagy, Dolan & Rees (2010), Science 329', 'https://doi.org/10.1126/science.1191883')],
      },
      {
        id: 'cues', grade: 'robust', tool: 'interval',
        claim: 'Confidence is inferred from cues such as fluency, familiarity and how much comes to mind. It is not read off from accuracy.',
        evidence: 'The cue-utilisation account of judgments of learning (Koriat 1997). Students who reread a text predicted better recall than students who practised retrieving it; a week later the retrieval group remembered more (Roediger & Karpicke 2006).',
        counter: 'The cues are often valid, which is why confidence usually carries some information. They fail when the fluency is manufactured: repetition, a clean narrative, a confident source.',
        forYou: 'Reading about a name every day makes it feel known. Check whether your interval hit rate on names you follow daily is any better than on names you barely know. If it is not, familiarity is inflating your confidence without adding accuracy.',
        sources: [src('Koriat (1997), Journal of Experimental Psychology: General 126', 'https://doi.org/10.1037/0096-3445.126.4.349'), src('Roediger & Karpicke (2006), Psychological Science 17', 'https://doi.org/10.1111/j.1467-9280.2006.01693.x')],
      },
    ],
  },
  {
    id: 'findings',
    title: 'Robust findings about judging yourself',
    items: [
      {
        id: 'overprecision', grade: 'robust', tool: 'interval',
        claim: 'Overprecision (intervals that are too narrow) is the most robust form of overconfidence.',
        evidence: 'Moore & Healy (2008) separate overestimation (I am better than I am), overplacement (better than others) and overprecision (too sure of what I know). Overprecision is the most persistent of the three. A finance example: across more than 13,300 Duke CFO survey forecasts over ten years, the realised S&P 500 return fell inside the executives\' 80% confidence intervals only 36% of the time (Ben-David, Graham & Harvey 2013).',
        counter: 'It depends on the question format. On two-choice questions sampled representatively, overconfidence often shrinks to near zero (Gigerenzer et al. 1991; Juslin, Winman & Olsson 2000). Interval estimates are where it is largest (Juslin, Wennerholm & Olsson 1999).',
        forYou: 'Price targets, "it won\'t fall below X", "revenue will land between A and B": the judgments you make most often are in the format people are worst at.',
        sources: [src('Moore & Healy (2008), Psychological Review 115', 'https://www.asc.ohio-state.edu/economics/healy/papers/Moore_Healy-TroubleWithOverconfidence.pdf'), src('Ben-David, Graham & Harvey (2013), Quarterly Journal of Economics 128', 'https://www.nber.org/papers/w16215'), src('Gigerenzer, Hoffrage & Kleinbölting (1991), Psychological Review 98', 'https://doi.org/10.1037/0033-295X.98.4.506'), src('Juslin, Winman & Olsson (2000), Psychological Review 107', 'https://doi.org/10.1037/0033-295X.107.2.384'), src('Juslin, Wennerholm & Olsson (1999), JEP: Learning, Memory, and Cognition 25')],
      },
      {
        id: 'width-insensitive', grade: 'supported', tool: 'interval',
        claim: 'Interval widths barely change when the confidence level asked for changes.',
        evidence: 'Asked for 50% versus 90% intervals, people give intervals of similar width. Their 50% intervals come out about right or too wide, and their 90% intervals far too narrow (Teigen & Jørgensen 2005).',
        counter: 'Shown mostly with general-knowledge and estimation tasks. How strongly it holds for professionals inside their own domain has been studied much less.',
        forYou: '"A bit wider" is not a method. Practise several confidence levels and look at your hit rate at each one.',
        sources: [src('Teigen & Jørgensen (2005), Applied Cognitive Psychology 19')],
      },
      {
        id: 'hard-easy', grade: 'mixed', tool: 'twochoice',
        claim: 'Overconfidence is larger on hard questions and can flip to underconfidence on easy ones.',
        evidence: 'Observed since Lichtenstein & Fischhoff (1977). Moore & Healy (2008): hard tasks produce overestimation but underplacement, and easy tasks the reverse.',
        counter: 'A large part of it is a statistical artefact: confidence regresses toward the middle, and hand-picked "tricky" items inflate the effect. With representative sampling and proper analysis much of it disappears (Juslin 1994; Juslin, Winman & Olsson 2000).',
        forYou: 'Most directional calls on stocks are close to coin flips, which makes them hard items. Expect to be overconfident there by default, and confirm it with your own data rather than the textbook.',
        sources: [src('Lichtenstein & Fischhoff (1977), Organizational Behavior and Human Performance 20'), src('Juslin (1994), Organizational Behavior and Human Decision Processes 57'), src('Juslin, Winman & Olsson (2000), Psychological Review 107', 'https://doi.org/10.1037/0033-295X.107.2.384')],
      },
      {
        id: 'hindsight', grade: 'robust', tool: 'journal',
        claim: 'Once you know the outcome, you misremember how predictable it was and what you predicted.',
        evidence: 'Fischhoff (1975), "creeping determinism": knowing the outcome raises its judged prior probability. Reviewed in Roese & Vohs (2012).',
        counter: 'Warnings and effort reduce it but do not remove it. A written, timestamped record is the only reliable fix.',
        forYou: '"I was 80% sure NVDA would bounce", said after the bounce, is not evidence. A locked entry written before the bounce is.',
        sources: [src('Fischhoff (1975), JEP: Human Perception and Performance 1', 'https://doi.org/10.1037/0096-1523.1.3.288'), src('Roese & Vohs (2012), Perspectives on Psychological Science 7', 'https://carlsonschool.umn.edu/sites/carlsonschool.umn.edu/files/2019-04/roese_vohs_hindsight_bias_2012_pps_0.pdf')],
      },
      {
        id: 'outcome-bias', grade: 'robust', tool: 'journal',
        claim: 'Decisions get judged by their outcomes, even when the outcome was luck.',
        evidence: 'Baron & Hershey (1988): identical decisions were rated better when they happened to turn out well.',
        counter: 'Outcomes are not useless: over many trials they are the only feedback there is. The mistake is grading a single decision by a single outcome.',
        forYou: 'A losing trade with a sound, falsifiable thesis and a winning trade whose stated mechanism never happened get graded backwards, unless you wrote down beforehand why you expected the outcome.',
        sources: [src('Baron & Hershey (1988), Journal of Personality and Social Psychology 54', 'https://doi.org/10.1037/0022-3514.54.4.569')],
      },
      {
        id: 'ioed', grade: 'robust', tool: 'journal',
        claim: 'People believe they understand mechanisms far better than they do, until they try to explain them step by step.',
        evidence: 'Rozenblit & Keil (2002): self-rated understanding of everyday devices dropped after people wrote step-by-step explanations. Explaining how a policy would work (rather than giving reasons for it) moderated extreme positions (Fernbach et al. 2013).',
        counter: 'The illusion is strongest for causal mechanisms and much weaker for facts, procedures and narratives. That is exactly why a good story can feel like understanding.',
        forYou: '"The approval will re-rate the stock" is a narrative. "Approval → label scope → peak-sales estimate → financing need → dilution" is a mechanism you can be wrong about one step at a time.',
        sources: [src('Rozenblit & Keil (2002), Cognitive Science 26', 'https://doi.org/10.1207/s15516709cog2605_1'), src('Fernbach, Rogers, Fox & Sloman (2013), Psychological Science 24', 'https://doi.org/10.1177/0956797612464058')],
      },
      {
        id: 'delayed-jol', grade: 'robust', tool: 'rule',
        claim: 'Judgments of your own knowledge are much more accurate when made after a delay than when made immediately.',
        evidence: 'The delayed judgment-of-learning effect (Nelson & Dunlosky 1991), confirmed by meta-analysis (Rhodes & Tauber 2011). People also underpredict how much they will forget (stability bias; Kornell & Bjork 2009).',
        counter: 'Shown mostly for memory of studied material. Extending it to judging investment theses is plausible but untested.',
        forYou: 'Do not set the probability on a position right after reading the bull case. Write it, sleep on it, re-rate it. The journal\'s edit window is 15 minutes, no longer, so log the next-day rating as a revision.',
        sources: [src('Nelson & Dunlosky (1991), Psychological Science 2'), src('Rhodes & Tauber (2011), Psychological Bulletin 137'), src('Kornell & Bjork (2009), Journal of Experimental Psychology: General 138')],
      },
      {
        id: 'feedback-experts', grade: 'robust', tool: 'journal',
        claim: 'Experts are well calibrated where feedback is fast, frequent and unambiguous, and not elsewhere.',
        evidence: 'US precipitation forecasters (Murphy & Winkler 1977) and bridge players (Keren 1987) are well calibrated. 1,514 Canadian strategic-intelligence forecasts showed very good discrimination and calibration, with the error mostly underconfidence (Mandel & Barnes 2014). Kahneman & Klein (2009): intuition is trustworthy only in high-validity environments that give adequate opportunity to learn.',
        counter: 'Political experts barely beat simple extrapolation (Tetlock 2005). Markets are a low-validity environment: feedback is noisy, slow and ambiguous, and the regime keeps changing.',
        forYou: 'Your gut probabilities on stock moves have not earned trust until your own record says so. The journal creates the scored feedback that the market only gives you noisily.',
        sources: [src('Murphy & Winkler (1977), Applied Statistics 26'), src('Keren (1987), Organizational Behavior and Human Decision Processes 39'), src('Mandel & Barnes (2014), PNAS 111', 'https://www.stat.berkeley.edu/~aldous/157/Papers/mandel-barnes.pdf'), src('Kahneman & Klein (2009), American Psychologist 64', 'https://doi.org/10.1037/a0016755'), src('Tetlock (2005), Expert Political Judgment, Princeton University Press')],
      },
      {
        id: 'consider-opposite', grade: 'supported', tool: 'journal',
        claim: 'Listing reasons you might be wrong reduces overconfidence. Listing reasons you are right does not.',
        evidence: 'Koriat, Lichtenstein & Fischhoff (1980): only contradicting reasons improved how appropriate confidence was. "Consider the opposite" worked better than simply telling people to be unbiased (Lord, Lepper & Preston 1984).',
        counter: 'The effects are modest, and the studies used general-knowledge items and attitude topics, not investment theses.',
        forYou: 'The bull case you write before buying is not a debiasing exercise. The required pre-mortem field on every forecast is.',
        sources: [src('Koriat, Lichtenstein & Fischhoff (1980), JEP: Human Learning and Memory 6', 'https://newiipdm.haifa.ac.il/wp-content/uploads/2015/05/1980-Koriat-Lichtenstein-Fischhoff-JEPHLM.pdf'), src('Lord, Lepper & Preston (1984), Journal of Personality and Social Psychology 47', 'https://doi.org/10.1037/0022-3514.47.6.1231')],
      },
      {
        id: 'inner-crowd', grade: 'supported', tool: 'interval',
        claim: 'The average of two of your own estimates beats your first estimate.',
        evidence: 'The "crowd within" (Vul & Pashler 2008). Dialectical bootstrapping: make a second estimate assuming the first was wrong, then average the two (Herzog & Hertwig 2009). The gain is roughly half of what averaging with another person gives.',
        counter: 'The second estimate on its own is not better; the gain only appears in the average. How much the "assume you were wrong" instruction adds beyond plain repetition is disputed (Herzog & Hertwig 2013, replying to White & Antonakis).',
        forYou: 'For fair-value or earnings estimates, make two from different angles and average them.',
        sources: [src('Vul & Pashler (2008), Psychological Science 19'), src('Herzog & Hertwig (2009), Psychological Science 20', 'https://pure.mpg.de/pubman/item/item_2504710_7/component/file_2520393/SH_Wisdom_2009.pdf'), src('Herzog & Hertwig (2013), reply to White & Antonakis', 'https://pure.mpg.de/pubman/item/item_2097272_10/component/file_3565967/Herzog_The_2013_VerlPDF_final_LS.pdf')],
      },
    ],
  },
  {
    id: 'markets',
    title: 'What it means in markets',
    items: [
      {
        id: 'trading-volume', grade: 'robust', tool: 'journal',
        claim: 'The investors who trade most earn the least.',
        evidence: 'Among 66,465 US discount-broker households in 1991–96, the 20% who traded most earned 11.4% a year net while the market returned 17.9% (Barber & Odean 2000). Men traded 45% more than women and cut their net returns by 2.65 points a year, against 1.72 for women (Barber & Odean 2001).',
        counter: 'Bonaparte & Cooper argue that gross returns were similar across households, so costs did the damage and the "overconfidence" reading is open to debate. The sample is one 1990s discount broker.',
        forYou: 'Misplaced confidence shows up first as turnover. Log your trades as forecasts and the cost becomes visible.',
        sources: [src('Barber & Odean (2000), Journal of Finance 55', 'https://faculty.haas.berkeley.edu/odean/papers/returns/Returns.html'), src('Barber & Odean (2001), Quarterly Journal of Economics 116')],
      },
      {
        id: 'better-than-average', grade: 'supported', tool: 'report',
        claim: 'The overconfidence that drives trading is "better than average", not miscalibration.',
        evidence: 'Glaser & Weber (2007) surveyed about 3,000 online-broker clients and matched trading records for 215. Those who rated their skill above average (without above-average past performance) traded more. Interval miscalibration was unrelated to trading volume.',
        counter: 'One sample, one broker, self-reported placement. But it undercuts a common assumption in finance models: that calibration scores capture the kind of overconfidence that matters.',
        forYou: 'Getting calibrated on quiz questions will not fix a belief that you beat the market. Only a scored record against a benchmark tests that belief.',
        sources: [src('Glaser & Weber (2007), Geneva Risk and Insurance Review 32', 'https://doi.org/10.1007/s10713-007-0003-3')],
      },
      {
        id: 'day-trading', grade: 'robust', tool: 'report',
        claim: 'Almost nobody who keeps day trading makes a living, and they do not learn.',
        evidence: 'Everyone who began day trading Brazilian equity futures in 2013–15: of those who persisted for more than 300 days, 97% lost money, 1.1% earned more than the minimum wage and 0.5% more than a bank teller\'s starting salary, with no evidence of learning (Chague, De-Losso & Giovannetti 2019). In Taiwan, fewer than 1% of day traders were predictably profitable net of fees (Barber, Lee, Liu & Odean 2014).',
        counter: 'These are day traders in futures and retail-heavy markets; swing and catalyst traders are not covered directly. The "no learning" result is the metacognitive core: feedback alone did not correct their confidence.',
        forYou: 'Carrying on despite losses is itself a monitoring failure. The Report says so plainly when your record shows no evidence of skill.',
        sources: [src('Chague, De-Losso & Giovannetti (2019), "Day Trading for a Living?"', 'https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3423101'), src('Barber, Lee, Liu & Odean (2014), Journal of Financial Markets 18')],
      },
      {
        id: 'disposition', grade: 'robust', tool: 'journal',
        claim: 'Investors sell winners too early and hold losers too long.',
        evidence: 'Odean (1998): individual investors realised gains about 1.5 times as readily as losses, and the pattern survived controls for tax motives and rebalancing.',
        counter: 'Some selling of winners is rational rebalancing, and in some years tax selling of losers dominates (December). Neither explains the effect away.',
        forYou: 'Selling decisions anchored to your entry price are a control failure: the entry price says nothing about tomorrow. At each review, log a fresh forecast instead of reacting to your P&L.',
        sources: [src('Odean (1998), Journal of Finance 53')],
      },
      {
        id: 'kelly-cost', grade: 'math', tool: 'report',
        claim: 'A small overestimate of your hit rate wipes out the growth from a real edge.',
        evidence: 'Even-odds bet, true win rate 55%: Kelly stakes 10% and grows +0.50% per bet. Believe 60% and you stake 20% (2× Kelly): growth is −0.01% per bet. Believe 65% and you stake 30%: −1.6% per bet (Kelly 1956). It is the same arithmetic as the compounding model on the upbeat-hamilton branch: past 2× Kelly the account shrinks despite a positive expectancy.',
        counter: 'Real traders do not bet full Kelly and outcomes are not binary. That softens the numbers but not the direction: an overestimated edge always leads to oversizing.',
        forYou: 'Calibration is not a soft skill. Its error goes straight into position size, so feed your measured hit rate, not the one you feel, into any sizing rule.',
        sources: [src('Kelly (1956), Bell System Technical Journal 35')],
      },
      {
        id: 'sample-size', grade: 'math', tool: 'report',
        claim: 'You cannot learn your edge from a handful of trades.',
        evidence: 'To show that a 55% directional hit rate beats 50% (one-sided α = 0.05, 80% power) takes about 617 independent calls. A 60% hit rate takes about 153; a 52% hit rate takes about 3,863.',
        counter: 'Calls on correlated names in the same week are not independent, so the real requirement is higher. Probability forecasts scored with Brier carry more information per call than plain hit-or-miss, which helps somewhat.',
        forYou: 'Twenty winning trades in a bull market is not a track record. The Report shows how many calls your apparent edge would need.',
        sources: [src('Normal approximation to the one-sided binomial test; computed by lib/metacog.js callsNeeded()')],
      },
    ],
  },
  {
    id: 'training',
    title: 'Training: what works, how much, and how far it transfers',
    items: [
      {
        id: 'feedback-training', grade: 'supported', tool: 'interval',
        claim: 'Feedback on probability judgments improves calibration, mostly straight away and mostly on similar tasks.',
        evidence: 'Lichtenstein & Fischhoff (1980): 11 sessions of 200 items each, with calibration feedback after every session. Nearly all the improvement came after the first session; it carried over to similar tasks but not to dissimilar ones.',
        counter: 'Small samples and general-knowledge items. Transfer to professional judgment is assumed, not shown.',
        forYou: 'One serious session buys most of the calibration gain. After that, practise in your own domain to keep it, which is why the drills are built from your own watchlist.',
        sources: [src('Lichtenstein & Fischhoff (1980), Organizational Behavior and Human Performance 26', 'https://doi.org/10.1016/0030-5073(80)90052-5')],
      },
      {
        id: 'gjp', grade: 'supported', tool: 'journal',
        claim: 'Short training in probabilistic reasoning makes forecasters measurably more accurate.',
        evidence: 'Good Judgment Project: a module of under an hour (base rates, averaging, updating, avoiding known biases) improved Brier scores by 6–11% over controls, consistently across four tournament years (Chang et al. 2016). Training, teaming and tracking the best forecasters all helped (Mellers et al. 2014).',
        counter: 'These were geopolitical questions with crisp resolution, scored against peers. Nobody has shown the same effect for stock picking, where the price already aggregates everyone else\'s forecasts.',
        forYou: 'Worth doing, and the Learn tab is that kind of material. But expect gains of a few percent in your scores, not a new edge.',
        sources: [src('Chang, Chen, Mellers & Tetlock (2016), Judgment and Decision Making 11', 'https://ideas.repec.org/a/cup/judgdm/v11y2016i5p509-526_8.html'), src('Mellers et al. (2014), Psychological Science 25')],
      },
      {
        id: 'elicitation', grade: 'supported', tool: 'interval',
        claim: 'The way you ask for an interval changes how overprecise it is.',
        evidence: 'Asking for the low and high bounds as two separate judgments modestly reduces overprecision compared with asking for one interval (Soll & Klayman 2004). Assigning probabilities to every bin of the full range (SPIES) reduces it more, and also widens later conventional intervals (Haran, Moore & Morewedge 2010).',
        counter: 'People are still not fully calibrated afterwards. Overprecision has been called particularly resistant to debiasing.',
        forYou: 'The interval drill asks for the too-low bound and the too-high bound separately, each framed as its own probability, never as one range.',
        sources: [src('Soll & Klayman (2004), JEP: Learning, Memory, and Cognition 30', 'https://doi.org/10.1037/0278-7393.30.2.299'), src('Haran, Moore & Morewedge (2010), Judgment and Decision Making 5', 'https://ideas.repec.org/a/cup/judgdm/v5y2010i7p467-476_1.html')],
      },
      {
        id: 'debias-transfer', grade: 'supported', tool: null,
        claim: 'A one-off debiasing game can change a real decision weeks later.',
        evidence: '290 graduate students: those trained with a debiasing game before an unannounced business case were 29% less likely to choose the inferior, hypothesis-confirming solution (Sellier, Scopelliti & Morewedge 2019).',
        counter: 'It is one field experiment, and the authors themselves call for replication in other domains.',
        forYou: 'Encouraging, not settled. Treat any app that claims to "fix your biases" as unproven, including this one.',
        sources: [src('Sellier, Scopelliti & Morewedge (2019), Psychological Science 30', 'https://journals.sagepub.com/doi/10.1177/0956797619861429')],
      },
      {
        id: 'meta-transfer', grade: 'contested', tool: 'interval',
        claim: 'Training metacognition in one domain improves it in others.',
        evidence: 'Carpenter et al. (2019): eight sessions of feedback on confidence improved metacognitive calibration, and the gain carried over to an untrained memory task.',
        counter: 'A preregistered replication that removed two confounds (an unrewarded first session, and a reward scheme that did not match the instructions) found moderate evidence of no training effect (Rouy et al. 2022). Broad "brain training" shows little far transfer (Simons et al. 2016).',
        forYou: 'Do not expect a generic metacognition app to improve your trading judgment. Train on the judgments you actually make. That is why the drills use your watchlist and the journal uses your real calls.',
        sources: [src('Carpenter et al. (2019), Journal of Experimental Psychology: General 148', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6390881/'), src('Rouy et al. (2022), Journal of Experimental Psychology: General 151', 'https://hal.archives-ouvertes.fr/hal-03581013'), src('Simons et al. (2016), Psychological Science in the Public Interest 17', 'https://doi.org/10.1177/1529100616661983')],
      },
      {
        id: 'domain-general', grade: 'mixed', tool: 'report',
        claim: 'Your metacognition is partly general and partly specific to each domain.',
        evidence: 'Average confidence (bias) correlates well across tasks. Metacognitive sensitivity correlates more weakly, with some shared component (Mazancieux et al. 2020). A 2025 confirmatory study is reported to find up to about 15–20% shared variance (Lund et al.; read in summary only).',
        counter: 'Cross-domain correlations in sensitivity can be produced by differences in task performance rather than by metacognition itself, and earlier studies did not always control for that.',
        forYou: 'Your trivia calibration says little about your market calibration. The Report keeps the two question banks separate so you can see whether they differ.',
        sources: [src('Mazancieux, Fleming, Souchay & Moulin (2020), Journal of Experimental Psychology: General 149', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7397761/'), src('Lund et al. (2025), confirmatory study, as summarised')],
      },
    ],
  },
  {
    id: 'myths',
    title: 'Contested, overclaimed, or myth',
    items: [
      {
        id: 'dunning-kruger', grade: 'contested', tool: null,
        claim: '"The incompetent are the most confident" (Dunning–Kruger, as it is usually told).',
        evidence: 'In Kruger & Dunning\'s (1999) own figures, self-estimates still rise with actual skill. The low scorers did not think they beat the high scorers; everyone\'s estimates were squeezed toward "above average".',
        counter: 'Much of the pattern follows from regression to the mean plus a general better-than-average bias (Gignac & Zajenkowski 2020). A large representative-sample replication found a real but smaller effect (Dunkel, Nedelec & van der Linden 2023).',
        forYou: 'Do not use it to dismiss other traders, and do not assume knowing its name exempts you.',
        sources: [src('Kruger & Dunning (1999), Journal of Personality and Social Psychology 77', 'https://doi.org/10.1037/0022-3514.77.6.1121'), src('Gignac & Zajenkowski (2020), Intelligence 80', 'https://ideas.repec.org/a/eee/intell/v80y2020ics0160289620300271.html'), src('Dunkel, Nedelec & van der Linden (2023), Intelligence')],
      },
      {
        id: 'experience', grade: 'myth', tool: 'journal',
        claim: 'Experience makes you calibrated.',
        evidence: 'Only when the feedback is fast and clear (Kahneman & Klein 2009). Brazilian day traders showed no learning over 300+ days of feedback (Chague et al. 2019).',
        counter: 'Weather forecasters and bridge players do learn, because their feedback is clean, frequent and scored.',
        forYou: 'Screen time is not training. Scored, recorded forecasts are.',
        sources: [src('Kahneman & Klein (2009), American Psychologist 64', 'https://doi.org/10.1037/a0016755'), src('Chague, De-Losso & Giovannetti (2019)', 'https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3423101')],
      },
      {
        id: 'calibrated-means-skilled', grade: 'myth', tool: 'report',
        claim: 'A good calibration curve means you have edge.',
        evidence: 'A forecaster who always says the base rate is perfectly calibrated and has no skill at all (see "Calibration and discrimination are different skills").',
        counter: 'Calibration does matter for sizing (see the Kelly item). It is necessary, not sufficient.',
        forYou: 'Judge yourself on discrimination (AUC) and on Brier score against a naive benchmark, not on the shape of the curve.',
        sources: [src('Murphy (1973), Journal of Applied Meteorology 12')],
      },
      {
        id: 'confidence-useless', grade: 'myth', tool: 'report',
        claim: 'Confidence is useless, so ignore it.',
        evidence: 'Under good conditions confidence is highly diagnostic. Initial eyewitness confidence under "pristine" lineup procedures strongly predicts accuracy (Wixted & Wells 2017), and intelligence analysts\' probabilities discriminated very well (Mandel & Barnes 2014).',
        counter: 'Under poor conditions (contaminated memory, absent feedback) the link breaks down.',
        forYou: 'The question is not whether confidence works but whether yours works on this kind of call. That is measurable: AUC with a confidence interval.',
        sources: [src('Wixted & Wells (2017), Psychological Science in the Public Interest 18', 'https://doi.org/10.1177/1529100616686966'), src('Mandel & Barnes (2014), PNAS 111', 'https://www.stat.berkeley.edu/~aldous/157/Papers/mandel-barnes.pdf')],
      },
      {
        id: 'premortem-30', grade: 'unverified', tool: 'journal',
        claim: '"Pre-mortems improve your ability to identify the reasons for outcomes by 30%."',
        evidence: 'The figure is attributed to Mitchell, Russo & Pennington (1989) by way of Klein\'s 2007 Harvard Business Review article and popular books. The original paper\'s abstract reports that imagining an outcome as certain produced longer explanations with more episodic reasons. The 30% could not be traced to its data.',
        counter: 'The pre-mortem may still be useful, not because of the 30% but because it is a structured way of listing contradicting reasons, which does have evidence behind it (Koriat et al. 1980).',
        forYou: 'The journal\'s pre-mortem field is there because of the consider-the-opposite evidence, not because of the number.',
        sources: [src('Mitchell, Russo & Pennington (1989), Journal of Behavioral Decision Making 2', 'https://doi.org/10.1002/bdm.3960020103')],
      },
      {
        id: 'knowing-biases', grade: 'myth', tool: null,
        claim: 'Knowing about biases protects you from them.',
        evidence: 'People see biases far more readily in others than in themselves (the bias blind spot; Pronin, Lin & Ross 2002), and higher cognitive ability does not shrink the blind spot (West, Meserve & Stanovich 2012).',
        counter: 'Targeted training with feedback can reduce particular biases (see the debiasing game). It takes knowledge plus practice, not knowledge alone.',
        forYou: 'Reading this list changes nothing measurable. Scored practice might.',
        sources: [src('Pronin, Lin & Ross (2002), Personality and Social Psychology Bulletin 28'), src('West, Meserve & Stanovich (2012), Journal of Personality and Social Psychology 103')],
      },
    ],
  },
];

const INTRO = [
  'Metacognition is knowing how good your own judgments are and acting on that knowledge. For a trader it comes down to two questions: when you feel 70% sure, are you right 70% of the time? And does your confidence rise on the calls that turn out right? The evidence below is graded by how well it holds up, and every item names what cuts against it.',
  'The Cadence Desk already applies this discipline to facts: it writes null instead of guessing, keeps source conflicts verbatim, dates every catalyst, and computes "quiet" from the diff rather than asserting it. None of that covers your judgments. The desk forbids opinions by design, so your probabilities currently live nowhere: undated, unscored, and editable in memory. The Lab fills that gap, and it never writes to the desk\'s data.',
];

const LIMITS = [
  'Most of the evidence comes from lab tasks using general-knowledge items, memory or perception. Transfer to trading is assumed far more often than it is shown.',
  'Several figures were checked against abstracts and summaries rather than full texts. Those items say so, and the sources are linked so you can check them.',
  'The trading studies are mostly of retail investors and day traders. They describe base rates for people like you, not a verdict on you. Your own record is the verdict.',
];

const LOOP = [
  'First session: at least 40 drill items in one sitting. Lichtenstein & Fischhoff found that nearly all calibration gains came after the first feedback session.',
  'Weekly: 10–20 drill items from your own watchlist, at mixed confidence levels.',
  'Every trade idea becomes a journal forecast: a probability, a resolve-by date, a rule that decides it, and a pre-mortem. If you cannot write the rule, you do not have a thesis.',
  'Monthly: read the Report and let it change your behaviour. If, after 50 or more forecasts, the AUC interval still includes 0.5, stop sizing by conviction.',
];

module.exports = { GRADES: GRADES, TOOLS: TOOLS, SECTIONS: SECTIONS, INTRO: INTRO, LIMITS: LIMITS, LOOP: LOOP, CHECKED: '2026-11-28' };
