# Lekkopedia design rules

Read this before changing anything visual in `app/`. Every rule has a reason; if a reason stops being true, change the rule along with the pixels.

## The idea

Lekkopedia is built from what was said on Lekko Stronniczy: 2856 transcripts, every line with a timecode. The interface borrows the one visual form everyone already reads as "words spoken on screen": the caption. A caption is a black box hugging a line of text, square-cornered, white or yellow letters.

Everything else is quiet: white page, black text, one typeface, no decoration. The captions are the only loud thing, so they always mean something.

## The caption rule

A black caption box marks exactly two things:

1. **The show talking.** Quotes, the active transcript line, search matches inside transcript snippets, the quote under the home frame.
2. **You talking to the archive.** The search field, search chips (each is a phrase that was said), the active state of the transcript.

Plus one identity use: the `lekkopedia` wordmark is set as a caption, because the site is the show's captions.

Nothing else gets a box. Countdowns, headings, cards, tiers below Kultowe and buttons are not captions. If you want to box something, ask which of the two it is. If neither, it stays plain.

Why: a device that appears everywhere stops meaning anything (the earlier version had pills, panels and badges all saying the same thing).

Long transcripts are never fully boxed: only the active line is. Reading 20 minutes of white-on-black boxes is tiring and loses the signal.

Implementation: `.caption { background: var(--caption); color: var(--caption-ink); padding: 0.1em 0.35em; box-decoration-break: clone; -webkit-box-decoration-break: clone; }` on an inline element, so multi-line text gets one box per line, as real captions do.

## Colour

| Token | Light | Dark | Job |
|---|---|---|---|
| `--page` | #FFFFFF | #1F1F1F | Background. Dark is a deliberate mid-dark grey so a black caption box still reads as a box. |
| `--ink` | #000000 | #F2F2F2 | Text, rules that matter, primary buttons. |
| `--ink-2` | #5E5E5E | #ABABAB | Secondary text: dates, counts, meta. 6.4:1 and 7.6:1. |
| `--line` | #E6E6E6 | #383838 | Dividers between list rows. Never boxes around content. |
| `--surface` | #F4F4F4 | #2A2A2A | Image placeholders and the player strip background before load. Not cards. |
| `--caption` | #000000 | #000000 | The caption box. Black in both themes. |
| `--caption-ink` | #FFFFFF | #FFFFFF | Caption text. |
| `--caption-ink-2` | #ABABAB | #ABABAB | Placeholder text on black (the search field). 8:1. |
| `--yellow` | #F2DC1B | #F2DC1B | Emphasis inside captions only: the matched word, the caret, the scrubber, Legenda LS, focus ring on black. |
| `--good` / `--bad` | #1F6B3A / #A3261B | #6FD08C / #FF8A7A | Right and wrong in games, form errors. Always beside a text label ("Dobra odpowiedź", "Zgadza się."), because colour alone fails for colour-blind readers. Nothing else, buttons included. |

Rules:

- **Yellow lives on black.** It fails contrast on white (1.3:1) and it is the caption colour. The one place it meets the page is the focus ring around a caption box, where it touches the black and reads as part of it. Yellow is #F2DC1B because it is already the site's mark in the favicon; one yellow, everywhere.
- **Links are ink, underlined.** No coloured links. The underline is 1px with 3px offset; hover makes it 2px. A link in secondary text stays `--ink-2` and underlined.
- No gradients, no shadows except the one on the open games panel (it floats over content and must separate from it; it also gets a 1px `--line` border), no tinted backgrounds for sections.
- **Charts are ink on the page.** Bars are `--ink` (black on white, light grey in dark) and never yellow, because there is no black behind them.

## Type

One family: **Atkinson Hyperlegible Next** (Google Fonts, weights 400 and 700, plus italic 400), designed by the Braille Institute for legibility. That fits a site whose substance is captions. Polish glyphs verified.

- The face draws a slashed zero by design and has no plain-zero alternate (checked: its features are ccmp, frac, locl, pnum, tnum). We keep it. In an archive of timecodes, dates and counts, telling 0 from O is the point of the face, and on captions the slash reads as broadcast.
- `font-variant-numeric: tabular-nums` only where digits tick or stack in a column (countdown, timecode columns, the player strip, right-aligned ranked counts and places), because Atkinson's tabular figures are wide and make dates and labels read like code; everything else keeps proportional figures. No monospace face anywhere.

Scale (px), on a 1.25 to 1.33 step:

| Role | Desktop | Phone | Weight | Line height |
|---|---|---|---|---|
| Display (countdown digits, home question) | 44 | 32 | 700 | 1.1 |
| Page title `h1` | 36 | 28 | 700 | 1.15 |
| Section `h2` | 24 | 22 | 700 | 1.25 |
| List title, `h3` | 18 | 17 | 700 | 1.35 |
| Body, transcript | 17 | 16 | 400 | 1.6 |
| Meta (dates, counts, timecodes) | 14 | 14 | 400 | 1.45 |
| Search field (`--size-field`) | 20 | 20 | 400 | 1.3 |

Seven sizes, two weights. The desktop column applies from 720px. Emphasis inside a line uses weight 700, never a new size or colour. Sentence case everywhere. No uppercase labels, no letter-spacing on small text. Transcript and summary columns are capped at 68ch.

- Caption text is 400 where it runs inside reading text (the active transcript line, search matches) and 700 where it stands alone (the home frame, chips, a drawn quote, the selected phrase).
- Chart labels are meta size. When they do not fit, drop them or turn the chart (rows on phones), never shrink them: 9 to 10px labels are unreadable.

## Space and shape

- 4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96. Inside a group 8 to 16, between groups 32 to 48, between page sections 64 desktop and 48 phone.
- Breakpoints: 720 (desktop type scale, 24px gutter, 64px section gap), 960 (two columns on Home, Episode, Ranking and Skarbiec; the year chart turns into columns), 1080 (the full nav replaces "Menu").
- Page gutter 16px phone, 24px from 720, max content width 1120px.
- **Corners are square.** Captions, video frames, thumbnails, inputs and buttons are all rectangles, as they are on a screen. One exception: radio buttons stay round, because a square radio reads as a checkbox.
- **Lists start with a 2px ink rule** and separate rows with 1px `--line` rules. The footer gets the same 2px rule on top. The rule says where a list begins without boxing it.
- **Borders mark things you act on:** inputs, the upload dropzone, secondary buttons and quiz options (2px ink). The only other borders are the games panel (1px `--line`), the Mocno znane tier outline (1.5px ink) and the 3px ink rule beside the active topic. Content never sits in a bordered card.
- On coarse pointers, buttons, tabs, form controls and links in lists are at least 44px tall, because that is what a thumb hits reliably. Chips are the exception at about 28px.

## Components

- **Header.** Wordmark caption at h2 size on the left, sections as plain ink links (1px underline on hover, 2px for the current page), "Zagraj" as a text button that opens the games panel, "Menu" below 1080px. Height 64px, no bottom border, so the header does not read as a box. No archive count in the header (it lives in the footer).
- **Footer.** 2px ink rule on top, link groups, the archive count, and the theme toggle as a text button with a label ("Ciemny motyw"), because an icon alone makes people guess.
- **Search field.** A caption box: black, white 20px text, yellow caret, placeholder `--caption-ink-2`. The submit button is attached on the right: yellow fill, black 700 text, "Szukaj" (or what it does, like "Policz"). Only queries into the transcripts use it (Szukaj, Ile razy padło). Filters over a list (Lekkopedia, Ludzie) are plain bordered inputs, because a filter only narrows the list already on the page.
- **Focus.** A 3px ink ring on the page; on a caption box a 3px yellow ring touching the box, so it reads on black.
- **Chips.** Small captions (14px, weight 700, 4px 8px padding, about 28px tall) with 8px gaps. Hover: yellow text.
- **Buttons.** Primary: ink fill, page-colour text, 44px tall minimum, square. Secondary: 2px ink border, transparent. Text links for anything tertiary. Disabled: 40% opacity and `not-allowed` cursor. Every clickable element has `cursor: pointer`. Destructive actions (moderation) are secondary buttons behind a confirm dialog, with no colour of their own.
- **Tabs and view switches.** Plain 700 text, 44px tall, 1px underline on hover and 2px on the selected one. They switch what you see, which is neither speech nor a query, so no box.
- **Forms.** Label above the field in 700, "(opcjonalnie)" in `--ink-2`. Inputs, selects and textareas are 2px ink rectangles on the page colour, at least 48px tall. Errors are `--bad` 700 text right under the field they concern, announced with `role="alert"`.
- **Rows.** In a row link only the title is underlined; timecodes are underlined links of their own. Ranked lists (Ranking, Ludzie) put the count right-aligned in tabular figures and draw a 4px ink share bar under the name, scaled to the leader. Rows show a thumbnail only where the row is an episode.
- **Thumbnails.** 16:9, square corners, `--surface` placeholder. The duration badge is a small caption in the bottom-right corner (it is the video talking about itself).
- **Home frame.** The episode thumbnail as a paused 16:9 frame, always fully visible, with one real quote set below the picture on a black band joined to the player strip, like letterboxed subtitles (at least 20s into the episode and at most 72 characters; the band reserves two lines, so a one-line quote does not resize it), and the first frame is the latest episode whenever it has such a quote. The strip is a black bar with yellow progress on a 35% white track at the quote's real position (`startSeconds / durationSeconds`; no bar if the duration is unknown) and the timecode as `20:05 / 21:01`, and the frame is one link named for what it does: "Otwórz odcinek w chwili 20:05".
- **Transcript.** Timecode column (14px, tabular, `--ink-2`, a button that seeks) and text column (17px, 1.6, max 68ch). The active line becomes a caption. Topic titles are `h3` in the text column, with their timecode.
- **Search hits.** Episode thumbnail and title, then moments as transcript rows. The matched words inside a snippet, a topic title or a summary are captions with yellow text. This replaces `<mark>` highlighting everywhere.
- **Spoken lines elsewhere.** A quote is speech, so it is a caption or a transcript row. Lekkopedia occurrences are transcript rows grouped by year, where only the entry's name and aliases are captions. Losuj shows the quote from `episode.quotes` inside the drawn topic (none if the topic has none). In Ile razy padło only the selected phrase is a caption, like the active transcript line; the rest keep „quotes”.
- **Year chart.** Episode or mention counts per year (Historia, Lekkopedia entries, Ile razy padło). Phones: one row per year with year, bar and count. From 960: columns with the count above and the year below. Years with zero show no bar.
- **Games.** Quiz options are 2px-bordered buttons. After an answer the right one gets a `--good` border and "Dobra odpowiedź", a wrong pick `--bad` and "Twoja odpowiedź". Scores and progress are meta text.
- **Tiers.** Legenda LS: caption with yellow text. Kultowe: caption with white text. Mocno znane: 1.5px ink outline. Średnio and Lekko znane: plain `--ink-2` text. The visual weight follows the tier, so the scale reads without a legend.
- **Countdown.** Display-size tabular digits in ink, `h:mm:ss` (or `d dni h:mm:ss`), with the units written below in meta size, and the note "jak Kacper kliknie „Opublikuj”". Plain, because it is neither speech nor a query.
- **Stickers.** The host cut-outs appear only where a host reacts to the user: empty states, quiz results, not-found. Content pages stay free of them. They keep their white cut-out outline and get no shadow.

## Motion

Two things move, both because something real changes:

1. The countdown ticks.
2. On the home page, the caption under the frame hard-cuts to the next quote every 8 seconds, with its own episode frame. No fade: captions cut. It pauses on hover and focus and is off with `prefers-reduced-motion`.

The scrolling quote ticker is removed: the home caption does its job, and two rotating quote devices compete. The caret does not blink. Hover changes are instant colour or underline changes, no transitions. Opening the games panel and menu is instant.

## Copy

Polish, sentence case, plain verbs. Buttons say what happens ("Szukaj", "Losuj moment", "Sprawdź odpowiedź"). No em dashes (use a comma, colon or full stop; en dash only in ranges like pn–pt and 2015–2018). No "to nie X, to Y". Errors say what happened and what to do, without apologising. Empty states invite the next action.

## Checklist before shipping a screen

- 390px and 1280px, light and dark: nothing scrolls sideways, nothing clipped, search reachable in the first viewport on phones.
- Every box is a caption for one of the two reasons above.
- Yellow appears only on black.
- Only the sizes in the scale, only weights 400 and 700.
- Touch targets as in "Space and shape", pointer cursor on everything clickable.
- Keyboard: every control reachable, focus visible on white and on black.
- `npm run build` passes.
