# Roadmap

Where the field apps are going, and what each version number means. This is updated as work goes on; what has
already happened is in the [changelog](CHANGELOG.md).

## What a version number means

Versions look like **2.1.1**: major . minor . patch.

- **Major** (1 → 2 → 3): a headstone is reached. It changes only when *who* uses the apps, *who* looks after them,
  or *how data moves* changes. The amount of new code doesn't decide it.
- **Minor** (2.0 → 2.1): something new, without changing how people work. Example: reminders for soak readings.
- **Patch** (2.1 → 2.1.1): fixes and tidying only, nothing new to learn. Example: an export button that did
  nothing on small phones now works.

Before 2.0 the stages are numbered instead (1.8 preparation, 1.9 field trial), so while in a stage each finished
item goes out as a patch of that stage (1.8.1, 1.8.2 ...). From 2.0 on, the rules above apply as written.

## The headstones

### 0.x – Alpha (done)
Just the author: the old Borehole Monitor app, before GitHub.

### 1.x – Beta (now)
The apps are built, tested automatically, and tried by the author, then by a small group.

### 2.0 – Distribution
All BSL staff use the apps. 2.0 adds nothing new: it is the trial-tested 1.9.x, released to everyone with the
guides and the demo video.

### 3.0 – Company-owned (proposed)
Looked after by the company, not only its author: ownership agreed in writing, moved to a company GitHub account,
and a second person trained who has made a change on their own.

### 4.0 – Connected (proposed)
Site and office joined up: data reaches the office without anyone emailing files, for example backups and exports
landing in a shared company folder.

## The road to 2.0

### 1.8 – Preparation and technical fixes (now)
Get everything ready for real people to use the apps. Fixes and finishing touches go out as 1.8.1, 1.8.2 ...

- [x] Report a problem and Leave a review in every app (1.8)
- [x] Patch notes, and guides for changing the code (1.8)
- [x] This roadmap on GitHub and the website (1.8.1)
- [x] First green tick on GitHub: the automatic checks passing there, not only here (1.8.4)
- [ ] Feedback emails go to a set address
- [x] Soak readings follow the company schedule (TP04), with a reminder when one is due (1.8.2)
- [~] Soak app and Excel follow TP04: datum bar, top and bottom sizes, water used, timed notes (1.8.2, 1.8.3);
  check against the company format
- [x] Gas app follows TP01: reading times, steady after 3, start and finish ambient, water in the tubing (1.8.3)
- [ ] iPhone checked: works, or clearly marked as not supported yet
- [ ] **Everything needed is inside the apps:** short help on each screen, and a practice site to rehearse on
- [ ] Practice runs: every app taken through a full job on the practice site, start to export, by the author
- [ ] Demo video recorded

### 1.9 – Field trial
A few colleagues use the apps on real jobs. Problems they report come back as 1.9.1, 1.9.2 ... (fixes only).

The trial ends when the list below is covered, not after a set number of weeks: some jobs (soak tests, long
monitoring programmes) only come up now and then. Practice runs on the practice site fill the gaps between real
jobs, and the automatic tests keep covering every change.

- [ ] Gas: at least 3 real rounds, including one with no signal, and the CMR 21 used in a report
- [ ] GW: at least 3 real dips rounds, CSV used in the monitoring sheet
- [ ] Soak: at least 2 real tests (3 fills each), Excel used in a report
- [ ] Photos: at least 2 real photoboards issued to a client
- [ ] A backup restored onto a different phone
- [ ] Someone other than the author installs and uses an app with only the guides to help
- [ ] No open problem marked "Can't work"
- [ ] Reviews mostly "Better" or "Much better" than the old way

### 2.0 – Distribution
- [ ] Everything in 1.9 covered
- [ ] Guides and demo video up to date
- [ ] Director's go-ahead

## Soakaway tests and site photos

The company uses its existing apps for these: Depthlogger and Evidence Collector, linked from the homepage
(1.8.5). BSL's own Soakaway Testing and Site Photos stay built and tested, unlinked, in case that changes.

- [ ] Import from Depthlogger and Evidence Collector, so saved work can move across in one go if the company ever
  switches (needs an example export from each)
- [ ] Towards 3.0: ask whether those apps can move into the company GitHub organisation alongside these, with an
  export and import step so nobody's saved work is left behind at the old web address

## After 2.0 (ideas, not promises)

- 2.x: improvements asked for by staff (each a minor version), fixes as patches.
- Towards 3.0: ownership agreement, company GitHub account, a second maintainer.
- Towards 4.0: exports and backups saved to a shared company folder.

## How the code is kept healthy (1.x so far)

- [x] Source split into small, labelled files (1.1)
- [x] CMR 21 kept as the real Excel file, prepared at build time (1.1)
- [x] Automatic tests run before every publish (1.1)
- [x] No app carries another app's code (1.1, checked automatically)
- [x] No file over 500 lines (1.2)
- [x] Tests for every screen size, PC keyboard and storage failures (1.2)
- [x] Storage built for years of use (1.3)
- [x] Guides on the website (1.3)
- [x] Four apps on one shared kit (1.3)
- [ ] Clearer names inside the code: the worst renamed, more as files are touched
