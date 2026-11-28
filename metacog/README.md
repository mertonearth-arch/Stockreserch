# Metacognition Lab

Training for one question: when you feel 80% sure, are you right 80% of the time,
and does your confidence rise on the calls that turn out right?

- **What we know:** [`WHAT-WE-KNOW.md`](WHAT-WE-KNOW.md) has 32 findings, each graded by
  strength of evidence, with a counterexample, what it means for a trader, and which
  tool trains it. It is generated from [`knowledge.js`](knowledge.js); edit that file.
- **The tools:** the Lab page, published privately at
  https://claude.ai/artifact/Nu2BdsZ4BusH4ynz8LR1sq (built to `metacog/lab.html`).

The Lab reads the Cadence Desk's `data/*.json` and never writes to it. The desk records
facts with no opinions (RUNBOOK rule 1); the Lab records your judgments. They stay apart.

## The tools

| Tool | Trains | How it works |
|---|---|---|
| **Range drill** | Overprecision, the most robust form of overconfidence | Low and high bounds asked for separately at 50/80/90% ("only a 10% chance it's below"), with an optional best guess and an optional second guess (the inner crowd). Feedback shows the answer against your range on the item's own scale. |
| **Two-choice drill** | Calibration and sensitivity | Random pairs ("which is larger", "which happened first") with confidence 50–99%. Random pairing gives a natural mix of easy and hard items, not one hand-picked to trick you. |
| **Forecast journal** | Hindsight bias, outcome bias, consider-the-opposite | Every forecast needs a resolve-by date, a rule that settles it and a pre-mortem. It locks 15 minutes after logging: after that you can resolve or void it, never edit or delete it. Optional "because" field; when a correct call resolves, you are asked whether it happened for that reason. |
| **Report** | Knowing whether your confidence carries information | Brier score with Murphy's split, log score in bits, discrimination (AUC) with confidence intervals, reliability diagrams with Wilson intervals, watchlist against history, right-for-the-right-reason rate, and a Kelly calculator showing what miscalibration costs. Verdicts refuse to judge under 20 resolved forecasts. |

Question banks:

- **Your watchlist:** desk facts that pass provenance checks. Only 122 of 520 field slots
  (23%) qualify: a fact needs a value, a date and a source, no conflict on file naming its
  field, and no caveat note. No trailing P/E survives, and half of the prices (33 of 65)
  have a source conflict on file. Run `node bin/metacog.js bank` to see why each field is rejected.
- **Market history:** 78 stable reference items in [`general-items.json`](general-items.json),
  59 of them years usable for "which came first". These values come from standard references
  as known when the bank was written; they were not each looked up. Fix any error there.

## Command line

```
node bin/metacog.js build                  # rebuild metacog/lab.html and WHAT-WE-KNOW.md
node bin/metacog.js bank                   # audit which desk facts qualify as answer keys
node bin/metacog.js score <export.json>    # the Report, from a JSON export or a folder of per-document files
node bin/metacog.js power 0.55 0.6         # independent calls needed to show a hit rate beats 50%
node bin/metacog.js kelly --stated 0.6 --true 0.55 --odds 1
node lib/metacog.test.js                   # engine tests
```

The scoring engine (`lib/metacog.js`) is pure and shared: the page inlines it and the CLI
requires it, so the two always compute the same numbers.

**Asking Claude to score your journal:** a Claude session can read your record as you with
ArtifactData on the Lab's URL, from collections `data/users/me/lab/forecasts` and
`data/users/me/lab/sessions` (with `out_dir`), then run `node bin/metacog.js score <that folder>`.

## Rebuilding and republishing

1. `node bin/metacog.js build`
2. Publish `metacog/lab.html` to the Lab URL in `ARTIFACT.md`. Omit `capabilities` so the
   stored `db`, `user` and `downloads` declaration carries forward.

The desk bank is a snapshot taken at build time. Rebuild after a few PM passes to refresh it.

## Limits

- Your record lives in your account's private `data/users/<id>/lab/` subtree of the page's
  database. The platform keeps it from other viewers, the artifact owner included. The
  15-minute lock is enforced by the page only: it is an honest default, not tamper-proofing.
- Drills only train calibration on the kinds of questions they ask. Transfer to trading
  judgment is assumed, not shown (see "contested" in the list). The journal is the tool that
  measures the judgments you actually trade on.
- A good calibration curve is not edge. A forecaster who always says the base rate is
  perfectly calibrated and useless. Judge yourself on discrimination and on Brier score
  against always saying 50%.
