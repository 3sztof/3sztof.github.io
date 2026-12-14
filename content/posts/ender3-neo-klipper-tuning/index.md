---
title: "From 1 h 51 min to 48 min: tuning my Ender 3 V2 Neo with Klipper"
date: 2026-12-11
description: "A 2022 bed-slinger, a Raspberry Pi from the drawer, Klipper, and a coding agent I talked to while my hands were on the printer. More than twice as fast on the same Benchy, for about the price of a spool."
tags: ["3d-printing", "klipper", "hardware", "diy", "raspberry-pi", "ai", "agentic-development"]
categories: ["Posts"]
draft: false
featured: true
---

## The numbers first

Same 3DBenchy, same slicer (OrcaSlicer 2.5.3), same printer. The only change is what I learned about my machine.

| | Before (stock Creality profile) | After (my tuned profile) |
|---|---|---|
| **Benchy print time** | **1 h 51 min** | **48 min** ("fast"), 56 min ("standard") |
| Outer wall speed | 25 mm/s | 80 mm/s |
| Acceleration | 500 mm/s² | up to 4800 mm/s², with input shaping |
| Extruder steps | 8% under-extruding | calibrated, 100 mm in = 100 mm out |
| Bed corners | 0.52 mm out of level | 0.05 mm |
| Max clean flow (measured) | unknown | 14 mm³/s (printing capped at 9) |
| Pressure advance | none | 0.46 |
| Input shaper | none | X: MZV 75 Hz, Y: MZV 40 Hz |

![Benchy print time: stock vs tuned](images/chart-benchy.png)

The Benchy times are OrcaSlicer's estimates for the two profiles. Since the switch, everything I've printed with Klipper has finished close to Orca's estimate: about 8% longer on average, 2-14% across 25 jobs. The difference also matches what I see. Models I printed on the stock firmware now come off the bed in well under half the time, and you can see it in how fast the printer moves.

## Background

### The printer

<figure>
  <a href="https://www.creality.com/products/ender-3-v2-neo-3d-printer"><img src="images/ender-3-v2-neo-creality.jpg" alt="Creality Ender 3 V2 Neo 3D printer, product photo" width="800" height="800" loading="lazy" style="display: block; max-width: 420px; width: 100%; height: auto; margin-inline: auto;"></a>
  <figcaption>The Ender 3 V2 Neo. Product photo: <a href="https://www.creality.com/products/ender-3-v2-neo-3d-printer">Creality</a>.</figcaption>
</figure>

If you haven't met it: the [Ender 3 V2 Neo](https://www.creality.com/products/ender-3-v2-neo-3d-printer) is a mid-to-low-range printer from Creality, released in 2022. It's a classic open-frame "bed-slinger": the bed moves front to back, the print head moves left and right, and the build volume is 220 × 220 × 250 mm. New, it costs roughly 180 USD or 200 EUR today, and often less on sale. The Ender 3 family is one of the most popular printer lines ever made, so spare parts, upgrades, printable mods and forum answers are everywhere.

Out of the box it's a normal, medium-quality, slow printer. It's nowhere near as polished as the enclosed, one-click machines most people buy now. But it's open: standard parts, a board you can reflash and a huge community. That makes it a hacker's toy. With enough effort, you can turn it into a very good printer.

Mine is a 2022 unit with the stock board, stock hotend and bowden extruder. The hardware I added cost about 90 PLN, roughly one spool of good filament: a Capricorn PTFE tube (about 30 PLN), a new brass nozzle, and a USB accelerometer (about 60 PLN) that I used once and put back in a drawer. The Raspberry Pi was already lying around, and all the software is free and open source.

### Why bother

I love this printer. It printed fine on stock firmware, but big, long prints took forever. The Creality profile prints walls at 25 mm/s with 500 mm/s² acceleration, because it has to be safe on every machine that leaves the factory. Mine is one specific machine.

I also had a Raspberry Pi 3B in a drawer and wanted to give it a job. Klipper runs on exactly that kind of board, so I tried to give the Ender a second life. Mostly, though, it was an excuse to go back to my roots as a robotics engineer: measure a machine, understand it, and tune it, instead of copying numbers from a forum.

### Working with a coding agent, hands on the printer

I did all of this with a coding agent. I could have done it without one, but it would have taken much longer, and I'm not sure I'd have finished.

Most of the work is physical. I'm holding filament with a marker, turning bed knobs, or clamping a sensor on the nozzle. So I talked to the agent through a local speech-to-text model. My spoken notes went straight into the prompt, and we went through each step as a conversation: I said what I saw, and the agent ran the next command.

The agent did three things for me:

- **It drove the printer.** Mainsail's backend, Moonraker, has an HTTP API that can run any G-code command, read the printer state and upload config files. The agent used it to run tests, read results and change `printer.cfg`, with a backup and a diff for every change.
- **It read the documentation for me.** It pulled the relevant parts of the Klipper, Moonraker and OrcaSlicer docs and turned them into a sequence I could follow step by step. I didn't have to stop halfway through a disassembly to read a guide.
- **It kept the log.** Every change went into a git repo with the value before, the value after and what we measured. When something broke later, I could always see what had changed.

The hands-on work took a few hours. A lot of that time I would otherwise have spent reading forums, or taking something apart at the wrong moment.

The agent made mistakes too, and I'll get to the worst one in step 6. Every move the printer made, I was standing next to it.

### The setup

- **Klipper** v0.14 runs the motion planning on the **Raspberry Pi 3B** next to the printer. The printer's own board just executes steps.
- **[MainsailOS](https://docs-os.mainsail.xyz/)** on the Pi bundles Klipper, Moonraker and the Mainsail web interface: console, config editor, bed heightmap and print history.
- **OrcaSlicer** on the Mac, with my own profiles for the printer, the filament and four print qualities (fast, standard, detailed, fine).

## The calibration, step by step

### Step 1: is the extruder even pushing what it's told?

The first test needs no printing. Mark the filament 120 mm above the extruder, ask for 100 mm, and measure what's left. I got 28 mm instead of 20, so only 92 mm went in. My extruder had been under-extruding by 8% all along, which explains a lot of weak walls.

New `rotation_distance` = 34.406 × 92 / 100 = 31.654. On the second run, exactly 20 mm was left.

### Step 2: how fast can the hotend melt plastic?

On a stock hotend, the motors don't limit speed. The limit is how much plastic the hotend can melt per second. So I extruded into the air at increasing rates, 10 seconds each, and listened for the extruder clicking.

![Flow test results](images/chart-flow.png)

It was clean up to 14 mm³/s and skipped at 16. My first instinct was to print at 11.5. That was a mistake: the next test print had visibly weaker layers. "Extrudes without skipping in the air" is not the same as "melts well enough to bond". I settled on **9 mm³/s**, about 65% of the limit. At 0.2 mm layers that's still around 100 mm/s.

### Step 3: a level bed and a real Z offset

Klipper's `SCREWS_TILT_CALCULATE` probes above each bed screw and tells you how far to turn each knob, in minutes on a clock face. Three rounds took the corners from 0.52 mm out of level to 0.05 mm.

![Bed leveling rounds](images/chart-bed-level.png)

Lessons from the Z offset, learned the hard way:

- **Use printer paper, not a sticky note.** I set my first offset with a sticky note, and a few prints later my first layers were too squashed.
- **After changing the nozzle, start high and step down.** The new nozzle was 0.36 mm longer than the old one. The agent went straight to the old offset, and the nozzle touched the bed.
- **Measure a fresh bed mesh before every print.** My magnetic sheet shifts between prints, so a saved mesh goes stale. I asked the agent whether the start G-code could do it, and now every print waits for the bed to heat, homes, probes 25 points and only then heats the nozzle. It adds about a minute and a half per print. I'd never have dug through the config docs for that on my own.

### Step 4: pressure advance

On a bowden printer, the filament in the tube acts like a spring. It lags when the head accelerates and oozes when it stops, which shows up as bulging corners. Pressure advance compensates for that.

My first attempt, a 50 mm tower covering PA 0 to 1.0, was unreadable: the change per millimetre was too small to see. OrcaSlicer's **PA pattern** worked much better. It prints a row of chevrons side by side, each at a different value. With my old tube the corners got sharp at 0.36-0.38, and I set 0.40.

### Step 5: the hardware bit, a Capricorn tube and a new nozzle

The PTFE tube is a weak spot on a bowden printer. The stock tube is loose around the filament, and its end at the nozzle softens and deforms over time. A Capricorn tube has a tighter inner diameter and handles heat better. I replaced the tube and the nozzle together.

It wasn't smooth. Here's what went wrong, so you don't repeat it:

- **The nozzle leaked.** A couple of prints after the swap, the heater block was covered in PLA, because the nozzle wasn't sealed against the tube. The fix was to tighten the nozzle hot, at 235 °C, so it seats firmly against the tube.
- **Klipper shut the heater down** with "not heating at expected rate". With the fan shroud off and a wrench on it, the open block lost heat faster than the heater could add it. That safety check is doing its job.
- **Heat creep.** With the shroud still off, I tried to extrude. The heatsink fan lives in that shroud, so heat crept up the throat, the PLA softened too early and jammed with a mushroom-shaped tip. With the shroud back on, the problem went away.
- **The first Capricorn tube was 3 cm too long** and made a tight loop at the top. Cutting it back gave a gentle arc and less friction.

After the swap I re-ran the PA pattern with the new tube and a new spool and got **0.46**.

### Step 6: input shaping with a USB accelerometer

Most of the speed came from this step. Without input shaping, raising the acceleration on a bed-slinger quickly gives you ghosting: ripples next to every corner. With it, Klipper shapes each move to cancel the frame's resonance.

I used a **BigTreeTech ADXL345 V2.0.1**, a tiny USB board with its own RP2040 chip. It plugs straight into the Pi, and mine came with Klipper firmware already on it. I printed a clamp that mounts it right at the nozzle for the X axis, a remix of two existing designs with the holes re-cut for my M3 × 4 × 5 heat-set inserts. For the Y axis I printed a bed mount.

![Input shaper results](images/chart-input-shaper.png)

The toolhead (X) resonates at 75 Hz and could take 16,600 mm/s². The bed (Y) carries the plate and the magnetic sheet, so it resonates lower, at 40 Hz, and tops out at about 4,800 mm/s². That's normal for a bed-slinger, and it sets the printer's limit. I set `max_accel: 4800` and raised the slicer accelerations to match.

![Every input shaper Klipper fitted, for both axes](images/chart-shaper-options.png)

Klipper fits five shaper types to each axis and suggests a top acceleration for each. On X, ZV lets the toolhead go fastest but leaves 12% of the vibration, while the EI family removes almost all of it but smooths the motion so much that the limit drops. MZV is the middle ground on both axes, which is why Klipper picked it.

![Accelerometer noise at rest in three places](images/chart-accel-noise.png)

Before each test, Klipper measures how noisy the sensor is while nothing moves. Clamped on the nozzle it read about 1,200-1,300 mm/s², about two and a half times the desk value, because the hotend fan never stops. On the bed it read about 30. The X fit still came out with one clean peak, so I kept it.

This is where the agent made its worst mistake. With the sensor clamped on the nozzle, it homed the printer. The clamp hangs lower than the BLTouch probe, so homing Z would have pushed it into the bed. I hit emergency stop just in time. Now the rule is in the agent's instructions: home first, move to the test height, then clamp the sensor on. Being next to the machine isn't optional.

### Step 7: retraction, and when the test lies

My retraction tower showed fine strings at every retraction length. If length were the problem, the strings would stop at some height, and they didn't. The real cause was that the new spool had never been dried, while every earlier test used a dry one. I shortened retraction from 4 to 3 mm anyway, turned off z-hop and dropped the temperature by 5 °C, but the real fix is the dryer.

The lesson: when a test gives a result that doesn't vary with the thing you're testing, the thing you're testing isn't the cause.

## None of this was mine: a thank-you to open source

Every number in this post came from software that people built in their free time and gave away. I only ran the tests.

- **[Klipper](https://www.klipper3d.org/)** (GPL-3.0) does the hard part: motion planning, pressure advance and the input shaper that let a 2022 bed-slinger accelerate at 4800 mm/s². Kevin O'Connor started it and hundreds of contributors grew it. Its documentation is good enough that I could follow the pressure advance and resonance guides step by step.
- **[Mainsail](https://docs.mainsail.xyz/)** (GPL-3.0), **[Moonraker](https://moonraker.readthedocs.io/)** and **MainsailOS** turned a spare Raspberry Pi into a printer cockpit: the console, the heightmap, the print history I used to check the print times, and an HTTP API the agent could script every test against.
- **[OrcaSlicer](https://github.com/SoftFever/OrcaSlicer)** (AGPL-3.0) gave me the PA pattern, the retraction tower and per-filament flow limits.
- The people who publish models for free: the accelerometer mounts I remixed, the V-slot covers, and every test print I downloaded. Each one saved me an evening.

If any of these projects helped you, star them, report a clear bug, improve a page of the docs, or sponsor the maintainers. That's how the next person gets a faster printer.

## What's next

The hotend is now the limit. At 9 mm³/s, more acceleration only helps on short moves and corners. A high-flow nozzle or hotend is the obvious next step.

## If you want to try this on your printer

- **Measure before you change.** Every number above came from a test I could repeat. The forums are full of values for "the" Ender 3, but yours is a different machine.
- **Change one thing at a time,** and write down what you changed and what you measured. A plain markdown log in git was enough for me.
- **Respect the order.** Extruder steps before flow, flow before pressure advance, a level bed before the Z offset, and redo PA and Z after any hotend change.
- **Klipper and Mainsail make this approachable.** Most of these tests are one console command, and the results show up right there in the console.

## Pick a printer you can open up

My Ender is a cheap, common printer from 2022. After a few hours of tuning and about 90 PLN of parts, it prints my everyday parts about as fast and as cleanly as I need. I'd put it next to much more expensive machines. Since the switch I've printed a lot with it, and the corners are cleaner, with less ringing, than they ever were on stock firmware. The first big job on Klipper was the case and stand for [Agent Deck](/posts/building-agent-deck/), which a coding agent designed in OpenSCAD from the boards' published drawings. So an agent designed the parts and another agent helped tune the printer that made them. The [TRMNL e-ink display case](/posts/trmnl-diy-build/) on my fridge came off the same printer back when it ran the stock firmware.

The newer high-end printers are impressive, but many of them are closed boxes: one click, and you're not supposed to look inside. If you have an old printer in a cupboard, or you're about to buy your first one, consider a machine you can open up, reflash and measure. For me, 3D printing is at its best as a small hardware, robotics and software adventure, not a one-click appliance. You learn a little about motion control, a little about plastic and a lot about patience, and you end up with a printer that you understand.

## Resources

- [Klipper documentation](https://www.klipper3d.org/Overview.html), especially [Pressure advance](https://www.klipper3d.org/Pressure_Advance.html) and [Measuring resonances](https://www.klipper3d.org/Measuring_Resonances.html)
- [MainsailOS](https://docs-os.mainsail.xyz/) and the [Moonraker web API](https://moonraker.readthedocs.io/en/latest/external_api/introduction/)
- [OrcaSlicer calibration guide](https://github.com/SoftFever/OrcaSlicer/wiki/Calibration)
- [Building Agent Deck](/posts/building-agent-deck/), whose agent-designed case and stand were printed on this printer
- [My TRMNL e-ink display build](/posts/trmnl-diy-build/), whose case came off this printer
