# Workspace interruption and recovery

The workspace disconnected during transfer of immutable Git objects on 2 December 2026. Main and the pre-redesign checkpoint remained at `572fd1c331850920efe3ecdec147e277f1d4213a`; no production deployment changed.

A provisional reconstruction was pushed as `060f490b9755429f268e9da96ae9e4d715354da0`. Its cloud run [46847031340](https://github.com/Rakshak-D/portfolio/actions/runs/46847031340) stopped at dependency-cache setup because that provisional tree lacked a lockfile. It ran no application tests and was never deployed.

The original workspace reconnected with the complete reviewed source, dependency lock, drawing generator, artwork and evidence intact. Its 54 exact staged text files were persisted as Git tree `d53aedcb7a55ab4126cff261259557a63b0fef9f`. The release restores that original application; it does not use the provisional stylesheet or reconstructed drawing generator. The original iris is Git blob `9844d52d650d3db885cd7afbf1e2713e4067ba7d`.

The connection dropped again before all large evidence files had transferred. Application source, dependencies and essential artwork were already durable on GitHub. A scoped cloud workflow therefore regenerates the screenshots, motion samples, recording and study captures from the original implementation, checks them, and commits them directly. The regular read-only CI also verifies the branch. Temporary capture workflow configuration is removed before final integration.

The provisional commit remains in history; no force-push is used. The old checkpoint and independently observed redesign/artwork branches are preserved. No inaccessible local-only work is overwritten. Fresh evidence and hosted release details are recorded separately.
