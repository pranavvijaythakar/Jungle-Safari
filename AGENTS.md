# Jungle Safari project instructions

## Required testing before every commit

This standing instruction applies to all project changes and all contributors and coding agents working in this directory or its subdirectories.

- Before every commit, run the available syntax checks and relevant automated tests against the final changes being committed.
- For gameplay changes, also run a browser playthrough covering driving, braking, steering, looking around while stopped, animal crossings, animals facing or reacting to the jeep, stopping safely before crossings, and continuing after animals clear the trail. Check sightings, pause/resume and restart for regressions. Check touch controls when affected.
- Fix failures and rerun affected checks before committing. Do not commit with failing required checks.
- If required checks cannot run, report the blocker and leave the changes uncommitted. Do not describe unverified behaviour as tested or working.
- Record the commands or manual steps, results and any limitations in the commit description or accompanying change report. Distinguish automated checks from browser testing.
- Keep checks proportional to the change. Documentation-only changes require a content and diff review; they do not require repeating gameplay tests when executable files are unchanged.
- Recheck the final diff before committing, especially when other sessions are editing the project. Do not include unrelated changes or claim another session's test results without evidence that they cover the exact committed version.

This is a project workflow requirement. It does not by itself install or enforce a Git hook or CI check.
