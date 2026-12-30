# Git workflow

Jira: [IP-15](https://brunosapedro123.atlassian.net/browse/IP-15) · Confluence: *3. Process > 3.1 Git workflow and Definition of Done*

The course evaluates Git and GitHub through descriptive commits and teamwork. These rules apply to
every member from the first code task (IP-17) until the final delivery.

## 1. Branches

| Branch | Purpose | Who writes to it |
| --- | --- | --- |
| `main` | Deliveries only. Every merge to `main` is a version we can present. | Pull request from `test`, never a direct push |
| `test` | QA environment. Receives pull requests from `dev` only. | Pull request from `dev`; branch protection pending |
| `dev` | Integration. All finished work lands here first. | Pull requests from `feature/*` and `fix/*` |
| `feature/IP-<n>-<slug>` | One branch per Jira task. | The task owner |
| `fix/IP-<n>-<slug>` | A bug found after the task was merged. | Whoever fixes it |

Rules:

- Always branch from an up-to-date `dev`. Never branch from another feature branch.
- `<n>` is the Jira key number and `<slug>` is 2 to 4 lowercase words joined by `-`.
- One Jira task, one branch, one pull request. If a task needs two pull requests, both branch
  names start with the same key (for example `feature/IP-31-schemas` and `feature/IP-31-forms`).
- `main` and `dev` are protected: pull request + 1 approval + green CI (set up in IP-17).
- Delete the branch after the merge.

Examples:

```text
feature/IP-10-architecture
feature/IP-15-git-workflow
feature/IP-29-layout-design-system
fix/IP-31-movement-quantity-validation
```

## 2. Daily flow

```bash
# 1. Start a task (move it to "In progress" in Jira first)
git switch dev
git pull
git switch -c feature/IP-<n>-<slug>

# 2. Work in small commits
git add <files>
git commit -m "feat(products): IP-<n> add product list"

# 3. Before opening the PR, bring the latest dev into your branch
git fetch origin
git rebase origin/dev        # or: git merge origin/dev
git push -u origin feature/IP-<n>-<slug>

# 4. Open a PR to dev, fill the template, ask for 1 reviewer
#    and move the Jira task to "Review"
```

After the merge: delete the branch, move the Jira task to **Done** and update its Confluence page.

## 3. Commit messages (Conventional Commits + Jira key)

Format:

```text
<type>(<scope>): IP-<n> <short description in imperative mood>
```

- **type**: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `style`, `revert`.
- **scope** (optional): the area that changes, for example `products`, `movements`, `auth`, `ui`,
  `api`, `db`, `realtime`, `grpc`, `soap`, `architecture`, `design`, `process`.
- **IP-<n>**: the Jira key is required in every commit. It links the commit to the task in Jira.
- **description**: English, imperative ("add", "fix", "remove"), lowercase, no final period,
  72 characters or less for the whole header.
- Body (optional): what changed and why, wrapped at 72 characters.

Good examples (taken from the Jira tasks):

```text
docs(process): IP-15 add git workflow and templates
docs(architecture): IP-10 add C4 diagrams and rendering map
chore: IP-17 scaffold Next.js app with Prisma, Docker and CI
feat(forms): IP-31 add product and movement forms with RHF and Zod
feat(realtime): IP-39 add Socket.IO low stock alerts
fix(movements): IP-31 reject negative quantities on the server
```

Bad examples:

```text
changes            # no type, no key, says nothing
fix bug            # which bug? no key
IP-31 forms        # no type
feat: Added forms. # no key, past tense, final period
```

## 4. Pull requests

- Target branch: `dev` for feature and fix PRs. Delivery PRs go from `dev` to `test` (QA) and
  from `test` to `main` (Prod).
- Title: same format as a commit, for example `feat(forms): IP-31 add product and movement forms`.
- Fill every section of [`.github/pull_request_template.md`](../../.github/pull_request_template.md).
- At least **1 approval** from a teammate who did not write the code. The reviewer is the one named
  in the Jira task checklist ("PR revisado por ...").
- CI must be green before the merge.
- Merge feature/fix PRs to `dev` with **Squash and merge** so `dev` keeps one clear commit per
  task. The squash commit message follows section 3.
- Merge `dev` → `test` and `test` → `main` PRs with a **merge commit** (not squash), so the
  long-lived branches do not diverge.
- The author merges after the approval; the reviewer does not merge someone else's PR.

## 5. Issues

GitHub issues are only for bugs and small improvements found during review or testing.
Planned work lives in Jira. Use the templates in `.github/ISSUE_TEMPLATE/` and, when the issue
belongs to a Jira task, write its key in the title.

## 6. What never goes into Git

- `.env` files, passwords, tokens or API keys (only `.env.example` with fake values).
- `node_modules/`, `.next/`, build output, database dumps or personal IDE settings.

## 7. Jira, Confluence and GitHub together

1. Each Jira task points to its Confluence page; the page is the result of the task.
2. When you start a task, move it to **In progress** and create its branch.
3. When you open the PR, move the task to **Review** and set its Confluence page to *IN REVIEW*.
4. After the merge, the task moves to **Done**, the page to *DONE*, and you add a short comment in
   Jira with what was done and the PR link.
