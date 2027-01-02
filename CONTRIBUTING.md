# Contributing

Bug reports and small pull requests are welcome.

## Run it

Plain HTML, CSS and ES modules: no framework, no build step, no packages to install.

```bash
npm start   # needs Python; opens on http://localhost:8000
npm test    # needs Node 22 or newer
```

## Good first contributions

- **A grammar rule** in `src/analyzers/grammar.js`. Each rule needs one sentence it must flag and
  one correct sentence it must leave alone, both in `tools/validate.mjs`. We prefer missing an
  error to marking correct English as wrong.
- **A scoring case** in `tools/calibration.mjs`: an answer the offline estimate scores too high or
  too low. Use text you wrote or may share, with no personal details.
- **A translation fix** in `content/i18n/`.
- **An accessibility or browser bug**, with the browser and the steps.

## Pull requests

1. Keep one change per pull request and say what a learner will see differently.
2. Run `npm test`.
3. If you changed `src/`, `content/` or `styles/`, run `npm run stamp`, which updates the version
   in file addresses so browsers load the new files.

Please do not send questions copied from ETS or any other publisher.

Found a security problem? Write to hello@6climb.com instead of opening an issue.
