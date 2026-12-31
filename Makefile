.PHONY: precommit

precommit:
	cd site-web && pnpm verify
