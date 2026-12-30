# Definition of Done (DoD)

Jira: [IP-15](https://brunosapedro123.atlassian.net/browse/IP-15) · Confluence: *3. Process > 3.1 Git workflow and Definition of Done*

A Jira task is **Done** only when every item below is true. The reviewer checks this list before
approving the pull request.

## For every task

1. **Acceptance criteria met:** every item of the task checklist and its "Definition of done" line in Jira is true.
2. **Jira traceability:** the key `IP-<n>` is in the branch name, the PR title and every commit.
3. **Reviewed:** the PR to `dev` has at least 1 approval from the teammate named in the task.
4. **Merged:** the PR is merged into `dev` and the branch is deleted.
5. **Documentation updated:** the files listed in "Entregable" exist, and the task's Confluence page is updated and marked *DONE*.
6. **No secrets:** no `.env`, passwords, tokens or keys in the diff.
7. **Jira closed:** the task is moved to Done with a short comment (what was done + PR link).

## Extra items for code tasks

8. **CI green:** `lint`, `typecheck`, `test` and `build` pass in CI.
9. **Tests:** new logic has at least one Vitest test (or a Playwright test for a full user flow).
10. **Runs locally:** the feature works with `docker compose up` and the steps in the README.
11. **Accessible and responsive:** UI changes have labels, visible focus, and work on mobile and desktop.

## Extra items for documentation and ADR tasks

8. **Readable by the team:** any member can explain the document in the defense.
9. **Diagrams render:** Mermaid diagrams show correctly on GitHub and in Confluence.
10. **ADR status updated:** an ADR moves from *Proposed* to *Accepted* after the sprint retro.

## Not Done

A task is **not** Done if it only works on one computer, is waiting for review, is merged without
approval, or its Confluence page still says *DRAFT* or *IN REVIEW*.
