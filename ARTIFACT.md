# Published artifact

Cadence Desk — the daily dashboard. Redeploy to THIS url every run, never publish fresh.

    https://claude.ai/code/artifact/4f1b117b-f896-41db-a671-41acba48a2bd

Publish call: Artifact tool with `file_path: dashboard.html` AND `url:` set to the link
above. Title stays "Cadence Desk", favicon stays the same.

First published 2026-08-30.

# Metacognition Lab

A separate artifact. It is NOT part of the daily passes: never publish `dashboard.html` here,
and the AM/PM routines never touch it. Rebuild with `node bin/metacog.js build` (template
`lib/metacog.template.html`), then redeploy `metacog/lab.html` to THIS url:

    https://claude.ai/artifact/Nu2BdsZ4BusH4ynz8LR1sq

Capabilities stay `db` + `user` + `downloads`; omit `capabilities` on a redeploy to keep them.
Each viewer's forecasts and drill sessions live in their own private `data/users/<id>/lab/`
subtree. Title stays "Metacognition Lab". First published 2026-11-28. See `metacog/README.md`.
