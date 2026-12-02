# Deployment baseline and preservation

Project: `rakshak-portfolio-preview` / `prj_ral3cc2MmTlMxA2aSc4ScfJbdR9L`.
Team: `31rakshak-1370` / `team_bshlk83MUpxCCdXcELx6QhqS`.
Configured verified production domain: https://rakshak-portfolio-preview.vercel.app.

The initial investigation found no successful active production deployment. The project's `live` field was false, all deployments were protected, Astro and Node 24.x were configured, and the portfolio was not listed as a connected Git project. A main-branch merge therefore must not be assumed to trigger deployment; deployment is performed explicitly from a verified commit.

## Existing deployments preserved

- Historical READY preview `dpl_HAcD8QCVk6N5hnFwaxCh42c7wNb5`, https://rakshak-portfolio-preview-r8euec586-31rakshak-1370.vercel.app. It was interactively inspected using an authorized temporary share link. The live version had a large Rakshak D identity and project poster interactions. It predates the main-branch Press Room design and has no verified Git SHA metadata. Preserve it as historical recovery material; do not claim a tested one-click production rollback.
- Failed historical production `dpl_9kyy8yEhYrepYa2qGi4f8Kf5pWfD`, source metadata `bf5a197172324d836368d0a71676aaccc20772af`. It failed because the uploaded source was incomplete and Astro was unavailable. It is not a working rollback.
- Separate concurrent READY preview `dpl_4AeRyAuCfKkVi2Haa7iytzHYfhgj`, https://rakshak-portfolio-preview-2lavsl77u-31rakshak-1370.vercel.app, branch `redesign/afterimage-2026-12-02` at `6a90edca5e736d5c463f6adfa4f9c9376dc16481`. Its source is a distinct 17-file HTML/CSS/JS implementation. Preserve it as independent work, not an obsolete preview created by this release.
- Separate artwork checkpoint `checkpoint/rylix-artwork-2026-12-02` at `9b1f635bb915a8da72e554d6e07227abcaa4090b` contains another workspace's iris and recovery note. It is preserved.

Main, our isolated branch, and the pre-redesign checkpoint were read again after the disconnection and remained at `572fd1c331850920efe3ecdec147e277f1d4213a`. Remote heads are checked again before integration.

## Release and cleanup constraints

Use the existing project and domains. Preserve necessary deployment settings and environment configuration; no secret values were requested. Stage a build from the exact Git commit, inspect it, then promote and verify the public production domain. Scope any protection change to public production while retaining protected previews.

The connected Vercel tools expose deployment creation, inspection, promotion, and cancellation, but no deletion operation for completed deployments. Cancellation does not delete a READY or ERROR deployment. The execution environment's disconnection also removed its interactive browser. No old deployment has been deleted or claimed as deleted. The final release record must state the actual outcome and available cleanup limitations.
