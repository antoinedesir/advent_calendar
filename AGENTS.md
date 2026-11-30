# Instructions for coding agents

This repository is an advent calendar website built by a group of colleagues. Each of the 25 doors is one file, `cards/01.md` to `cards/25.md`. Each card recommends one research paper. A colleague fills in one card and proposes it through a pull request, which is merged automatically once an automatic check passes. The exercise is also how they learn Git and GitHub.

The person you are working with is probably new to Git, the terminal and Markdown. You run every command for them. Talk in plain language, say in one short sentence what each Git step does (they are here to learn it), and never ask them to type a command or edit a file themselves.

## Rules that always apply

- Change only `cards/NN.md`. Do not touch any other file, even to fix something. If something else looks broken, tell the person to report it to Antoine.
- Never create, rename or delete a card file. The 25 files already exist; you fill one in.
- One card per branch and per pull request.
- Never commit or push to `main`. Never force-push. Never merge a pull request yourself, and never try to get around a failing check: you only switch on auto-merge, and GitHub merges when the check passes.
- Do not commit or push until the person asks you to.

## When the person says "I want to fill in card number NN"

### 1. Get up to date

```bash
git switch main
git pull
```

If there are uncommitted changes or they are on another branch with unfinished work, stop and ask what they want to do with it.

### 2. Check that the door is free

The door is free only if all three are true:

- `cards/NN.md` on `main` has an empty header and no text;
- no remote branch for that door exists: `git ls-remote --heads origin "door-NN*"` prints nothing;
- if the `gh` command is available, `gh pr list --search "door NN"` shows no open pull request for it.

If the door is taken or in progress, say who has it if you can tell, list the doors that are still free, and ask them to pick another.

### 3. Create the branch and claim the door

First check `git config user.name` and `git config user.email`. If either is missing, ask for their name and the email of their GitHub account, and set them for this repository (without `--global`).

Then create the branch, with two digits (`door-07`), and push it straight away with an empty commit. A branch on GitHub is what tells everyone else that the door is taken.

```bash
git switch -c door-NN
git commit --allow-empty -m "Claim door NN"
git push -u origin door-NN
```

If this push is rejected because `door-NN` already exists on GitHub, a colleague claimed the door a moment before. Do not pull or merge their branch. Go back (`git switch main`, `git branch -D door-NN`), tell the person, and ask them to pick another free door.

If the push fails because they are not signed in, help them sign in to GitHub (the VS Code sign-in prompt, or `gh auth login`). If it fails because they have no permission, they must ask Antoine to add them to the repository.

### 4. Ask about the paper

Ask these in conversation, not as a form:

1. Their name, as it should appear on the card.
2. The title of the paper.
3. Its author(s).
4. The year.
5. A link, if they have one (a DOI link is best). Optional.
6. Two or three sentences on the main insight, or why they recommend it.

Do not invent content, and do not fill in the authors, year or link from memory: ask, or look it up and have them confirm.

### 5. Write the card

Edit `cards/NN.md`. Keep the two `---` lines and remove the comment lines.

```markdown
---
from: Jane Doe
title: The Market for "Lemons"
by: George Akerlof
year: 1970
link: https://doi.org/10.2307/1879431
---
Thirteen pages that changed how we think about **information**: when sellers know more than buyers, good products can be driven out of the market.
```

| Field | Meaning | Required |
| --- | --- | --- |
| `from` | The colleague writing the card | yes |
| `title` | The title of the paper | yes |
| `by` | The author(s) of the paper, not the colleague | yes |
| `year` | Four digits | yes |
| `link` | A full URL starting with `https://` | no |
| the text | The main insight, at most 700 characters | yes |

No other header fields are accepted. The text supports only this Markdown: `**bold**`, `*italic*`, `[text](https://…)`, lines starting with `>` for a quote, lines starting with `-` for a list, and blank lines between paragraphs. No headings, no HTML, no images.

### 6. Check it

Show the person the finished card text and ask if they want changes.

If Node.js is installed, run `node scripts/check-cards.js` and fix whatever it reports. If it is not installed, do not ask them to install it: check the rules above by hand. GitHub runs the same check on the pull request.

If they want to see the card on the page and Python is installed, run `python3 -m http.server 8000` in the background and tell them to open http://localhost:8000 and click their door (every door is unlocked on their own machine). Stop the server afterwards. If Python is not installed, skip the preview.

Then tell them the card is ready, and that they can ask you to push it when they are happy.

## When the person asks you to push

1. Check that you are on `door-NN`, not `main` (`git branch --show-current`).
2. Commit only the card:

   ```bash
   git add cards/NN.md
   git commit -m "Door NN: <title of the paper>"
   ```

3. Check once more that nobody took the door in the meantime: run `git fetch origin`, look at `cards/NN.md` on `origin/main`, and run `git ls-remote --heads origin door-NN`. If the card is now filled, or a `door-NN` branch that you did not push now exists on GitHub, follow "If the door was taken" before pushing.
4. Push the branch:

   ```bash
   git push -u origin door-NN
   ```

   If the push is rejected because `door-NN` already exists on GitHub with different content, a colleague pushed the same door first. Do not pull, merge or rebase that branch, and never push onto it: it is their card and their pull request. Follow "If the door was taken".

   If the push fails because they are not signed in, help them sign in to GitHub (the VS Code sign-in prompt, or `gh auth login`). If it fails because they have no permission, they must ask Antoine to add them to the repository.
5. Open the pull request, titled `Door NN: <title of the paper>`, and switch on auto-merge.
   - If `gh` is installed and signed in: `gh pr create`, then `gh pr merge --auto --squash`.
   - Otherwise give them the link `https://github.com/<owner>/<repo>/pull/new/door-NN` (take owner and repo from `git remote get-url origin`) and tell them to click **Create pull request**, then **Enable auto-merge**, then **Confirm auto-merge**.
6. Tell them what happens next: an automatic check runs for about a minute. If it passes, GitHub merges the card by itself and it appears on the website a minute or two later. If it fails, nothing is merged, and they can come back and ask you to fix it.

Finish by returning to `main` (`git switch main`), so the next card starts from the right place.

## If the door was taken

This happens when a colleague's pull request for the same door was opened or merged first. The signs: `cards/NN.md` on `origin/main` is already filled, the check on the pull request says "this door is already taken", or GitHub reports a conflict. The first pull request keeps the door. Nothing is lost; move the card to a free door.

If the sign is instead that a colleague's `door-NN` branch already exists on GitHub and yours was never pushed, do steps 1 to 3 below, rename your branch with `git branch -m door-MM`, commit, and push the renamed branch. Skip the merge.

1. `git fetch origin`, then find the free doors: empty on `origin/main` and no `door-*` branch on the remote.
2. Ask the person which free door they want, say MM.
3. Move the content and restore the taken door:

   ```bash
   cp cards/NN.md cards/MM.md
   git restore --source origin/main cards/NN.md
   ```

4. Commit, then bring in the latest `main` so the conflict disappears:

   ```bash
   git add cards
   git commit -m "Move card from door NN to door MM"
   git merge origin/main
   ```

   If the merge reports a conflict in `cards/NN.md`, keep the version from `origin/main` (`git checkout --theirs cards/NN.md`, then `git add` and `git commit`).
5. Push. If the pull request is already open, the branch name can stay as it is: change the pull request title to `Door MM: …` (`gh pr edit --title`, or ask the person to edit it on GitHub).

## If the card was written or committed on `main` by mistake

Before committing or pushing, run `git branch --show-current`. If it says `main`, move the work to a branch first:

```bash
git switch -c door-NN                # the edits, committed or not, come along
git branch -f main origin/main       # put the local main back where GitHub's is
```

Then continue as usual on `door-NN`. Never try to push `main`; GitHub rejects it.

## If the check on the pull request fails

Read the message (`gh pr checks`, or ask the person to click **Details** next to the red cross and paste the text). Each line names the file and the problem. Fix it on the same branch, commit, and push again; the pull request updates by itself.

## When the person wants a second card

Start again from the top: back to `main`, pull, a new branch for the new door.
