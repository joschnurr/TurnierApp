# TurnierApp – User Manual

*Deutsche Fassung: [ANLEITUNG.md](ANLEITUNG.md)*

TurnierApp helps you run a football tournament from the touchline. It creates the schedule and
runs the match clock with sounds. It calculates tables and the finals by itself, and at the end it
produces a winners picture and a PDF report. Everything runs on your phone, even without internet.
Your data only leaves the device when you share or back something up yourself.

**Open the app:** https://joschnurr.github.io/TurnierApp/

The app follows your phone's language: German if the phone is set to German, English otherwise.
You can also choose the language yourself in the settings (see [section 10](#10-settings-display-language-sounds)).

## Contents

1. [Installing](#1-installing)
2. [Start page](#2-start-page)
3. [Creating a tournament](#3-creating-a-tournament)
4. [Schedule](#4-schedule)
5. [Match clock](#5-match-clock)
6. [Tables and ties](#6-tables-and-ties)
7. [Finals](#7-finals)
8. [More rounds and overall standings](#8-more-rounds-and-overall-standings)
9. [Result, winners picture and PDF](#9-result-winners-picture-and-pdf)
10. [Settings: display, language, sounds](#10-settings-display-language-sounds)
11. [Backup, duplicating, changing phones](#11-backup-duplicating-changing-phones)
12. [Tips for tournament day](#12-tips-for-tournament-day)
13. [Frequently asked questions](#13-frequently-asked-questions)

## 1. Installing

The app is a web page that you can put on your home screen like an app.

- **iPhone/iPad:** open the page in Safari → Share icon → “Add to Home Screen”.
- **Android:** open the page in Chrome → menu ⋮ → “Install app” or “Add to Home screen”.

TurnierApp then starts full screen from the home screen and also works without a network.
It fetches new versions in the background whenever internet is available. They take effect the
next time you open the app.

## 2. Start page

<img src="bilder/en/1-start.png" alt="Start page with a saved tournament" width="260" align="right">

The start page lists all saved tournaments, newest first. Tap a name to open the tournament.
Below each tournament there are four buttons:

- **Edit** changes the settings. This is only possible before the first match has started.
- **Duplicate** asks for a name and creates a copy with the same teams and settings for today.
  The copy has no results, and the groups are drawn again.
- **Back up** downloads the tournament as a file (`.turnier.json`).
- **Delete** removes the tournament after asking you to confirm.

**+ New tournament** creates a tournament. **Import backup…** reads a saved file back in. The ⚙️
button at the top right opens the settings.

<br clear="right">

## 3. Creating a tournament

<img src="bilder/en/2-neu.png" alt="New tournament form" width="260" align="right">

- **Name, Date, Kick-off:** the kick-off is preset to the current time, rounded up to the next
  5 minutes.
- **Match length** and **Break between matches:** set them with − and + in 30-second steps, with
  the quick choice in minutes, or by typing (`7:00`, `7` means 7 minutes).
- **Format:**
  - *Round robin* (3–16 teams). Optionally with a **Final 1st v 2nd** after the round.
  - *Groups + knockout stage* (5 teams or more). Choose 2 groups, or 4 groups from 8 teams. Then
    come quarter-finals (with 4 groups), semi-finals, a 3rd place play-off and the final. With
    2 groups the **5th and 7th place play-offs** are added if the groups are big enough.
- **Group draw:** *random* shows the drawn groups straight away, and **🎲 Draw again** draws
  once more. With *by hand* you put every team into a group yourself.

<br clear="right">

<img src="bilder/en/3-neu-gruppen.png" alt="Groups with the visible draw" width="260" align="right">

- **Teams:** every team gets a shirt colour (16 colours plus “Multicolour”, each used only once).
  The name is optional. Without a name the team is called after its colour, for example “Blue”.
  **+ Team** adds a team, ✕ removes it. A new tournament starts with four teams in orange, green,
  blue and light blue; **+ Team** then takes multicolour, followed by the remaining colours.
- **Preview:** below the teams you see how many matches there are, how long the tournament takes
  and roughly when it ends. The preview follows every change.

**Create tournament** builds the schedule. For round robin the app chooses a fair order: every
team gets breaks as long as possible and, where possible, never plays twice in a row.

<br clear="right">

## 4. Schedule

<img src="bilder/en/4-spielplan.png" alt="Schedule" width="260" align="right">

At the top of a tournament there are the tabs **Schedule**, **Tables**, **Finals** (only with
knockout matches) and **Result**.

Each line of the schedule shows the kick-off time, the round or group, the pairing and the score:

- **▶ Kick-off** opens the match clock for this match. If the match is already running, the
  button reads **▶ To the clock**.
- **✎ Result** enters a score without the clock. For finished matches the button reads
  **✎ Correct**.
- **Opening match:** until the first kick-off, the schedule shows an “Opening match” choice at the
  top. Pick home and away (for example Orange v Green) and tap **Apply**. The schedule then starts
  with this match and the app automatically rearranges the following matches fairly – just as fair
  as when the tournament was created. With groups, both teams come from the same group.
  **🎲 Shuffle** reassigns the teams at random: different pairings in a different order, just as
  fair. The groups stay as they are.
- **Play next** moves an open group match to the front. Before the first kick-off this also sets
  the opening match: the app rebuilds the whole schedule starting with this pairing, just as fair
  as when the tournament was created. Once the tournament is under way, the match is played right
  after those already played (for example because a team has not arrived yet), and the app
  rearranges the remaining open matches fairly again.
- **↑ / ↓** move a match that has not started within its round. The kick-off times are
  recalculated.
- Any open match can also be kicked off directly, out of order.
- Knockout matches first show placeholders such as “1st Group A” or “Winner Semi-final 1”. The
  team names appear as soon as the results are known.
- If a correction changes a table so that a knockout pairing already played no longer fits, the
  app marks that match with a note.

While a match is running, a bar at the top shows the pairing and the time left. Tap it to go back
to the clock.

<br clear="right">

## 5. Match clock

<img src="bilder/en/7-uhr.png" alt="Match clock" width="260" align="right">

The clock shows the time left in large digits, with both teams, their shirts and their goals
below.

- **▶ Kick-off** starts the clock. **❚❚ Pause** stops it, **▶ Resume** continues.
- **+** adds a goal, **−** takes one back.
- **Sounds:** a countdown sound plays in the last seconds and the final signal at 0:00, for
  example a whistle. The sounds also play while you are looking at the schedule or the tables.
- **End match** takes over the score before the time is up, after asking you to confirm. When
  the time is up, the button reads **Confirm final whistle**.
- **Abandon match** discards time and goals, and the match is open again.
- If a **knockout match** is drawn, the **Penalty shoot-out** field appears. Enter the goals
  scored before you end the match.
- After the final whistle, **Next match ›** takes you straight to the clock of the next match.

The clock uses the real time of day. If you lock the phone or close the app, the time left is
still correct when you come back. The screen stays on as long as a tournament is open.

If **🔇 Sound is blocked – tap here** appears, tap it once to allow sound. iPhones only allow
sound after a touch. **🔇 Volume is set to 0** takes you to the settings.

<br clear="right">

## 6. Tables and ties

<img src="bilder/en/5-tabellen.png" alt="Tables" width="260" align="right">

Each group has a table with position, team, played (P), won (W), drawn (D), lost (L), goals,
goal difference (GD) and points (Pts). While matches are missing, “(in progress)” is shown.

Teams are ranked by:
1. points (win 3, draw 1)
2. goal difference
3. goals scored
4. head-to-head among the teams level on points
5. penalty shoot-out or drawing lots

If teams are still level at the end of a group, the app tells you in the schedule and in the
table:

- **Two teams:** enter the result of the deciding penalty shoot-out. It also appears in the PDF
  and in the winners picture.
- **Three or more:** tap the teams in the order decided by the penalty shoot-out or, if
  necessary, by drawing lots.

Made a mistake? Below the table you then see the shoot-out or the order; **✎ Correct** or
**✎ Change order** lets you change it afterwards. To change the shoot-out of a knockout match,
use **✎ Correct** in the schedule.

<br clear="right">

## 7. Finals

<img src="bilder/en/6-finalrunde.png" alt="Finals as a bracket" width="260" align="right">

With groups (or with a final) the **Finals** tab shows the bracket: quarter-finals, semi-finals
and the final side by side, with the placement matches below. Winners are shown in bold,
placeholders that are still open in italics. Tap a match to jump to it in the schedule.

<br clear="right">

## 8. More rounds and overall standings

In *Round robin*, **+ Next round** appears after the last match. A new round gets its own match
length, break and kick-off. The suggested kick-off is right after the last match. The new round
plays the pairings in the same order as the previous round, including an opening match chosen
there; home and away are swapped. You can pick a different opening match at the top of the
schedule before the round's first kick-off.

With several rounds the Tables tab first shows the **Overall standings** for all rounds, then one
table per round. The final standings follow the overall standings.

## 9. Result, winners picture and PDF

<img src="bilder/en/8-ergebnis.png" alt="Result" width="260" align="right">

The **Result** tab shows the standings with points and goals. While matches are still open, they
are marked “provisional”.

- **🏆 Share winners picture** creates a picture (1080 × 1350 pixels) with the final table in a
  stadium look. Send it through the phone's share menu, for example to the parents' group chat.
- **Create and share PDF** creates the report with the winners picture, final standings, all
  tables, the bracket and all matches.

The winners picture and the PDF use the language selected in the app.

<br clear="right">

## 10. Settings: display, language, sounds

<img src="bilder/en/9-einstellungen.png" alt="Settings" width="260" align="right">

Open them with ⚙️ on the start page.

- **Light or dark:** automatic (like the phone), always light or always dark.
- **Language:**
  - *Automatic* follows the phone's language: German if the phone is set to German, English
    otherwise.
  - *Deutsch* or *English* fix the language.
  - The choice applies at once to the whole app, the PDF and the winners picture.
- **Final signal:** whistle, horn or gong. Tap ▶ to listen.
- **Countdown:** a sound in the last x seconds (0 = off), with a beep, click or wood block.
- **Volume** of the sounds in the app. The phone's own volume applies as well.

**Good to know:** names you typed yourself stay as they are when you switch the language. Teams
without a name of their own are called after their colour in the language that was set when the
tournament was created.

<br clear="right">

## 11. Backup, duplicating, changing phones

- Tournaments are stored only in the phone's browser. Clearing the browser data deletes them too.
- **Back up** on the start page downloads a tournament as a file. **Import backup…** brings it
  back, also on another phone. If the tournament already exists there, the app asks whether to
  import it as a copy.
- If the start page reports **damaged tournament data**, tap **Back up damaged data** first and keep the file.
  **Discard** deletes it for good; all other tournaments stay.
- **Duplicate** is the quickest way to the next tournament with the same teams.

## 12. Tips for tournament day

- Create the tournament the day before and check the preview with the number of matches and the
  end time.
- Test the sounds beforehand in the settings with ▶. On an iPhone also check the silent switch.
- Charge the phone fully or connect a power bank, because the screen stays on.
- If a team has not arrived yet, bring a match without it forward with **Play next**. Move
  single matches with ↑/↓. The kick-off times adjust.

## 13. Frequently asked questions

**No sound on the iPhone?** Tap any button in the app once, check the volume buttons and set the
volume in the settings above 0.

**Entered a wrong score?** Tap **✎ Correct** in the schedule. Tables and finals are recalculated.

**The settings can no longer be changed?** After the first kick-off, format and teams are fixed.
Use **Duplicate** to create a new tournament.

**Does the app need internet?** Only the first time you open it and for updates. After that it
works offline.
