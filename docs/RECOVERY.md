# Workspace interruption and recovery

On 2 December 2026 the execution environment disconnected during upload of immutable Git objects. The tool runtime was replaced and its in-memory upload manifest was lost. The release branch had not been moved, no implementation commit existed, and production had not been changed.

Remote reads after the interruption confirmed `main`, `checkpoint/pre-rylix-2026-12-02`, and `redesign/rylix-afterimage` still at `572fd1c331850920efe3ecdec147e277f1d4213a`. The separate branch `redesign/afterimage-2026-12-02` remained at `6a90edca5e736d5c463f6adfa4f9c9376dc16481`. Its READY preview, `dpl_4AeRyAuCfKkVi2Haa7iytzHYfhgj`, is independent work and is preserved.

The original iris blob survived. Source reviewers retained substantial authored files and audit snapshots. The replacement tree reconstructs those files through the GitHub API; the stylesheet and drawing generator require fresh visual review. It is not represented as byte-identical recovery.

Before the interruption, the local implementation had passed 6 content tests, 19 browser tests, and five axe scans. Those results do not certify this reconstructed tree. The cloud workflow runs new checks and creates new screenshots, a recording, and machine-readable results. The initial local screenshots/video remain inaccessible unless that original workspace reconnects.

No inaccessible local-only work has been overwritten. The old implementation, history, independent branch, and existing Vercel deployments are retained. The remote release workflow uses expected-head checks and never force-pushes.
