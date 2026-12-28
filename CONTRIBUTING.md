# Contributing

Use a disposable database and fictional records. Never send real alerts or share donor credentials. Report privacy concerns privately using the process in [SECURITY.md](SECURITY.md).

Create a branch for one change. Include the user problem, tests run, a screenshot for interface changes and migration or rollback notes for database changes. Keep the public site separate from the Docker simulator. Document training data, evaluation splits and failure cases for model changes.

Use the [cloud build guide](cloud/README.md) to regenerate the connected site. Run `bash scripts/browser-check.sh` with Chromium installed. The [workflow](.github/workflows/check.yml) lists the isolated Docker tests and release checks. Keep deployment disabled on forks.
