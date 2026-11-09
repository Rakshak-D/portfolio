# M8F-A Remote Branch Inventory and Consolidation Proposal

## Observation boundary

Remote heads below were fetched and inspected before M8F-A was committed. The common comparison point is the approved M8E-A commit e4b9decd791a2c9644badf8d7b4637e3ae94a980. The new feat/m8f-a-product-experience branch was created locally from that exact SHA and was not present in this 22-branch remote inventory.

The local checkout is on feat/m8f-a-product-experience. The only other listed worktree is the detached M7D source worktree at bf5a197172324d836368d0a71676aaccc20772af. No older feature branch is checked out in a local worktree.

For every existing remote head below, ancestry and unique-commit counts were checked against M8E-A: all are ancestors, and each has zero commits outside the M8E-A history. Thus, no branch head contains unintegrated commits unique to that branch relative to the candidate.

## All 22 remote branches at the audit point

| Remote branch | Exact SHA | Ancestor of M8E-A | Unique commits outside M8E-A | Checked out in a worktree | PR/tag/release/deployment reference | Branch-specific automation | Recommendation |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| dev/portfolio | c4208d8473a3ee86f1652a4ad1fe8e87ec35ac58 | Yes | 0 | No | None observed | None; CI runs for any push | Keep as the one active development branch after consolidation. |
| feat/m1-visual-proofs | 97fe6f9b8b36c89aea5418b7b57683557de36037 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; proof remains in Git history. |
| feat/m2a-art-direction | c9150a6f27ab7fb978c3242a9f89a44fb09c863c | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; proof remains in Git history. |
| feat/m3a-homepage | ff76d821ac468a78b380f2d364c35351141cb205 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; proof remains in Git history. |
| feat/m4a-evidence-work | 1e98f6fcadb67487eb4ebe7815db189dedac5652 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; evidence remains in Git history. |
| feat/m4b-spatial-work | 2b689684218ead20997cea34694e47fff81a3450 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; evidence remains in Git history. |
| feat/m5a-seo-case-study | 689c15b6f298b3c085c4a75dc377d5d82aadb91b | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; case-study history remains. |
| feat/m5b-rag-case-study | 37179554d34ea30502a74836adaaf0fa70e82fea | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; case-study history remains. |
| feat/m5c-sentinel-case-study | c4f3ec387b96032799334377847da486347069be | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; case-study history remains. |
| feat/m6a-personal-sections | 5c1c692c80d84043e9e1ede74bcf0e0f982e787f | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; milestone history remains. |
| feat/m7a-quality-audit | 790769e9f08d426eee7f5b78a97ed5166b718463 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; audit report remains. |
| feat/m7b-release-candidate | 857840834f8a47e11bbf09dec3bd5b1e5669a831 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; source-cleanup history remains. |
| feat/m7c-final-verification | bf5a197172324d836368d0a71676aaccc20772af | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; verification history remains. |
| feat/m7d-hosted-preview | 1d12b20297ba665b71c3206a79c02bc434f711e4 | Yes | 0 | No | No GitHub deployment; old protected Vercel preview is CLI-created | None; CI runs for any push | Delete after integration; hosting reports/history remain. |
| feat/m7e-release-hardening | 656f3f4385a7cd474ba334b96582f681b4121594 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; release-hardening history remains. |
| feat/m8a-atlas-ink-registration | 71843ebed790c3266ae05ee600f89718d057bf45 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; motion history remains. |
| feat/m8b-framebreak-handoff | c07a30bdd04efe99625d475829ba05458378a7bd | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; motion history remains. |
| feat/m8c-a-professional-content | b7bec323e18643d7d05787e0da6cf9a48273898a | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; content decisions remain in history. |
| feat/m8d-a-accessibility-hardening | 28a4233a02496f7a11b4dfbb112e2ad867375ef2 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; accessibility evidence remains. |
| feat/m8d-b-contrast-and-accessibility | 05487e43dfeb100f4276d4dc351b35479ee671c0 | Yes | 0 | No | None observed | None; CI runs for any push | Delete after integration; contrast evidence remains. |
| feat/m8e-a-editorial-scroll-handoff | e4b9decd791a2c9644badf8d7b4637e3ae94a980 | Yes | 0 | No | None observed | None; CI runs for any push | Retain until M8F review is complete; then delete after integration. |
| main | c4208d8473a3ee86f1652a4ad1fe8e87ec35ac58 | Yes | 0 | No | None observed | None; CI runs for any push | Keep as canonical integrated source; it is currently 46 commits behind M8E-A. |

The local ref listing also contains origin as a symbolic remote HEAD; it is not a branch and is not counted above. GitHub API independently returned 22 branch refs, zero pull requests, and zero releases. The repository has no tags and no GitHub deployment records. The GitHub Actions workflow runs on every push and pull request without branch filters; this is CI, not deployment. The existing Vercel project was re-read: it has no Git connection, remains not live, and its SSO protection is enabled for All Deployments. Its older CLI-created protected preview is not tied to these branch names.

## Proposed structure

- main: canonical integrated source.
- dev/portfolio: the sole active product-development branch, fast-forwarded to approved main.
- One feature/review branch at a time, removed after accepted integration.
- Minimal tags only for intentionally approved releases.

## Exact, deferred consolidation plan

No branch, main, deployment, alias, or Vercel integration was changed in M8F-A. The following sequence is for a later owner-authorized cleanup after independent M8F code, product, and browser review.

1. Re-fetch origin and confirm feat/m8f-a-product-experience points to the exact reviewed final SHA. Reconfirm main and dev/portfolio have not moved unexpectedly from c4208d8473a3ee86f1652a4ad1fe8e87ec35ac58. Re-read GitHub PRs/tags/releases, worktrees, workflow configuration, and Vercel Git integration/protection.
2. Open a pull request from feat/m8f-a-product-experience to main. Use a normal merge commit, not squash or rebase, so the exact reviewed feature SHA remains an ancestor of main. Before merge, confirm main is still an ancestor of the reviewed feature SHA and resolve any change through a new reviewed commit.
3. After merge, record the resulting main SHA M. Verify the reviewed M8F SHA and all 22 inventoried branch SHAs are ancestors of M, CI passes on M, four production routes remain noindex, and no unapproved production deployment occurred.
4. Fast-forward dev/portfolio to M only if its remote SHA is still c4208d8473a3ee86f1652a4ad1fe8e87ec35ac58 (or is otherwise confirmed to be an ancestor of M with no unique commits). A fast-forward push is expected to trigger CI because the workflow has no branch filter. Reconfirm that Vercel has no Git integration first; do not deploy or change preview protection.
5. Only after those checks, delete the stale milestone refs and the completed review refs by their exact names, preserving main and dev/portfolio:

   git push origin --delete feat/m1-visual-proofs feat/m2a-art-direction feat/m3a-homepage feat/m4a-evidence-work feat/m4b-spatial-work feat/m5a-seo-case-study feat/m5b-rag-case-study feat/m5c-sentinel-case-study feat/m6a-personal-sections feat/m7a-quality-audit feat/m7b-release-candidate feat/m7c-final-verification feat/m7d-hosted-preview feat/m7e-release-hardening feat/m8a-atlas-ink-registration feat/m8b-framebreak-handoff feat/m8c-a-professional-content feat/m8d-a-accessibility-hardening feat/m8d-b-contrast-and-accessibility feat/m8e-a-editorial-scroll-handoff feat/m8f-a-product-experience

The delete command is a proposal only and was not executed. Abort if any named ref moved, gained unique commits, is checked out, is referenced by an open review/deployment, or is protected by repository policy. Branch deletion removes only refs; Git history, merged commits, milestone documentation, and curated evidence remain reachable through main.
