<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/grindstone-logo-on-dark.svg">
    <img src="assets/brand/grindstone-logo.svg" alt="Grindstone" width="300">
  </picture>
</p>

<p align="center"><b>Small habits, tracked simply.</b><br>A calm habit tracker for your phone or computer. Private, offline, and kind about missed days.</p>

<p align="center">
  <a href="https://amancollective.github.io/grindstone/"><b>Open Grindstone</b></a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#put-it-on-your-phone">Put it on your phone</a> ·
  <a href="#host-your-own-copy">Host your own copy</a>
</p>

## What it does

Most habit apps want an account, send your data somewhere, and make you feel bad about a missed day. Grindstone does none of that. You tick off your day in a couple of seconds, watch the weeks add up, and pick straight back up after a slip.

- **Tick in one tap.** Today's habits are big round buttons. Tap to tick, tap again to undo.
- **Schedules that fit real life:** every day, chosen days (weekdays, Mon and Thu, weekends) or a number of times a week, any days you like.
- **Streaks that forgive.** Miss one planned day and your streak waits for you. Only two misses in a row start it again.
- **Catch up.** Forgot to tick yesterday? Go back up to a week and fill it in.
- **See the weeks add up.** Each habit has its streak, best run, completion rate and a 12-week map. The weekly review sums up your week in kind words, like "5 of 7. That's a good week."
- **Private and offline.** Everything stays in your browser. No account, no tracking, nothing uploaded. Once opened, it works with no connection.
- **Backups you control.** Save a backup file and restore it on another phone or computer.

## Use it

1. Open **[amancollective.github.io/grindstone](https://amancollective.github.io/grindstone/)**.
2. Tap one of the starter ideas, or go to **Habits** and add your own. Choose how often, and a colour.
3. Each day, open **Today** and tap each habit you did.
4. Look at **Progress** for streaks and the 12-week map, and at **Week** for how the week went.

Tips:

- **Start small.** One or two habits you could manage on a tired day work better than ten.
- **Pause, don't delete.** On the Habits screen, **Pause** takes a habit off your list but keeps its history. Resume it whenever you like.
- **Weeks start on Monday.** Change it to Sunday under **Habits > Settings**.

## Put it on your phone

Grindstone installs like an app, with its own icon, and works with no connection.

- **iPhone or iPad:** open the link in Safari, tap the **Share** button, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the **⋮** menu, then **Add to Home screen** or **Install app**.
- **Computer:** in Chrome or Edge, click the install icon at the right of the address bar.

Your habits are kept in the browser you add them in. To move them to another device, use **Habits > Save a backup**, send the file to yourself, and use **Restore a backup** on the other device.

## Your privacy

Grindstone has no server. Your habits and ticks are saved only in your own browser's storage, on your device. Nothing is sent to anyone, there's no analytics, and the fonts are part of the app. If you clear your browser's data, your habits go with it, so save a backup now and then.

## Host your own copy

The `app` folder is the whole app: plain files with no server code.

### Netlify, in one click

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/amancollective/grindstone)

Netlify copies this project into your GitHub account and publishes it at a web address of your own.

### GitHub Pages

1. Sign in to GitHub and press **Fork** at the top of this page.
2. In your copy, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish to GitHub Pages** and press **Run workflow**. Your copy appears at `https://your-name.github.io/grindstone/`.

### Any web server

Copy everything inside the `app` folder to your web server. It needs to be served over `https` for installing and offline use to work.

### On your own computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else gets installed.

```bash
git clone https://github.com/amancollective/grindstone.git
cd grindstone
npm run dev
```

Then open http://localhost:4321.

## Questions

**Can I use it on my phone and my laptop at the same time?** Each device keeps its own copy, and they don't sync. Use backups to move your habits from one to the other.

**What happens if I miss a day?** Nothing bad. Your streak waits for you. If you also miss the next planned day, the streak starts again, but your best run and history stay.

**How do weekly habits work?** A habit like "3 times a week" can be ticked on any day. The week counts once you reach 3, and extra ticks don't hurt.

**Is it free?** Yes. Grindstone is open source, with no ads and no paid version.

## Want help?

Grindstone is made by **Aman Dudeja**. If you'd like a tool like this built for your team, your clients or your product, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Licence

Grindstone is released under the [GNU Affero General Public Licence, version 3](LICENSE). You can use, change and share it freely. If you run a changed version as a service for other people, you need to share your changes under the same licence. That keeps improvements open for everyone, which matters for an app people trust with their daily lives.

The fonts are under the SIL Open Font Licence (see [app/fonts](app/fonts/README.md)). The Grindstone name and logo identify this project; see [docs/brand.md](docs/brand.md) for how to use them.

## Contributing

Bug reports, ideas and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
