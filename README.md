# Advent Calendar 2026

An advent calendar with 25 doors. Behind each door is a card written by one of us, recommending a paper worth reading.

The calendar is also an exercise. We build it together to practise how people collaborate on a GitHub project: clone, branch, commit, push, pull request, review, merge.

## How it works

- Each door is one file: `cards/01.md` for 1 December, up to `cards/25.md`.
- All 25 files already exist and are empty. You fill in one.
- Nobody changes the shared version (`main`) directly. Your card travels on its own branch and arrives as a pull request.
- A robot checks every pull request. If the check passes, the card is merged automatically.
- Once merged, your card is on the website within a minute or two. The page refreshes by itself.

On the website, a door opens on its day. A dashed door marked "free" has no card yet.

## Add your card

You do this by talking to the coding agent in VS Code (Claude Code or Codex). The agent runs every command for you. The file [AGENTS.md](AGENTS.md) tells it exactly what to do, so you don't have to.

### Before you start (once)

1. Create a GitHub account if you don't have one, and send your username to Antoine, to be added to the project.
2. In VS Code, open the Command Palette (`Cmd+Shift+P` on Mac, `Ctrl+Shift+P` on Windows), choose **Git: Clone**, and paste:

   ```
   https://github.com/antoinedesir/advent_calendar.git
   ```

   Pick a folder, then click **Open** when VS Code offers to open the project.
3. Open your coding agent in that project.

### 1. Pick a free door

Look at the website and choose a dashed door marked "free". Then tell your agent:

> I want to fill in card number 7

The agent gets the latest version of the project, checks that nobody else is working on door 7, creates a branch for you and pushes it to GitHub straight away. From that moment the door is yours: everyone else's agent sees the branch and picks another door.

### 2. Answer its questions

The agent asks for:

- your name;
- the title of the paper, its authors and the year;
- a link to the paper, if you have one;
- a few sentences on the main insight, up to 700 characters.

The agent shows you the card before going further. Ask for changes until you like it. You can also ask "show me the card on the website" to see it turn on your own computer.

### 3. Send it

When you are happy, tell the agent:

> Push my card

The agent commits your card, pushes it to GitHub and opens a pull request. If it cannot do that itself, it gives you a link where you click **Create pull request**. That is all: there is no merge button to press.

A check runs for about a minute. If it passes, your card is merged and appears on the website. If it fails, nothing is merged: ask your agent to fix it.

### Another card?

Tell the agent "I want to fill in card number 12". It starts again from the latest version. One card per pull request.

## If someone took your door first

Two people can ask for the same door within the same few seconds. The first branch to reach GitHub keeps the door. If yours came second, the agent notices straight away, before you have written anything, and asks you to pick another door.

In the rare case where it is noticed later, the check on your pull request turns red with "this door is already taken".

Nothing is lost. Tell your agent:

> My door was taken, move my card to a free one

It lists the free doors, moves your card to the one you choose, and pushes again.

## What the agent does for you

You asked for two things; here is what happened in Git terms.

| You said | The agent ran | What it means |
| --- | --- | --- |
| "I want to fill in card number 7" | `git switch main`, `git pull` | Get the latest version of the project |
| | `git switch -c door-07` | Create your own branch, a private copy to work in |
| | `git push -u origin door-07` | Publish the branch on GitHub, which claims the door |
| | edits `cards/07.md` | Write your card |
| "Push my card" | `git add`, `git commit` | Record your change, with a message |
| | `git push` | Send your card to GitHub |
| | opens a pull request | Ask for your branch to be merged into `main` |
| | (nothing) | The check merges it by itself as soon as it passes |

Prefer to do it by hand? The same steps work in a terminal, and the card format is described in [AGENTS.md](AGENTS.md).

## Why we work this way

- **The files already exist.** A new file would have to be listed somewhere for the website to find it, and that shared list is the one file everybody would edit at once. With 25 fixed files, two people never touch the same lines unless they chose the same door.
- **Branches and pull requests, not pushes to `main`.** A direct push fails whenever someone else pushed before you, and a mistake goes live immediately. A pull request waits, shows exactly what changes, and can be fixed before it is merged.
- **A robot checks, then merges.** The check is mechanical: one card per pull request, nothing but that card, a valid file, no overwriting a colleague. A pull request that passes is merged without waiting for anyone. On most projects a person reviews before merging; here the changes are small and uniform enough to skip that step.
- **A pushed branch is the claim.** A separate sign-up sheet is one more thing to keep in sync. GitHub accepts only one branch called `door-07`, so the first to push it has the door.

## For the maintainer

One-time setup on GitHub:

1. Create the repository and push this folder to `main`.
2. **Settings → Pages**: deploy from the `main` branch, folder `/ (root)`.
3. **Settings → Collaborators**: invite colleagues with the *Write* role, so they can push branches.
4. **Settings → General**: allow squash merging (the check workflow merges card pull requests by squashing them; auto-merge is not needed). Leave "Automatically delete head branches" off until the calendar is full: agents use the `door-NN` branches to see which doors are taken.
5. **Settings → Rules → Rulesets**, new ruleset for `main`: require a pull request before merging, with 0 approvals; require the status check `check`; block force pushes. Add yourself (repository admin) to the bypass list, so you can still merge changes to the website itself.
6. `REPO_URL` in `js/calendar.js` holds the repository address, used by the "Add your card" links on the website. Change it, and the clone address above, if the repository moves.

Day to day there is nothing to do: card pull requests merge themselves when the check passes. What still needs you:

- **A pull request with a red cross** stays open until its author fixes it.
- **A pull request that changes anything other than a card** always fails the check. If it is a change you want, merge it yourself.
- **An abandoned claim**: someone took a door and never finished. Delete their `door-NN` branch on GitHub to free the door.
- **A card you want removed**: empty the file in a pull request of your own and merge it yourself; the check will object because the card is not yours.

To show the calendar on a screen, open the website and leave it there. It reloads the cards every minute, so doors change from "free" to filled as pull requests are merged. Add `?preview` to the address if you want to open every door, whatever the date.

To look at the site on your own machine, run `python3 -m http.server` in this folder and open <http://localhost:8000>. To run the check yourself: `node scripts/check-cards.js`.

Useful addresses while testing:

- `?preview` unlocks every door on the live website.
- `?date=2026-12-07` shows the calendar as it will look on that day.

To reuse the calendar another year, change `YEAR` in `js/calendar.js`, the year in `index.html`, and empty the 25 card files.
