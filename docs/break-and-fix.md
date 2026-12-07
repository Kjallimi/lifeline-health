# Break and fix: three safe class exercises

Breaking things on purpose is the fastest way to learn how a pipeline protects you.
Each exercise below is safe: you work on a branch, the pipeline catches the problem,
and nothing broken reaches the live site.

Before you start, make sure:

- The CI/CD workflow has run at least once and is green on `main`.
- Branch protection is on for `main` (see the README section "Protect the main branch").

---

## Exercise 1: break a validation rule and watch CI go red

**Goal:** see a failing test block a pull request.

1. Create a branch:

   ```bash
   git switch -c break/name-validation
   ```

2. Open `backend/src/validation.js` and find this line:

   ```js
   if (fullName.length < 2 || fullName.length > 100) {
   ```

   Change the `2` to `0`, so an empty name is now "valid":

   ```js
   if (fullName.length < 0 || fullName.length > 100) {
   ```

3. Commit and push, then open a pull request into `main`:

   ```bash
   git commit -am "test: allow empty names (on purpose)"
   git push -u origin break/name-validation
   ```

**What you should see**

- The `backend` job turns red. Open it and expand the step "Install, lint, migrate, seed and test".
- Near the bottom of the log:

  ```text
  × lists every missing field when the body is empty
  FAIL  tests/appointments.test.js > POST /api/appointments: validation > lists every missing field when the body is empty
        Tests  1 failed | 30 passed (31)
  ```

- On the pull request page, the merge button is blocked because a required check failed.
- The `deploy` job never runs. Pull requests never deploy.

**Fix it:** change `0` back to `2`, commit and push to the same branch. The checks run again
and turn green. You can now merge (or close the pull request and delete the branch).

**Discussion:** the test described a business rule ("a booking needs a name"). The pipeline
enforced it, so nobody had to remember to check by hand.

---

## Exercise 2: fix a lint error

**Goal:** see that code style and simple mistakes are checked too, not only tests.

1. New branch:

   ```bash
   git switch main && git pull
   git switch -c break/lint
   ```

2. Open `frontend/src/pages/Home.jsx` and add an unused variable as the first line inside
   the `Home` function:

   ```jsx
   export default function Home() {
     const unused = 1;
   ```

3. Run the linter locally first, the same command the pipeline runs:

   ```bash
   cd frontend
   npm run lint
   ```

**What you should see**

```text
src/pages/Home.jsx
  28:9  error  'unused' is assigned a value but never used. Allowed unused vars must match /^[A-Z_]/u  no-unused-vars

✖ 1 problem (1 error, 0 warnings)
```

The command exits with a non-zero code, which is exactly what makes a pipeline step fail.
Push the branch and open a pull request to watch the `frontend` job fail at the lint step.

**Fix it:** delete the line, run `npm run lint` again until it passes, then commit and push.

**Bonus:** add a few extra spaces somewhere in a `.jsx` file. `npm run lint` now fails with a
Prettier warning. Run `npm run format` to fix the formatting automatically.

---

## Exercise 3: use a wrong secret and read the deploy logs

**Goal:** learn to read a failed deploy and find the cause.

1. In GitHub, go to **Settings > Environments > production**.
2. Edit the secret `EC2_USER` and change it from `deployer` to `ubuntu`. Write down the
   real value so you can put it back.
3. Make any small, harmless change on `main` (for example, edit a sentence in the README)
   and push it, or re-run the latest workflow run on `main`.

**What you should see**

- `backend`, `frontend` and `package` pass.
- `deploy` fails at the step "Copy the release to EC2 and run deploy.sh":

  ```text
  ==> Uploading lifeline-20261129-1405-3f2a9c1.tar.gz to ***
  ubuntu@***: Permission denied (publickey).
  Error: Process completed with exit code 255.
  ```

- GitHub hides secret values in logs and shows `***` instead.
- The live site is unchanged. Run the smoke test to prove it:

  ```bash
  python3 scripts/smoke_test.py http://YOUR-ELASTIC-IP
  ```

**Why it failed:** the deploy key was added only for the `deployer` user, so the server
refuses the same key for `ubuntu`. Exit code 255 is how `ssh` says "I could not connect or
log in".

**Fix it:** set `EC2_USER` back to `deployer`, then click **Re-run failed jobs** on the run.
The deploy goes green.

**Variation:** paste only half of the private key into `EC2_SSH_KEY`. The log now starts
with a line about the key itself:

```text
Load key "/home/runner/work/_temp/deploy_key": error in libcrypto
deployer@***: Permission denied (publickey).
```

"Load key ... error" means the key text is damaged, not that the server is wrong. Paste the
whole private key again, including the `-----BEGIN` and `-----END` lines.
