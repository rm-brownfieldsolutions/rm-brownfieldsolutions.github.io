# BSL Field Apps

The company's field apps, published as one website:

| Address | What it is |
|---|---|
| `https://rm-brownfieldsolutions.github.io/` | Homepage: a button for each app |
| `https://rm-brownfieldsolutions.github.io/gas/` | **Gas Monitoring**: gas rounds, CMR 21 Excel export |
| `https://rm-brownfieldsolutions.github.io/gw/` | **GW Monitoring**: groundwater dips rounds, monitoring-sheet CSV |

(The organisation is `rm-brownfieldsolutions`, owned by the `r-bsl` account.)

## For staff: putting an app on your phone

| Device | Steps |
|---|---|
| Android (Chrome) | Open the homepage, tap **Open** on the app, then the ⋮ menu → **Add to home screen** → **Install**. |
| PC (Chrome or Edge) | Open the app, then click the install icon at the right of the address bar. |
| iPhone | Not supported yet. |

Each app installs on its own, with its own icon: orange **GAS** and blue **GW**.
After installing, the apps work with no signal. When there's a new version, a green
"New version ready – tap to update" button appears. Your saved rounds are kept.

Rounds are saved on the device only. Export a backup at the end of each day.
**Never put backups or exported results in this repository.** It is public.

## How it fits together

```
source/field-monitoring.html   the ONE shared source for both monitoring apps
icons/                         app icons (gas.svg, gw.svg and the PNG sizes)
homepage/index.html            the homepage
build.py                       makes the website in site/ (standard Python only)
.github/workflows/pages.yml    GitHub runs build.py and publishes site/ on every change
CHANGELOG.md                   what changed in each version
```

Both apps come from one source file, so a fix is made once and both apps get it.
`build.py` makes the Gas version and the GW version from it, and adds the
install/offline/update pieces. The GW app leaves out the Excel code it doesn't need.

## Releasing a new version

1. Change `source/field-monitoring.html` and raise `APP_VERSION` (for example `1.0` → `1.1`).
2. Add a line to `CHANGELOG.md`.
3. Upload / commit the changes to the `main` branch.

GitHub rebuilds the site in about a minute. Phones pick the update up the next time
the app is opened with signal. Each version is also kept as a plain offline file
under `gas/releases/` and `gw/releases/`.

## One-time set-up (first time on GitHub)

You need: the company mailbox, a PC with Chrome or Edge, and this folder unzipped.

**A. Account**
1. Go to github.com → **Sign up**. Use the company mailbox, make a password, pick a username (e.g. `bsl-apps`), enter the code GitHub emails you. Choose **Free**.
2. Turn on two-factor sign-in when GitHub asks (an authenticator app on a phone). Download the **recovery codes** and keep them where BSL keeps important passwords.

**B. Organisation** (the company's space; its name becomes the web address)
3. Click your picture (top right) → **Your organizations** → **New organization** → **Free**.
4. Name it exactly `rm-brownfieldsolutions` → address `https://rm-brownfieldsolutions.github.io/`. Contact email: the company mailbox. Belongs to: **A business or institution** → Brownfield Solutions Ltd.

**C. Repository** (the folder that holds the website)
5. In the organisation: **Repositories** → **New repository**.
6. Owner: the organisation. Name: exactly `rm-brownfieldsolutions.github.io`. **Public**. Leave every tick box empty. **Create repository**.

**D. Upload the files**
7. On the new, empty repository page click **uploading an existing file**.
8. Open the unzipped folder on your PC, select **everything inside it** (Ctrl+A) and drag it onto the page. Wait until every file is listed.
9. Scroll down, type `First version 1.0` in the message box, click **Commit changes**.
10. Check the file list shows a `.github` folder. If it doesn't: **Add file → Create new file**, type the name `.github/workflows/pages.yml`, paste in the contents of that file from your PC (open it with Notepad), **Commit changes**.

**E. Switch the website on**
11. Repository **Settings** → **Pages** (left menu) → under *Build and deployment*, Source: **GitHub Actions**.
12. Open the **Actions** tab. Wait for "Publish BSL Field Apps" to show a green tick (about a minute). If nothing is running, click it → **Run workflow**.
13. Open `https://rm-brownfieldsolutions.github.io/` on your phone. Done.

If the run shows a red cross, click it and look at the step with the cross; the message there says what went wrong.

To try the build on a PC: `python3 build.py`, then open `site/index.html`.
(Install and offline only work once it's on the real website.)
