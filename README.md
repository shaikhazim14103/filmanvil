<div align="center">

# FilmAnvil

**Movie effects on your own videos. Just tell your AI agent what you want.**

Energy blasts, portals, force fields, new backgrounds, beat-synced edits.<br>
Made with code, on your own computer. No AI video generator, no editing software.

<img src="docs/effects.webp" width="800" alt="A hero and a robot villain fight on a rooftop, with the original clip in a small window: energy blast, force field, magic circle, ground slam, a jump to a lava world, lightning, and the villain turning to pieces">

<sub>Seven effects and a new background on one clip. The characters are original and computer-made; the small window shows the clip before FilmAnvil’s effects.</sub>

</div>

[中文](README.zh-CN.md)

## Say it, get it

> Here's `fight.mp4`. At 2 seconds, fire a blue energy blast from my hand. It hits the wall and the camera shakes.

> Put me in the desert at sunset in `dance.mp4`, and open a portal behind me.

> Cut these five clips to the beat of `song.mp3`, with big word-by-word captions.

Your agent finds the right spot in the picture, shows you stills and renders the video, sound effects included. Your original files are only read, never changed.

## Effects

<p align="center"><img src="docs/powers.webp" width="800" alt="The hero runs past the robot at super speed, lights a flame in one hand, teleports away from a ground slam and opens a portal behind the robot"><br>
<sub>Super speed, flame, teleport, ground slam and a portal. The small window is the plain clip.</sub></p>

| Effect | What you see |
|---|---|
| **Energy blast** | power gathers in a hand, then a beam hits its target |
| **Lightning** | a strike from the sky, then arcs over the body |
| **Portal** | a ring of light that opens onto another place |
| **Ground slam** | shockwave, cracks and dust |
| **Force field** | an energy shield that lights up where it's hit |
| **Teleport** | gone here, there a moment later |
| **Super speed** | afterimages and lightning behind a runner |
| **Disintegrate** | a person turns into drifting pieces |
| **Hologram** | a floating screen with your text |
| **Magic circle** | facing the camera or flat on the ground |
| **Flame** | fire on a hand or the ground |

<p align="center"><img src="docs/superpowers.webp" width="800" alt="The hero burns the robot with heat vision, yanks it to its knees with a web line, freezes its legs, powers up in a golden aura, then blasts it off its feet with red chaos magic and opens a ring of sparks"><br>
<sub>Heat vision, web shot, ice, power-up aura, chaos magic and a spark portal.</sub></p>

| Effect | What you see |
|---|---|
| **Heat vision** | beams from the eyes that burn what they touch |
| **Web shot** | a web line from the wrist that sticks with a splat |
| **Ice** | a freezing beam, then crystals grow from the ground |
| **Power-up aura** | flames of light rising around the body |
| **Chaos magic** | red swirls round the hands, thrown as a stream |
| **Spark portal** | a ring of flying sparks that opens onto another place |
| **Super punch** | a glowing fist that lands with a burst of air |
| **Shrink and grow** | ant-sized or giant, then back |
| **Flying** | lifts off the ground, hovers and lands |
| **Invisible** | the background shows through, bent like glass |
| **Time freeze** | everyone stops except one person |
| **Tracking** | powers and wounds follow a hand or a body by themselves |
| **Damage** | attacks leave a burning wound that follows the target, with sparks and flying pieces |
| **Camera shake** | on its own or with any hit |

**Background and light**

<p align="center"><img src="docs/backgrounds.webp" width="800" alt="A hero on a green screen, then in a desert, in snow under northern lights, on a lava world and on a planet with a ringed neighbour"><br>
<sub>One green-screen clip in four places. The hero takes on the light of each one.</sub></p>

- Cut a person out of a clip, with or without a green screen.
- Swap the place behind them for a picture, a video or a colour, or just blur it or turn it to night.
- The person takes on the light and colour of the new place, and can cast a shadow on its ground.
- Many effects can go *behind* the person.

All settings: [effects guide](core/vfx/README.md).

## Clip editor

<p align="center"><img src="docs/editor.webp" width="800" alt="Six shots cut together with whip, burn, glitch, zoom and iris transitions and big word-by-word captions"><br>
<sub>Six shots, five transitions and captions, cut to a beat. This loop has no sound.</sub></p>

Turn clips, photos and finished effects into one video:

- **18 transitions**, from a plain dissolve to whip, glitch and burn
- **Camera moves** inside a shot: snap zooms, close-ups, reveals, handheld shake, camera flash
- **Speed ramps** and colour looks, including a red and black title sequence
- **7 caption styles**, word by word, timed to the speech
- **Cuts on the beat** of your music, which gets quieter when someone speaks
- upright, square or wide

All settings: [clip editor guide](core/edit/README.md).

## How to use

You need Node 20+, ffmpeg 7+, Python 3.11+ (or [uv](https://docs.astral.sh/uv/)) and a coding agent. The steps below use [Claude Code](https://claude.com/claude-code). Ubuntu 24.04 ships ffmpeg 6.1, which is too old: use a [static build](https://johnvansickle.com/ffmpeg/).

### Option 1: clone this repo

```sh
git clone --depth 1 https://github.com/shaikhazim14103/filmanvil.git filmanvil
cd filmanvil
claude
```

`--depth 1` skips the old history, so the download is about 100 MB. Then ask for what you want and give the path to your clip. The agent installs the rest. Everything it makes goes into `films/<name>/`.

### Option 2: install as a skill

```sh
claude plugin marketplace add shaikhazim14103/filmanvil --sparse .claude-plugin plugin
claude plugin install filmanvil@filmanvil
```

- Keep the `--sparse` part: it fetches only the small plugin. Without it the whole library is downloaded, which can run into Claude Code's two-minute limit.
- On first use it downloads the guides, tools and style prompts to `~/filmanvil`, shared by all your films.
- Each project goes in the folder you started from.
- For other agents, copy [`plugin/skills/filmanvil/`](plugin/skills/filmanvil/) into their skills folder.

### Without an agent

The tools are plain commands. From the repo folder, put an energy blast on a clip:

```sh
sh plugin/skills/filmanvil/scripts/setup.sh deps          # once
node tools/vfx.mjs new my-clip.mp4 films/blast             # take the clip in
node tools/vfx.mjs look films/blast 1 2 3 --raw            # stills with a position grid
```

Write the effect in `films/blast/vfx.json`. Positions are fractions of the picture, across and down:

```json
{
 "grade": "cinematic",
 "effects": [{ "type": "blast", "t": 2.4, "from": [0.47, 0.49], "to": [0.83, 0.56] }]
}
```

```sh
node tools/vfx.mjs look films/blast 2 2.5 3                # check it
node tools/vfx.mjs render films/blast                      # → films/blast/my-clip-vfx.mp4
```

Cutting people out without a green screen needs one extra model, downloaded once: `sh tools/fetch.sh cutout` (15 MB, GPL-3.0, kept out of this repo).

### Film it right

- **Use a tripod.** Effects stay where you put them, and a new background doesn't follow a moving camera.
- **Film a few empty seconds** in the same take. Teleport, disintegrate and super speed need the view without the person.
- **Soft, even light** works best with a new background. Hard shadows on a face can't be removed.
- Hair, fingers and very fast movement are the hardest to cut out cleanly.
- Some effects flash brightly. Take care with viewers who are sensitive to flashes.

## Also inside: 100 film styles

No footage? FilmAnvil can also make a whole film from an idea: watercolor, 1920s silent film, pixel RPG, satellite briefing and 63 more, with its own picture, music and narration.

![All styles](docs/cover.jpg)

> Make a 45-second film in the **watercolor** style about the coffee farm my family runs. Warm female narrator.

> Make a 40-second **LiDAR Survey** film about the old quarry in the hills behind our town, from public laser-scan data.

Name the style in English or Chinese; the [style index](styles/README.md) lists them all, and the [gallery below](#the-styles) shows a frame of each.

Not sure yet? With the skill installed, type `/filmanvil:filmanvil` and nothing else. It asks which language to use, then what you'd like to do.

It asks you once, up front:

- anything it can't decide about your topic;
- whether you have your own **voice, music or other material**;
- whether you want to see a **storyboard** first. Say yes and it stops once to show you the key shots in the real style; otherwise it goes straight to the finished film.

A film takes an agent about 30–60 minutes and a fair amount of tokens. The default is 1920×1080 at 24 fps; other sizes on request.

Before delivery, each film goes through a [quality gate](qa/README.md): blank frames, reading time, loudness, music covering the voice, and a visual checklist. It has been tested on [12 of the 100 styles](qa/FLAGSHIP_STYLES.md) so far.

### Make a style your own

<details>
<summary>Change a library style, or start from a blank page</summary>

Everyone wants something different: their own brand colours, logo, characters, the tone of their channel. Now you can change a library style into one that's only yours, or make one from a blank page that the library doesn't have.

<table><tr>
<td width="50%" valign="top"><img src="docs/my-style-before.jpg" alt="A library style: Swiss Motion Graphics"><br><b>A library style</b> · Swiss Motion Graphics<br><sub>A flat grid, one signal colour, every move on the beat.</sub></td>
<td width="50%" valign="top"><img src="docs/my-style-after.jpg" alt="My style: Material Grid"><br><b>My style</b> · Material Grid<br><sub>The Swiss grid, beat and type kept, the shapes made of clay, plastic, felt, glass and chrome: from above it reads as a poster, one tilt and it's a table of objects.</sub></td>
</tr></table>

**Two ways in.** Pick one after starting the skill, or say it in one line:

> I want to change the **Ukiyo-e** style into my own version.

> Start from a blank page: a chalk-on-blackboard style, warm and slow.

- **Change a library style**: it lists every style with the gallery link, and you type the one to change.
- **Start from a blank page**: describe the look in your own words, or share a picture or a film you like. Claude picks the closest library style as the technique base, tells you why, and you agree or pick another.

**Then five steps:**

1. **Plan it one question at a time.** Each question has a few options, the recommended one first, with the reason. Roughly:
   - what it's for: what kind of films, which platform (vertical feeds want 1080×1920 or 1080×1440), any brand colours, logo, fonts or recurring characters;
   - what to change: for a library style it first sorts the style into three groups, **safe to change** (palette, type, pace, sound, signature moves), **changes its character** (materials and rendering, the colour logic, camera grammar) and **can't change** (the style's essence: change that and it's a different style);
   - which way to take each part, and last, a name.

   Vague is fine: say "more premium" or "livelier" and it turns that into concrete changes to pick from. Too slow? Choose "free conversation", the last option on every question, and just talk it through; say "you decide" at any point and it fills in the rest with its recommendations. At most five changes a round when changing a library style; everything is drawn in code, no image generation.
2. **Review the summary.** Each part before, after, and what it costs. Nothing is written until you agree.
3. **See one style frame first**, drawn with the real code. When you changed a library style, the same frame is rendered in the original too, side by side: original left, yours right. Say what's off; if it still isn't right after two rounds, it says so and suggests a closer base.
4. **A 15–30 second demo film.** Every change is on screen, with music and sound effects. It checks the film and fixes it once before handing it over.
5. **Keep it when you're happy.** It asks: keep it as my style, another round, or not now. Until you say yes, everything stays in that project's folder.

Once kept, the style lives in `~/filmanvil-my-styles/<name>/`, shaped like a library style: the style prompt, what changed, the demo film and its source, so later films can reuse the techniques. Then name it like any other style: *"Make a 30-second film in my **Night Ukiyo-e** style about…"*. When you pick a style, your own are listed first.

Library updates and reinstalling never touch them. When the base style is updated later, Claude mentions it once and asks whether to bring the useful fixes into your copy. The steps Claude follows are in [`MY-STYLES.md`](MY-STYLES.md).

</details>

## Update or uninstall

Update, then restart Claude Code (the library in `~/filmanvil` updates itself on the next film):

```sh
claude plugin marketplace update filmanvil && claude plugin update filmanvil@filmanvil
```

After an update, ask for a film as usual; to make a style your own, see [above](#make-a-style-your-own).

Uninstall, then delete `~/filmanvil`:

```sh
claude plugin uninstall filmanvil@filmanvil
```

Your own styles in `~/filmanvil-my-styles/` stay through updates and uninstalls; delete that folder yourself if you don't want them.

If a step stays stuck, see `MANUAL.md`'s FAQ, or just paste the error to Claude.

## The styles

<details>
<summary><b>Show all 100 styles</b> (click a frame for its <code>STYLE.md</code>)</summary>

<!-- styles:start -->

### Edit & Documentary

<table>
<tr>
<td width="33%" valign="top"><a href="styles/caption-news/STYLE.md"><img src="docs/frames/caption-news.jpg" alt="Caption News"></a><br><b>Caption News</b><br><i>The Bee Ledger</i><br><sub>America lost 1.3 million bee colonies, yet the count rose 6 %: a news short that works with the sound off.</sub></td>
<td width="33%" valign="top"><a href="styles/newsreel/STYLE.md"><img src="docs/frames/newsreel.jpg" alt="1920s Newsreel"></a><br><b>1920s Newsreel</b><br><i>Knock-Knee Alert</i><br><sub>1926: the papers say the Charleston will ruin America&#x27;s knees; at Ford&#x27;s own picnic the kids dance it anyway.</sub></td>
<td width="33%" valign="top"><a href="styles/countdown/STYLE.md"><img src="docs/frames/countdown.jpg" alt="Live Countdown Split-screen"></a><br><b>Live Countdown Split-screen</b><br><i>Counting Itself Down</i><br><sub>The last minute of the Artemis II launch, uncut: one cell opens to nine, and they merge into one at ignition.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/city-symphony/STYLE.md"><img src="docs/frames/city-symphony.jpg" alt="City Symphony"></a><br><b>City Symphony</b><br><i>One Day in New York</i><br><sub>One day in New York in time-lapse: rivers of light, a grid on the sixteenths, 1899 beside today.</sub></td>
<td width="33%" valign="top"><a href="styles/visual-investigation/STYLE.md"><img src="docs/frames/visual-investigation.jpg" alt="Visual Investigation"></a><br><b>Visual Investigation</b><br><i>The Hindenburg: Four Minutes, 32 Seconds</i><br><sub>Newsreel, photos, testimony and the 1937 inquiry on one clock: five sources point to the same spot.</sub></td>
<td width="33%" valign="top"><a href="styles/kino-montage/STYLE.md"><img src="docs/frames/kino-montage.jpg" alt="Constructivist Montage"></a><br><b>Constructivist Montage</b><br><i>410 Days</i><br><sub>The Empire State&#x27;s 1931 brochure credits its builders; the site film and Hine&#x27;s photos answer: 2,500 a day.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/telestrator/STYLE.md"><img src="docs/frames/telestrator.jpg" alt="Sports Telestrator"></a><br><b>Sports Telestrator</b><br><i>Freeze Frame</i><br><sub>Down 3–0 at half-time, Fenerbahçe scored three in 12 minutes: freeze, draw, split screen, shot map.</sub></td>
<td width="33%" valign="top"><a href="styles/news-package/STYLE.md"><img src="docs/frames/news-package.jpg" alt="Broadcast News Package"></a><br><b>Broadcast News Package</b><br><i>The Week in AI</i><br><sub>Four AI stories from one week in a full on-air package: rundown, headline strap, price board, spec card.</sub></td>
<td width="33%" valign="top"><a href="styles/viral-explainer/STYLE.md"><img src="docs/frames/viral-explainer.jpg" alt="Viral Explainer"></a><br><b>Viral Explainer</b><br><i>Signal Cut</i><br><sub>A dark map of undersea cables; one anchor drags, a red cut flares, and a country drops offline — the feed-native way to explain why.</sub></td>
</tr>
</table>

### Painting & Illustration

<table>
<tr>
<td width="33%" valign="top"><a href="styles/crayon-book/STYLE.md"><img src="docs/frames/crayon-book.jpg" alt="Crayon Picture Book"></a><br><b>Crayon Picture Book</b><br><i>The Moon Can&#x27;t Sleep</i><br><sub>The moon can&#x27;t sleep, so a little girl climbs onto the roof to sing it a lullaby.</sub></td>
<td width="33%" valign="top"><a href="styles/watercolor/STYLE.md"><img src="docs/frames/watercolor.jpg" alt="Watercolor Brush"></a><br><b>Watercolor Brush</b><br><i>Follow the Rain</i><br><sub>Follow the rain from Australia&#x27;s red desert heart to its green coast in one unbroken painted walk.</sub></td>
<td width="33%" valign="top"><a href="styles/impasto/STYLE.md"><img src="docs/frames/impasto.jpg" alt="Impasto Oil Painting"></a><br><b>Impasto Oil Painting</b><br><i>The Colour of Rain</i><br><sub>In a grey, rainy square one red umbrella opens, and a waltz paints the whole plaza in colour.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/urban-sketch/STYLE.md"><img src="docs/frames/urban-sketch.jpg" alt="Urban Sketch · Pen &amp; Wash"></a><br><b>Urban Sketch · Pen &amp; Wash</b><br><i>Where the Wind Went</i><br><sub>A park that is only a pen sketch; wherever the wind carries her straw hat, colour follows.</sub></td>
<td width="33%" valign="top"><a href="styles/colored-pencil/STYLE.md"><img src="docs/frames/colored-pencil.jpg" alt="Colored-Pencil Science Illustration"></a><br><b>Colored-Pencil Science Illustration</b><br><i>The Other Half</i><br><sub>Do trees feed each other? A pencil drawing sinks below the grass, follows one grain of sugar along a fungal thread to the next tree, and pulls back over a whole wood joined underground.</sub></td>
</tr>
</table>

### Sketch & Board

<table>
<tr>
<td width="33%" valign="top"><a href="styles/one-line/STYLE.md"><img src="docs/frames/one-line.jpg" alt="One-line Drawing"></a><br><b>One-line Drawing</b><br><i>The Line That Never Lifted</i><br><sub>One unbroken line draws a whole life, then the pen passes to a child.</sub></td>
<td width="33%" valign="top"><a href="styles/whiteboard/STYLE.md"><img src="docs/frames/whiteboard.jpg" alt="Whiteboard Explainer"></a><br><b>Whiteboard Explainer</b><br><i>Einstein in Your Pocket</i><br><sub>How your phone knows where you are: GPS, atomic clocks, and the 38 microseconds relativity adds every day.</sub></td>
<td width="33%" valign="top"><a href="styles/chalkboard/STYLE.md"><img src="docs/frames/chalkboard.jpg" alt="Chalkboard"></a><br><b>Chalkboard</b><br><i>The Story of Chinese Characters</i><br><sub>Chalk writes a popular claim about two characters, wipes it, and traces 射 back three thousand years.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/sketchnote/STYLE.md"><img src="docs/frames/sketchnote.jpg" alt="Sketchnote"></a><br><b>Sketchnote</b><br><i>How Bees Make Honey</i><br><sub>One bee makes 1/12 of a teaspoon of honey in her life; the pen follows one yellow drop from flower to jar until the whole page is a poster.</sub></td>
<td width="33%" valign="top"><a href="styles/stick-explainer/STYLE.md"><img src="docs/frames/stick-explainer.jpg" alt="Stick-figure Explainer"></a><br><b>Stick-figure Explainer</b><br><i>Six Hands Away</i><br><sub>A chain of hands from you to a stranger: tested with letters in 1967, explained by rings that outgrow the Earth, closed around the globe.</sub></td>
<td width="33%" valign="top"><a href="styles/ipad-sketch/STYLE.md"><img src="docs/frames/ipad-sketch.jpg" alt="Tablet Sketch Explainer"></a><br><b>Tablet Sketch Explainer</b><br><i>From Cherry to Cup</i><br><sub>The coffee in your cup turns into a red cherry, then walks back to the cup: ripening, drying, roasting and grinding, one colour change at a time on a single pencil page.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/marker-paper/STYLE.md"><img src="docs/frames/marker-paper.jpg" alt="Marker on Paper"></a><br><b>Marker on Paper</b><br><i>How Far Can You See?</i><br><sub>A felt-tip marker works out how far the horizon is from a beach, then shows that climbing a hundred times higher only lets you see ten times farther.</sub></td>
</tr>
</table>

### Traditional Crafts

<table>
<tr>
<td width="33%" valign="top"><a href="styles/ink-wash/STYLE.md"><img src="docs/frames/ink-wash.jpg" alt="Chinese Ink Wash"></a><br><b>Chinese Ink Wash</b><br><i>The Swordsman and the River</i><br><sub>A swordsman crosses the river on the water and splits the current with a single stroke.</sub></td>
<td width="33%" valign="top"><a href="styles/shadow-puppet/STYLE.md"><img src="docs/frames/shadow-puppet.jpg" alt="Shadow Puppetry"></a><br><b>Shadow Puppetry</b><br><i>Hou Yi Shoots the Suns</i><br><sub>Ten suns scorch the earth until the archer Hou Yi draws his bow, told with leather puppets on a lit screen.</sub></td>
<td width="33%" valign="top"><a href="styles/ukiyoe/STYLE.md"><img src="docs/frames/ukiyoe.jpg" alt="Ukiyo-e"></a><br><b>Ukiyo-e</b><br><i>Toward the Mountain</i><br><sub>A traveller walks toward a distant mountain; every shot is a woodblock print, a great wave at the climax, the mountain and the whole scroll at the end.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/papercut-red/STYLE.md"><img src="docs/frames/papercut-red.jpg" alt="Red Paper-cut"></a><br><b>Red Paper-cut</b><br><i>Nian Comes to Town</i><br><sub>On New Year&#x27;s Eve the beast Nian comes to town, and one girl&#x27;s giant paper-cut lights up the village to scare it off.</sub></td>
<td width="33%" valign="top"><a href="styles/paper-lantern/STYLE.md"><img src="docs/frames/paper-lantern.jpg" alt="Paper-cut Lightbox"></a><br><b>Paper-cut Lightbox</b><br><i>The Last Night Train</i><br><sub>An old night train makes its last run, from a snowy mountain halt through a long tunnel to the sea, its lit windows going out one by one at the end of the line.</sub></td>
<td width="33%" valign="top"><a href="styles/stained-glass/STYLE.md"><img src="docs/frames/stained-glass.jpg" alt="Stained Glass"></a><br><b>Stained Glass</b><br><i>The Dragon of the East Window</i><br><sub>Sunlight crosses a cathedral window from dawn to dusk, waking each pane of a knight-and-dragon tale.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/gilded-illumination/STYLE.md"><img src="docs/frames/gilded-illumination.jpg" alt="Gilded Illumination"></a><br><b>Gilded Illumination</b><br><i>Borrowed Light</i><br><sub>In a painted world where only gold shines, the sun goes out; a girl carries the last lamp up the mountain and gives it its light back.</sub></td>
</tr>
</table>

### Print & Printmaking

<table>
<tr>
<td width="33%" valign="top"><a href="styles/risograph/STYLE.md"><img src="docs/frames/risograph.jpg" alt="Risograph Print"></a><br><b>Risograph Print</b><br><i>Sunday Ride</i><br><sub>A Sunday-morning bike ride through the city — bakery, park, riverside — each stop adding an ink until three misregistered plates overprint.</sub></td>
<td width="33%" valign="top"><a href="styles/halftone-dossier/STYLE.md"><img src="docs/frames/halftone-dossier.jpg" alt="Halftone Dossier"></a><br><b>Halftone Dossier</b><br><i>Case File: Chubby</i><br><sub>A chubby orange cat stands trial for testing gravity and 4 a.m. parkour, and walks free.</sub></td>
<td width="33%" valign="top"><a href="styles/woodcut/STYLE.md"><img src="docs/frames/woodcut.jpg" alt="Woodcut Print"></a><br><b>Woodcut Print</b><br><i>The Bell Founder</i><br><sub>A village spends a whole winter casting one bell; the first time it rings, the snow stops.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/engraving/STYLE.md"><img src="docs/frames/engraving.jpg" alt="Copperplate Engraving"></a><br><b>Copperplate Engraving</b><br><i>The Honeybee, Plate VII</i><br><sub>A natural-history plate engraves itself: the burin cuts the copper, the bee builds up line by line, and a watercolour wash brings it to life.</sub></td>
<td width="33%" valign="top"><a href="styles/silkscreen-poster/STYLE.md"><img src="docs/frames/silkscreen-poster.jpg" alt="Silkscreen Travel Poster"></a><br><b>Silkscreen Travel Poster</b><br><i>The Long Way Home</i><br><sub>A traveller crosses the world one full-bleed screen print at a time, a ticket stub counting the distance from home, until the far side turns into the way back.</sub></td>
<td width="33%" valign="top"><a href="styles/printed-long-take/STYLE.md"><img src="docs/frames/printed-long-take.jpg" alt="Scratchboard Long Take"></a><br><b>Scratchboard Long Take</b><br><i>Thirty-Three Cranes</i><br><sub>Red-crowned cranes in a Hokkaido valley, one scratchboard take, counted back from 33 to 1,927.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pop-art/STYLE.md"><img src="docs/frames/pop-art.jpg" alt="Pop Art"></a><br><b>Pop Art</b><br><i>The Same Banana</i><br><sub>Almost every banana in the shops is one plant, copied: a wall of identical prints, an old banana eaten black by dots, and a wave of colour that turns into many bananas.</sub></td>
<td width="33%" valign="top"><a href="styles/vintage-collage/STYLE.md"><img src="docs/frames/vintage-collage.jpg" alt="Vintage Engraving Collage"></a><br><b>Vintage Engraving Collage</b><br><i>The Inverted Jenny</i><br><sub>A 1918 airmail sheet printed with its plane upside down: bought for $24, cut up and scattered, and number 66 is still missing.</sub></td>
</tr>
</table>

### Graphic & Type

<table>
<tr>
<td width="33%" valign="top"><a href="styles/swiss-motion/STYLE.md"><img src="docs/frames/swiss-motion.jpg" alt="Swiss Motion Graphics"></a><br><b>Swiss Motion Graphics</b><br><i>Five Rules for a Poster</i><br><sub>A concert poster lays itself out by five Swiss design rules; the fifth is to break just one.</sub></td>
<td width="33%" valign="top"><a href="styles/spy-titles/STYLE.md"><img src="docs/frames/spy-titles.jpg" alt="60s Spy Title Sequence"></a><br><b>60s Spy Title Sequence</b><br><i>The Velvet Cipher</i><br><sub>Opening titles for an imaginary 1964 spy film: a chase for a stolen key until the shapes lock into the title.</sub></td>
<td width="33%" valign="top"><a href="styles/art-deco/STYLE.md"><img src="docs/frames/art-deco.jpg" alt="Art Deco"></a><br><b>Art Deco</b><br><i>Midnight at the Starlight Hotel</i><br><sub>A grand hotel, 1930: a bellboy races lifts and revolving doors to deliver one letter before midnight.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pictogram-motion/STYLE.md"><img src="docs/frames/pictogram-motion.jpg" alt="Pictogram Motion"></a><br><b>Pictogram Motion</b><br><i>Left Behind</i><br><sub>A yellow umbrella left on a bus waits out a sunny day on the lost-property shelf, then opens with 312 others when the storm comes back: objects, vehicles, weather and signs as beat-locked geometric pictograms.</sub></td>
<td width="33%" valign="top"><a href="styles/bauhaus-shapes/STYLE.md"><img src="docs/frames/bauhaus-shapes.jpg" alt="Bauhaus Shapes"></a><br><b>Bauhaus Shapes</b><br><i>COMPOUND</i><br><sub>One dot doubles every ten years: 128 after seventy, 6.02 without compounding, and the last ten years are worth all the rest.</sub></td>
<td width="33%" valign="top"><a href="styles/flat-space-explainer/STYLE.md"><img src="docs/frames/flat-space-explainer.jpg" alt="Scale Zoom Explainer"></a><br><b>Scale Zoom Explainer</b><br><i>The Long Way Down</i><br><sub>A little probe whose eye is a zoom lens fires a dotted sight line at each next stop and takes us from the Milky Way down to a virus.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/text-flash-cuts/STYLE.md"><img src="docs/frames/text-flash-cuts.jpg" alt="Text Flash Cuts"></a><br><b>Text Flash Cuts</b><br><i>Behind You</i><br><sub>A letter, a phone call, a wall of windows, thirteen steps: the girl who told him not to look back is always one step closer, until she turns her head.</sub></td>
<td width="33%" valign="top"><a href="styles/silhouette-rhythm/STYLE.md"><img src="docs/frames/silhouette-rhythm.jpg" alt="Silhouette Rhythm"></a><br><b>Silhouette Rhythm</b><br><i>Half a Beat</i><br><sub>A flock of flamingos moves on every beat, and one young bird is always half a beat late; the ripples the others left on the water teach it the beat.</sub></td>
</tr>
</table>

### Line Diagrams

<table>
<tr>
<td width="33%" valign="top"><a href="styles/blueprint/STYLE.md"><img src="docs/frames/blueprint.jpg" alt="Blueprint"></a><br><b>Blueprint</b><br><i>Patent Pending: The Cloud Catcher</i><br><sub>An inventor&#x27;s blueprint draws, explodes and assembles a cloud-catching machine, and its revision cloud starts to rain.</sub></td>
<td width="33%" valign="top"><a href="styles/iso-infographic/STYLE.md"><img src="docs/frames/iso-infographic.jpg" alt="Isometric Infographic"></a><br><b>Isometric Infographic</b><br><i>From Bean to Cup</i><br><sub>A coffee&#x27;s journey from the plantation to your hands, across one isometric world.</sub></td>
<td width="33%" valign="top"><a href="styles/teardown/STYLE.md"><img src="docs/frames/teardown.jpg" alt="Exploded Teardown"></a><br><b>Exploded Teardown</b><br><i>21 Keys, Opened</i><br><sub>Half an open-source keyboard comes apart in one orbit, down to the chip, then closes with its real dimensions.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/hardcore-info/STYLE.md"><img src="docs/frames/hardcore-info.jpg" alt="Line-Art Cutaway"></a><br><b>Line-Art Cutaway</b><br><i>Where Is Your Phone&#x27;s Antenna?</i><br><sub>A phone loses signal when held by the corner; taken apart, its metal frame turns out to be the antenna, cut into pieces your hand can bridge.</sub></td>
<td width="33%" valign="top"><a href="styles/precise-mechanism/STYLE.md"><img src="docs/frames/precise-mechanism.jpg" alt="Color-Coded Mechanism"></a><br><b>Color-Coded Mechanism</b><br><i>Three Systems Keep the Time</i><br><sub>A watch with no battery is cut open: its three systems are dyed one by one, the train races when the escapement is pulled out, and one slowed tick lets it all out again.</sub></td>
<td width="33%" valign="top"><a href="styles/instruction-manual/STYLE.md"><img src="docs/frames/instruction-manual.jpg" alt="Instruction Manual Art"></a><br><b>Instruction Manual Art</b><br><i>Step Ten</i><br><sub>Two first-timers build a crib from a flat-pack manual, ten steps on one 45° page; step ten was never in the manual.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/pen-plotter/STYLE.md"><img src="docs/frames/pen-plotter.jpg" alt="Pen Plotter"></a><br><b>Pen Plotter</b><br><i>8848.86</i><br><sub>At night under a desk lamp, a pen plotter draws Mount Qomolangma from real elevation data with four pens, and writes its height last.</sub></td>
<td width="33%" valign="top"><a href="styles/assembly-line-diagram/STYLE.md"><img src="docs/frames/assembly-line-diagram.jpg" alt="Assembly-Line Diagram"></a><br><b>Assembly-Line Diagram</b><br><i>The Disassembly Line</i><br><sub>A body cut open as a factory that runs backwards: a 12:30 sandwich is taken apart station by station, and six hours later it runs for the bus.</sub></td>
</tr>
</table>

### Cartoons

<table>
<tr>
<td width="33%" valign="top"><a href="styles/rubber-hose/STYLE.md"><img src="docs/frames/rubber-hose.jpg" alt="1930s Rubber Hose Cartoon"></a><br><b>1930s Rubber Hose Cartoon</b><br><i>Coffee Cup Chase</i><br><sub>A coffee cup chases a runaway sugar cube around the kitchen, 1930s-cartoon style.</sub></td>
<td width="33%" valign="top"><a href="styles/cel-anime-80s/STYLE.md"><img src="docs/frames/cel-anime-80s.jpg" alt="80s Cel Anime"></a><br><b>80s Cel Anime</b><br><i>City Lights, 1987</i><br><sub>A courier girl rides through a rain-soaked neon city to deliver a tape before the dawn launch.</sub></td>
<td width="33%" valign="top"><a href="styles/scifi-toon/STYLE.md"><img src="docs/frames/scifi-toon.jpg" alt="Sci-Fi Sitcom Toon"></a><br><b>Sci-Fi Sitcom Toon</b><br><i>Coffee Run</i><br><sub>A jaded genius opens a portal just to buy coffee and tumbles through ever-stranger universes.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/midcentury-toon/STYLE.md"><img src="docs/frames/midcentury-toon.jpg" alt="Mid-century Cartoon"></a><br><b>Mid-century Cartoon</b><br><i>Meet Pip</i><br><sub>A robot vacuum set up in three steps, told like a 1950s classroom film.</sub></td>
<td width="33%" valign="top"><a href="styles/comic-history/STYLE.md"><img src="docs/frames/comic-history.jpg" alt="Comic History Cartoon"></a><br><b>Comic History Cartoon</b><br><i>One Piece of Paper</i><br><sub>Alsace-Lorraine changed hands four times between 1871 and 1945: each time someone tore off the paper and pasted a new piece, and the woman living on it never moved.</sub></td>
<td width="33%" valign="top"><a href="styles/manga-panels/STYLE.md"><img src="docs/frames/manga-panels.jpg" alt="Manga Panels"></a><br><b>Manga Panels</b><br><i>KOMA ONE: Thirty Frames a Second</i><br><sub>A street photographer chases a running light to the moment the pigeons rise; her pocket camera splits that second into thirty panels.</sub></td>
</tr>
</table>

### Games

<table>
<tr>
<td width="33%" valign="top"><a href="styles/pixel-rpg/STYLE.md"><img src="docs/frames/pixel-rpg.jpg" alt="16-bit Pixel RPG"></a><br><b>16-bit Pixel RPG</b><br><i>The Last Save Point</i><br><sub>At the final boss door a hero saves the game, and the save screen replays the whole journey.</sub></td>
<td width="33%" valign="top"><a href="styles/hd-2d/STYLE.md"><img src="docs/frames/hd-2d.jpg" alt="2.5D Pixel Art"></a><br><b>2.5D Pixel Art</b><br><i>The Lampbearer</i><br><sub>The lighthouse goes dark; a girl carries the last flame through a night forest and up the storm cliffs.</sub></td>
<td width="33%" valign="top"><a href="styles/microgame/STYLE.md"><img src="docs/frames/microgame.jpg" alt="Microgame Frenzy"></a><br><b>Microgame Frenzy</b><br><i>Five-Second Astronaut</i><br><sub>A clumsy cadet survives a five-second boot camp, faster and faster, until the boss: landing home.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/game-show/STYLE.md"><img src="docs/frames/game-show.jpg" alt="Rhythm Game Show"></a><br><b>Rhythm Game Show</b><br><i>Rhythm of AI, 1997 → 2026</i><br><sub>The history of AI as a rhythm game: models take the stage on the beat, and a report card closes the show.</sub></td>
</tr>
</table>

### Film & Tape

<table>
<tr>
<td width="33%" valign="top"><a href="styles/ascii-crt/STYLE.md"><img src="docs/frames/ascii-crt.jpg" alt="CRT ASCII Terminal"></a><br><b>CRT ASCII Terminal</b><br><i>Tranquility.log</i><br><sub>A moon-base AI wakes after forty years to a signal from Earth, and replies by drawing “home” in characters.</sub></td>
<td width="33%" valign="top"><a href="styles/silent-film/STYLE.md"><img src="docs/frames/silent-film.jpg" alt="1920s Silent Film"></a><br><b>1920s Silent Film</b><br><i>The Runaway Loaf</i><br><sub>A baker&#x27;s boy chases a runaway loaf downhill, then breaks it in half for a hungry girl.</sub></td>
<td width="33%" valign="top"><a href="styles/backrooms/STYLE.md"><img src="docs/frames/backrooms.jpg" alt="Liminal Found Footage"></a><br><b>Liminal Found Footage</b><br><i>Night Shift Orientation</i><br><sub>A new night-shift hire films their first night in an endless yellow office, following the rules on the wall.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/scratch-film/STYLE.md"><img src="docs/frames/scratch-film.jpg" alt="Scratch Film"></a><br><b>Scratch Film</b><br><i>The Night Climb</i><br><sub>A finger-long lanternfish climbs half a kilometre in the dark, hides its shadow with its own lights, and turns out to be one of countless animals rising every night.</sub></td>
<td width="33%" valign="top"><a href="styles/double-exposure/STYLE.md"><img src="docs/frames/double-exposure.jpg" alt="Double Exposure"></a><br><b>Double Exposure</b><br><i>Mountains and Seas</i><br><sub>From the mountains to the sea as night falls: a stag, a wolf, an eagle, a salmon and a whale, each carrying its own place inside its silhouette, until the whale&#x27;s harbour lands on the real shore.</sub></td>
</tr>
</table>

### Screens & Interfaces

<table>
<tr>
<td width="33%" valign="top"><a href="styles/dark-keynote/STYLE.md"><img src="docs/frames/dark-keynote.jpg" alt="Dark Tech Keynote"></a><br><b>Dark Tech Keynote</b><br><i>Room to Think</i><br><sub>Launch film for Tidy, a fictional app: one buried cursor snaps hundreds of windows back into place.</sub></td>
<td width="33%" valign="top"><a href="styles/living-screencast/STYLE.md"><img src="docs/frames/living-screencast.jpg" alt="Mascot Screencast"></a><br><b>Mascot Screencast</b><br><i>Clawd Moves In</i><br><sub>Clawd hops out of the terminal into the Claude app and acts out plan mode and self-checks in one take.</sub></td>
<td width="33%" valign="top"><a href="styles/hologram-hud/STYLE.md"><img src="docs/frames/hologram-hud.jpg" alt="Sci-fi Hologram HUD"></a><br><b>Sci-fi Hologram HUD</b><br><i>Volt · Spec Scan</i><br><sub>An e-bike is scanned into a hologram; target boxes lock onto the battery, motor and brakes.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/desktop-flythrough/STYLE.md"><img src="docs/frames/desktop-flythrough.jpg" alt="Tabletop App Flythrough"></a><br><b>Tabletop App Flythrough</b><br><i>Before the Ding</i><br><sub>A cat photo hops across app cards on a sunlit desk, from one phone to a friend&#x27;s.</sub></td>
<td width="33%" valign="top"><a href="styles/spreadsheet/STYLE.md"><img src="docs/frames/spreadsheet.jpg" alt="Spreadsheet Film"></a><br><b>Spreadsheet Film</b><br><i>The Hidden Column</i><br><sub>The total says treatment B; unhide the stone-size columns and A wins every group. Simpson&#x27;s paradox told in one sheet, 1 cell = 1 patient.</sub></td>
<td width="33%" valign="top"><a href="styles/one-bit-dither/STYLE.md"><img src="docs/frames/one-bit-dither.jpg" alt="1-bit Dither"></a><br><b>1-bit Dither</b><br><i>The Moon&#x27;s Fax</i><br><sub>February 1966: the first close-up of the Moon arrives at an English radio telescope as a newspaper fax, printed one line at a time in two inks, a day early and stretched too tall.</sub></td>
</tr>
</table>

### Light & Lines

<table>
<tr>
<td width="33%" valign="top"><a href="styles/circuit-board/STYLE.md"><img src="docs/frames/circuit-board.jpg" alt="Circuit Board"></a><br><b>Circuit Board</b><br><i>Seven Milliseconds</i><br><sub>Rivers become copper traces as current runs 2,080 km from a dam to a phone charger.</sub></td>
<td width="33%" valign="top"><a href="styles/firefly-pointillism/STYLE.md"><img src="docs/frames/firefly-pointillism.jpg" alt="Firefly Pointillism"></a><br><b>Firefly Pointillism</b><br><i>Shine Back</i><br><sub>A firefly&#x27;s blink is a question: a girl gets her answer as a deer, loses every light in a storm, and asks the whole dark with the last one.</sub></td>
<td width="33%" valign="top"><a href="styles/flow-field/STYLE.md"><img src="docs/frames/flow-field.jpg" alt="Flow-field Wind Lines"></a><br><b>Flow-field Wind Lines</b><br><i>Typhoon Yagi over Qiongzhou</i><br><sub>Thousands of ink wind lines, computed from the best track, draw Super Typhoon Yagi: the eye opening over the South China Sea, the landfall on Hainan, the spiral coming apart in Vietnam, and a whole week folded into one last line.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/oscilloscope-math/STYLE.md"><img src="docs/frames/oscilloscope-math.jpg" alt="Oscilloscope Math"></a><br><b>Oscilloscope Math</b><br><i>The Gibbs Phenomenon</i><br><sub>How do you roll a square out of circles? Spinning circles stack into a square wave, until a dive into one corner finds the 9% spike that never goes away.</sub></td>
<td width="33%" valign="top"><a href="styles/neon-tubes/STYLE.md"><img src="docs/frames/neon-tubes.jpg" alt="Neon Tubes"></a><br><b>Neon Tubes</b><br><i>Midnight Snack</i><br><sub>A neon cat goes out for the goldfish on the sign at the end of the street, cracks its bowl, and runs the fading fish home through the rain to the goblet on its own sign.</sub></td>
</tr>
</table>

### 3D & Miniature

<table>
<tr>
<td width="33%" valign="top"><a href="styles/brick-toy/STYLE.md"><img src="docs/frames/brick-toy.jpg" alt="Brick Toy"></a><br><b>Brick Toy</b><br><i>Rocket from Spare Parts</i><br><sub>A brick astronaut builds a rocket from spare parts and flies to a brick moon.</sub></td>
<td width="33%" valign="top"><a href="styles/paper-popup/STYLE.md"><img src="docs/frames/paper-popup.jpg" alt="Paper Pop-up Book"></a><br><b>Paper Pop-up Book</b><br><i>Pip&#x27;s Paper Adventure</i><br><sub>A pop-up book opens on a desk; a sprite named Pip adventures through paper worlds and jumps out into ours.</sub></td>
<td width="33%" valign="top"><a href="styles/tilt-shift/STYLE.md"><img src="docs/frames/tilt-shift.jpg" alt="Tilt-Shift Miniature"></a><br><b>Tilt-Shift Miniature</b><br><i>Toy Town Rush Hour</i><br><sub>Morning rush hour in a town that looks like a model: traffic, trains and tiny people.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/lowpoly-island/STYLE.md"><img src="docs/frames/lowpoly-island.jpg" alt="Low-poly Isometric Island"></a><br><b>Low-poly Isometric Island</b><br><i>The Island That Grew</i><br><sub>An island and its village grow tile by tile from an empty sea, each tile a note, into a starry night.</sub></td>
<td width="33%" valign="top"><a href="styles/glass-product/STYLE.md"><img src="docs/frames/glass-product.jpg" alt="Glass Product Render"></a><br><b>Glass Product Render</b><br><i>Aura — Hear the Light</i><br><sub>Unboxing and close-ups of Aura, fictional glass earbuds, in strip-light sweeps and caustics.</sub></td>
<td width="33%" valign="top"><a href="styles/memphis-diorama/STYLE.md"><img src="docs/frames/memphis-diorama.jpg" alt="Memphis Diorama"></a><br><b>Memphis Diorama</b><br><i>Four Seasons in Pomelo Town</i><br><sub>One river bend, four seasons, one take; each turns when the big tree squats and springs back.</sub><br><sub>Contributed by <a href="https://x.com/EianLu">@EianLu</a></sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/isometric-picture-book/STYLE.md"><img src="docs/frames/isometric-picture-book.jpg" alt="Isometric People Scene"></a><br><b>Isometric People Scene</b><br><i>Seventy-Two Seats</i><br><sub>Travellers board an isometric plane, and the order shows why one way is nearly twice as fast.</sub></td>
<td width="33%" valign="top"><a href="styles/crayon-world/STYLE.md"><img src="docs/frames/crayon-world.jpg" alt="Crayon World 3D"></a><br><b>Crayon World 3D</b><br><i>The Butterfly</i><br><sub>A first-person flight over a crayon village to one flower in an old man&#x27;s garden; then his eyes, and what he says.</sub><br><sub>Contributed by <a href="https://github.com/2nd1st">@2nd1st</a></sub></td>
</tr>
</table>

### Instruments & Evidence

<table>
<tr>
<td width="33%" valign="top"><a href="styles/satellite-briefing/STYLE.md"><img src="docs/frames/satellite-briefing.jpg" alt="Satellite Briefing"></a><br><b>Satellite Briefing</b><br><i>The Map Still Says Sea</i><br><sub>A satellite follows the map to the Aral Sea and finds a desert; only the part someone dammed came back.</sub></td>
<td width="33%" valign="top"><a href="styles/briefing-board/STYLE.md"><img src="docs/frames/briefing-board.jpg" alt="Engineering Briefing Board"></a><br><b>Engineering Briefing Board</b><br><i>The Ship Decides</i><br><sub>Four bridge types are tested on one briefing wall, and the ship that must pass under picks the winner.</sub></td>
<td width="33%" valign="top"><a href="styles/lidar-survey/STYLE.md"><img src="docs/frames/lidar-survey.jpg" alt="LiDAR Survey"></a><br><b>LiDAR Survey</b><br><i>The Fields Under the Forest</i><br><sub>A laser survey strips the canopy off a Connecticut forest and finds 3.4 km of old farm walls.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/microscope/STYLE.md"><img src="docs/frames/microscope.jpg" alt="Under the Microscope"></a><br><b>Under the Microscope</b><br><i>Measured Blue</i><br><sub>One continuous move from a liver slide to a single nucleus; two circles, counted pixel by pixel, differ 2.4 times in blue.</sub></td>
<td width="33%" valign="top"><a href="styles/archive-lighttable/STYLE.md"><img src="docs/frames/archive-lighttable.jpg" alt="Archive Light Table"></a><br><b>Archive Light Table</b><br><i>Two Seconds Short</i><br><sub>The telegram said 57 seconds; under a loupe, the Wrights&#x27; glass negatives and the archive say 59.</sub></td>
<td width="33%" valign="top"><a href="styles/security-xray/STYLE.md"><img src="docs/frames/security-xray.jpg" alt="Security X-ray"></a><br><b>Security X-ray</b><br><i>Night Shift at Lane 3</i><br><sub>One night at an airport screening console: a power bank, a bottle of water, and six live crabs that move in the CT.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/dark-documentary/STYLE.md"><img src="docs/frames/dark-documentary.jpg" alt="Radar Sweep Documentary"></a><br><b>Radar Sweep Documentary</b><br><i>Catching the Moon</i><br><sub>A storm at Parkes, 21 July 1969: a 64-metre dish tipped to its limit holds on and catches the moonwalk for the world.</sub></td>
<td width="33%" valign="top"><a href="styles/thermal-camera/STYLE.md"><img src="docs/frames/thermal-camera.jpg" alt="Thermal Camera"></a><br><b>Thermal Camera</b><br><i>A Building on a Winter Night</i><br><sub>A thermal camera circles an old apartment block on a snowy night: a leaking window, pipes inside the walls, a cat asleep on a warm bonnet, and the same block a year after its retrofit.</sub></td>
</tr>
</table>

### Data & Maps

<table>
<tr>
<td width="33%" valign="top"><a href="styles/dataviz/STYLE.md"><img src="docs/frames/dataviz.jpg" alt="Data Storytelling"></a><br><b>Data Storytelling</b><br><i>A Hundred Summers</i><br><sub>A hundred years of summer temperatures, where the chart itself tells the story.</sub></td>
<td width="33%" valign="top"><a href="styles/white-model/STYLE.md"><img src="docs/frames/white-model.jpg" alt="Projection-Mapped Model"></a><br><b>Projection-Mapped Model</b><br><i>How a Flattened City Grew Back</i><br><sub>A projector paints Rotterdam&#x27;s white model layer by layer, from the 1940 gap to today&#x27;s towers.</sub></td>
<td width="33%" valign="top"><a href="styles/data-physical/STYLE.md"><img src="docs/frames/data-physical.jpg" alt="Data Physicalization"></a><br><b>Data Physicalization</b><br><i>Two Spirals</i><br><sub>Twelve years of wind and solar stacked as real plates, spiralling round a walnut dial until solar overtakes.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="styles/transit-map/STYLE.md"><img src="docs/frames/transit-map.jpg" alt="Transit Map"></a><br><b>Transit Map</b><br><i>6 Kilometres</i><br><sub>A printed metro map grows from one 6 km line in 1993 to 21 lines and 906 km.</sub></td>
<td width="33%" valign="top"><a href="styles/map-explainer/STYLE.md"><img src="docs/frames/map-explainer.jpg" alt="3D Map Explainer"></a><br><b>3D Map Explainer</b><br><i>Strait of Hormuz</i><br><sub>From the globe down into the strait a fifth of the world&#x27;s oil squeezes through: two lanes, a cut through the sea floor, and pipelines that can carry only a fraction of it around.</sub></td>
<td width="33%" valign="top"><a href="styles/pip-simulation/STYLE.md"><img src="docs/frames/pip-simulation.jpg" alt="Blob Simulation"></a><br><b>Blob Simulation</b><br><i>Is Faster Better?</i><br><sub>160 flocked Pips race for beans: the fast ones eat first and run dry first, and after 20 generations the board turns blue.</sub></td>
</tr>
</table>
<!-- styles:end -->

</details>

## Credits and licence

FilmAnvil is built on [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar), an open-source project by LemoLab. The film styles and their demo films come from there. The effects tool, the clip editor, the quality gate and the style starter kits were added in FilmAnvil. Full credits: [`NOTICE.md`](NOTICE.md).

- **Code**: MIT (see [`LICENSE`](LICENSE)).
- **Guides and style documents** (every Markdown file that comes from lemo-opuscar, including each `STYLE.md`): [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), **non-commercial**. You may use them to make your own films, commercial ones included. Selling them, or building them into a commercial product or service, needs a licence from LemoLab: see [`LICENSE-UPSTREAM`](LICENSE-UPSTREAM).
- **Demo films and their stills** (in `styles/`, the gallery and the Releases): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You may share, adapt and use them commercially; credit them as [`NOTICE.md`](NOTICE.md) says, and say if you changed them.
- **Films you make with the library**: yours, no credit needed.
- **Third-party assets in the demos**: they keep their own licences (see each demo's `CREDITS`).
- **Six voice tracks are not CC BY 4.0**: the narration in Chalkboard, Circuit Board, Tabletop App Flythrough, Isometric People Scene and Scratchboard Long Take (Microsoft Edge TTS, an online service) and in Broadcast News Package (Doubao TTS, under Volcengine's terms). They are excluded from the licence above. Don't reuse them; in your own films use Kokoro (the default) or a voice you have the right to use.

You are responsible for the materials you use in your films.
