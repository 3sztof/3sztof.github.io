---
title: "Building Agent Deck: whose turn is it, mine or the agent’s?"
date: 2026-12-04
description: "I built a desk display for coding agents with an AI pair. The hard parts were drawing rain on a Pico and knowing when an agent was actually done."
tags: ["agents", "ai", "agentic-development", "herdr", "cmux", "opencode", "hardware", "raspberry-pi", "micropython", "python", "diy", "3d-printing", "openscad"]
categories: ["Posts"]
featured: true
---

Suppose I have five coding agents running. I spend ten minutes reviewing a diff, come back to the terminals, and discover that one agent has spent those same ten minutes waiting for permission. I'd have liked to know that before I read the diff. That's what the amber light on [Agent Deck](https://github.com/3sztof/agent-deck-pico) is for.

The hardware is optional. I can check my sessions in the [menu bar app](https://github.com/3sztof/agent-deck-pico/blob/main/tray/README.md) on macOS (it lives in the system tray on Linux), or open the virtual deck in a window. I like the one on my desk: I can see the LED from across the room. Watch what happens when the light turns amber and I hold Y to let the agent continue.

<img src="images/agent-deck.gif" alt="Agent Deck shows a permission request. Holding Y allows it once; later, the LED breathes green for a finished turn." width="286" style="display: block; max-width: 100%; height: auto; margin-inline: auto;">

I built Agent Deck with an AI coding agent. It wrote most of the code and ran measurements on the board. I set the direction, reviewed the changes, tested it on my desk and decided what to keep.

## It started at PyCon Wrocław

I got the Pico and the screen at [PyCon Wrocław 2026](https://www.pyconwroclaw.com/), at a workshop led by [Denys Serhiienko](https://dxftr.dev/). His talk was *Macro fun with MicroPython*; the workshop was *Building a mini desktop companion (with Raspberry Pi Pico)*. It felt like a vibe-coding hackathon with physical devices. That was the fun of it for me: I could change a few lines of [MicroPython](https://micropython.org/), the version of Python that runs on the board, and press a real button to see what happened.

Then I decided to overengineer the hell out of it. I already had a screen, four buttons and an LED. What if the LED told me when a coding agent needed me, and I could answer it with one of those buttons? Agent Deck started in the workshop repo, next to a Wi-Fi dashboard for the same board. The tiny screen on my desk came first; the menu bar app came later.

## What earns the amber light?

[herdr](https://herdr.dev) and [cmux](https://cmux.com) are terminal multiplexers: they keep multiple terminal sessions together and know something about the agents running in them. I [wrote about cmux’s notification rings](/til/cmux/) because they make the right tab easy to find. This time I wanted to know whether I needed to look at a terminal *at all*. Agent Deck supports the herdr desktop app (my recommended starting point), herdr's terminal interface, the cmux Mac app and cmux-tui.

Blue means an agent is working. Green breathes when a turn has finished and there's a reply for me. Red means a run failed. Amber means there's a question or a permission request; it blinks when there are fewer than 20 seconds left to answer. The most urgent state wins. Four busy agents don't get to outvote the one waiting for me.

The menu bar icon is a miniature deck. Its whole screen fills with the most urgent colour, so I can tell at a glance whether to open the menu.

<img src="images/menubar-icons.png" alt="The deck-shaped tray icon in each state, shown on dark and light menu bars" width="900" height="340" loading="lazy" style="display: block; max-width: 100%; height: auto; margin-inline: auto;">

The menu tells me which session is responsible. Where the multiplexer supports it, clicking a session takes me straight there. On the deck I get an overview, then a screen per session: the prompt and current tool while it's working, the reply once it's finished, or the decision it needs. I don't want to read a whole code review on a device this size. I do want to distinguish “there's a review to read” from “nothing else will happen until you answer.”

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; text-align: center;">
  <figure style="margin: 0;">
    <img src="images/overview.png" alt="Sessions ranked by urgency" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Overview</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/working.png" alt="A working session showing its current tool" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Working</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/idle-reply.png" alt="An idle session showing the agent’s last reply" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Last reply</figcaption>
  </figure>
</div>

**Show virtual deck** opens the deck’s own screens in a window. On the keyboard, Q and W stand in for the top buttons, X and Y; A and S stand in for the bottom buttons, A and B. On my Mac, Control–Option–Command–D brings it up from anywhere. I can change that shortcut under **Settings → Virtual deck keys**. All three views show the same sessions; the first answer wins.

<img src="images/virtual-deck.png" alt="A permission request on the virtual deck, with Q W and A S keycaps beside the buttons" width="268" height="440" loading="lazy" style="display: block; max-width: 100%; height: auto; margin-inline: auto;">

## The one on my desk

The Pico is a Raspberry Pi **microcontroller** board. Mine is a [Pico 2 W](https://www.raspberrypi.com/products/raspberry-pi-pico-2/) with the RP2350 chip. A [Pimoroni Pico Display Pack 2.0](https://shop.pimoroni.com/products/pico-display-pack-2-0) plugs onto its headers: a 320×240 IPS screen, buttons labelled A, B, X and Y, and an RGB LED. With a header-equipped Pico there's no soldering.

### The case looked finished before I could assemble it

I asked the agent to design a [case and desk stand](https://github.com/3sztof/agent-deck-pico/blob/main/case/README.md) that would tilt the screen back 50 degrees and print without supports. It pulled [Pimoroni’s dimensional drawing and reference photo](https://github.com/3sztof/agent-deck-pico/tree/main/case/ref), took the board dimensions from them and built the model in [OpenSCAD](https://openscad.org/), where you describe solid parts in code. One dimension it couldn’t get from the drawing was the depth of *my assembled boards*: 13 mm from the back of the Display Pack’s circuit board to the top of the Pico’s USB socket. That measurement went into the [model](https://github.com/3sztof/agent-deck-pico/blob/main/case/agent_deck_case.scad) as `usb_depth`.

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; text-align: center;">
  <figure style="margin: 0;">
    <img src="images/assembly.png" alt="Assembled case tilted back on the desk stand" width="1200" height="900" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>On the stand</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/exploded.png" alt="Exploded view of the case around the boards" width="1200" height="900" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>How the pieces fit</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/front.png" alt="Front plate with screen opening and button positions" width="1200" height="900" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Front plate</figcaption>
  </figure>
</div>

My favourite mistake was the USB cable. In the render it ran neatly under the stand and out the back. On my desk I had to get it *in* there first. The hole was wide enough for the cable, but neither plug would fit through it. The [revised stand](https://github.com/3sztof/agent-deck-pico/blob/main/case/README.md#assembly) has a 16 × 12 mm opening for the micro-USB plug. I lay the cable into an open channel from underneath, then slide a retaining bar back over it. No scissors required.

The front cover took a few iterations too. The first one looked good until I tried to assemble it. Once the cover was on, the button caps had effectively no clearance. The case pressed on them, their edges rubbed against the holes, and I couldn’t get a click. The agent tried narrower caps before changing the design: each button is now a little tongue cut into the faceplate on three sides, with a nub underneath that presses the switch. There’s no loose cap to bind in a hole. The model even exports [just the strip with X and Y](https://github.com/3sztof/agent-deck-pico/blob/main/case/README.md#before-printing-everything), so I can test the click without printing another case.

I was impressed by how far I could take the design with the agent once I could tell it *what happened in my hands*. The result includes four posts in the faceplate for brass heat-set inserts: I press the inserts into the plastic with a soldering iron, then drive the M3 screws in from the back. Because the model is parametric, changing an insert depth or a button gap means editing a named dimension. On every push, a [continuous integration job](https://github.com/3sztof/agent-deck-pico/blob/main/.github/workflows/ci.yml) runs OpenSCAD to generate the STL files and checks that each part is a watertight solid. A [release job](https://github.com/3sztof/agent-deck-pico/blob/main/.github/workflows/release.yml) attaches the [print-ready files](https://github.com/3sztof/agent-deck-pico/releases/latest). That’s a capability I hadn’t explored before this project: I can review a change to a physical part as a code diff, print just the bit I’m unsure about, and hand the next person the revised part. I still have to press the button.

### Why there’s an octopus

The display code and the little animated pet came along from the workshop repo, running on [Pimoroni's v1.29 MicroPython firmware](https://github.com/pimoroni/pimoroni-pico/releases/tag/v1.29.0-2). There are now seven themes. X feeds the pet, Y plays with it, and a finished agent turn earns it a treat. There is no productivity argument for a tiny octopus. I wanted the octopus.

<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 8rem), 1fr)); gap: 1rem 0.5rem; text-align: center;">
  <figure style="margin: 0;">
    <img src="images/matrix_hacker-overview.png" alt="Green rain and a hooded pet" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Matrix Hacker</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/amber_terminal-overview.png" alt="Amber phosphor robot" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Amber Terminal</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/synthwave_daemon-overview.png" alt="Neon grid and daemon" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Synthwave Daemon</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/glitch_ghost-overview.png" alt="Glitch Ghost overview" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Glitch Ghost</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/pocket_mono-overview.png" alt="Pocket Mono’s green pixel cat" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Pocket Mono</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/deep_ocean-overview.png" alt="Deep Ocean’s octopus and bubbles" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Deep Ocean</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/paper_desk-overview.png" alt="Paper Desk’s sprout on ruled paper" width="286" height="412" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Paper Desk</figcaption>
  </figure>
</div>

## What I learned building Agent Deck

The [Python bridge](https://github.com/3sztof/agent-deck-pico/blob/main/docs/how-it-works.md) on the computer reads the multiplexer's local socket. It turns what it learns into snapshots of sessions and pending decisions. The menu bar app runs the bridge; the board receives snapshots over USB serial, one line of JSON per message. A button press sends a small message back. The board knows how to draw a question; the bridge knows who asked it and whether they're still waiting. That division survived contact with the hardware. Several of our other ideas didn't.

### A requested clock speed isn't a measurement

The display driver asked for a 75 MHz SPI clock. SPI is the serial link that carries pixels from the chip to the panel. A full frame took **60.8 ms**. Running the CPU at 250 MHz still gave us **60.8 ms**. That's a useful result if you're about to spend an afternoon making Python faster.

The divider that sets the SPI speed was fed by a *peripheral* clock running at 48 MHz. The panel was actually getting 24 MHz. Here's the line from [`lib/hardware.py`](https://github.com/3sztof/agent-deck-pico/blob/main/lib/hardware.py) that sets both clocks, before creating the display:

```python
if FAST_SPI:
    machine.freq(150_000_000, 150_000_000)
```

Now the driver got its 75 MHz and the measured push fell to **19.5 ms**. The check wasn't just a stopwatch: colour bars, a one-pixel checkerboard and small text still rendered cleanly. I care about the last test in particular. A fast status screen with occasional bad letters would be a lousy trade. [Display measurements](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/hardware-display.md)

### Leave the text alone. Also, measure the eyes.

[PicoGraphics](https://github.com/3sztof/agent-deck-pico/blob/main/docs/vendor/pimoroni/picographics.md), Pimoroni's drawing library, has a method called `partial_update()`. On this panel it does nothing. Every visible update still transfers the whole 150 KB framebuffer, the area of memory holding the pixels. At 19.5 ms per transfer the ceiling is about 51 frames per second, even if drawing takes no time at all.

We could still change how much we *drew*. The Matrix theme divides the screen into a 24×32 grid. As the interface is drawn, each label and panel marks the cells it covers. The rain then moves through the unmarked cells. The words stay put because the animation never paints over them. With the pet, serial reads and buttons running, the board made **234 pushes in 6 seconds: 39 fps**. That's the number I'd use for the running loop; the isolated animation benchmarks in the [graphics notes](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/graphics.md) are faster.

An earlier benchmark from the workshop shows why I wanted the agent to profile individual calls. Our guess was that the pet's scene had too much detail. Its *two eyes* cost **5.3 ms of a 9.7 ms pet draw**. We were recomputing trigonometry for the curves. Caching the offsets, using cheaper shapes for the scenery and skipping a redundant clear took the whole scene from about **50 ms to 36.2 ms**. The pet kept both eyes.

### Even the demo needed a test

The GIF at the top is a recording of the real framebuffer on made-up session data. The surrounding buttons and LED are drawn from the inputs and colour commands. A single screenshot looked fine. Recording the animation lost bytes in the middle of rows in **15 of 96 frames**. Writing rows in smaller pieces made it worse: **40% of rows** came back damaged.

The fix was to write a row in one call, append a CRC32 checksum so the receiver could spot damage, and pause briefly between rows. A run of 30 dumps then had **0 bad rows out of 9,600**. The recorder also sends each frame twice so it can take a damaged row from the copy whose checksum matches. Before that change, a bad pixel in the GIF could send us looking for a bug in perfectly good drawing code. [Recording notes](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/workflow.md#long-framebuffer-recordings-over-usb-lose-bytes-2026-12-02)

### “Your turn” depends on who's talking

In cmux, a workspace can contain several agent tabs. Reading the workspace status gave us whichever agent had spoken last. Two tabs could therefore appear busy when one had already finished. Tracking events per tab fixed the identity problem. Deciding what silence meant was harder.

The omp coding agent repeatedly reports that it's working, then stops reporting. The bridge treats **20 seconds** without a fresh report as a finish for that kind of session. It's a heuristic. OpenCode, meanwhile, can report “working” once and go quiet for minutes before explicitly reporting idle. When we applied the same timer to both agents, we announced an OpenCode finish about **21 seconds** into a turn that was still running. Replaying the event log let us test the correction without sitting through the turn again. [Integration measurements](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/cmux.md)

“Open that tab” had a similar surprise. In cmux-tui, the focus call succeeded and the server snapshot showed the requested workspace as focused. The attached terminal window was still displaying the old one. We tested with an attached client and inspected its rendered screen; the same check on herdr really did switch the view. That's why cmux-tui gets no Open button. Returning success is a pretty low bar for a feature called Open.

### A menu is also a place where someone is working

On Linux, I need to be able to open the Mode submenu and keep it open long enough to pick something. Our first tray implementation used pystray. Each status refresh rebuilt the menu; the panel discarded the old entries, including the submenu someone was reading. A trace of D-Bus, the desktop's message bus, showed the tray item registering again every **1–2 seconds**.

The app now provides its own `StatusNotifierItem`, the object the panel talks to. A changed elapsed time updates an existing item's property. With two agents working, a **20-second** trace showed **six property updates**, no layout replacement and no re-registration. I like what the [Linux notes](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/tray-linux.md) say next: that's what the trace proved. Keeping the menu open under a person's pointer was a separate desk check.

### Give the next session the instrument, too

Early experiments left **50+ throwaway scripts** scattered under a temporary directory. By the next session some were gone, and others called functions that no longer existed. Now `tools/dev.py` lives beside the firmware. `make shot PAGE=Ask` renders the request screen through the real draw path and produces a PNG. Device regression scripts finish with `RESULT PASS`. A future agent can reproduce the picture or the assertion without reconstructing the experiment from my description.

That changed what I reviewed. An agent once took a default “looks good” response as confirmation of a screen that had actually crashed. I'd rather review a framebuffer and spend my desk time on questions a framebuffer can't answer: can I see the LED while looking at another screen? Is it clear which physical button I'm about to hold?

For features we used [OpenSpec](https://github.com/3sztof/agent-deck-pico/blob/main/docs/development.md#planning-with-openspec): proposal, spec, design, tasks, implementation, then archive. For discoveries we kept a [knowledge base](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/README.md): the measurement, its date and what produced it, alongside the change. The next session can challenge “the screen is slow”. It's much harder to talk past “60.8 ms, including when we raised the CPU clock”.

## What a button may decide

![The physical button layout with callouts for navigation, denying and holding to allow](images/buttons.png)

Hold Y for **600 ms** to allow the request *once*. X denies it. I can approve a plan while keeping manual approval for edits, or select a listed answer to a question. There is no button for “always”, “all tools” or bypass mode. The bridge checks the request ID and the available options again before sending anything. If I already answered in the terminal, the button in my hand doesn't get a second vote.

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; text-align: center;">
  <figure style="margin: 0;">
    <img src="images/request.png" alt="Request offering deny or hold to allow once" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Permission</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/question.png" alt="Question with listed choices" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Question</figcaption>
  </figure>
  <figure style="margin: 0;">
    <img src="images/done-card.png" alt="Done card for a finished agent turn" width="572" height="824" loading="lazy" style="width: 100%; height: auto; margin: 0;">
    <figcaption>Finished turn</figcaption>
  </figure>
</div>

For **700 ms** after a new request appears, the action buttons ignore presses. The reason is mundane: the Y I was reaching for on the previous screen might now mean something else. Delivery has its own distinction. The deck shows SENDING until the bridge gets confirmation. If delivery is ambiguous it shows UNKNOWN and asks me to check the terminal. Repeating an approval to see if it worked is a bad default.

When I lock my computer, the deck shows only counts. Session names, prompts and replies disappear, the buttons stop responding, and no request can be answered from the deck until I unlock it.

## Try it

With [uv](https://docs.astral.sh/uv/) installed, these are the two commands from the project's [`README.md`](https://github.com/3sztof/agent-deck-pico#readme):

```sh
uv tool install git+https://github.com/3sztof/agent-deck-pico#subdirectory=tray
~/.local/bin/agent-deck install
```

The setup guide connects the app to your multiplexer. Restart any agents that were already running so they load their hooks. Start with the menu; you'll soon know whether you want a light on the desk. If you do, the guide can flash the Pico and install the deck. The [setup matrix](https://github.com/3sztof/agent-deck-pico/blob/main/docs/setup.md#what-works-in-each-mode) tells you which sessions you can answer and which ones you need to open.

The W in Pico 2 W leaves room to experiment with Wi-Fi. For now the physical deck talks over USB. [T3 Code](https://t3.codes) support is [planned](https://github.com/3sztof/agent-deck-pico/blob/main/openspec/changes/add-t3code-backend/proposal.md) too: status and questions, with approvals staying in T3 Code. Neither is a reason to buy a board today. A tiny octopus that gets a treat when your agent finishes a turn, on the other hand, is between you and your desk.

Agent Deck is [on GitHub under the MIT license](https://github.com/3sztof/agent-deck-pico). If you'd like to support it, there's [GitHub Sponsors](https://github.com/sponsors/3sztof) or [Buy Me a Coffee](https://buymeacoffee.com/3sztof).

## Resources

- **The workshop that started it:** [PyCon Wrocław 2026 talks and workshops](https://www.pyconwroclaw.com/#speakers) · [Denys Serhiienko](https://dxftr.dev/).
- **Try the app:** [Agent Deck README and install commands](https://github.com/3sztof/agent-deck-pico#readme) · [menu bar app README](https://github.com/3sztof/agent-deck-pico/blob/main/tray/README.md) · [what works with each multiplexer](https://github.com/3sztof/agent-deck-pico/blob/main/docs/setup.md#what-works-in-each-mode).
- **Choose a multiplexer:** [herdr desktop](https://herdr.dev) · [herdr terminal](https://herdr.dev/tui/) · [cmux for Mac](https://cmux.com) · [cmux-tui](https://cmux.com/docs/tui).
- **Build the physical deck:** [Raspberry Pi Pico 2 W](https://www.raspberrypi.com/products/raspberry-pi-pico-2/) · [Pimoroni Pico Display Pack 2.0](https://shop.pimoroni.com/products/pico-display-pack-2-0) · [screens, buttons and LED guide](https://github.com/3sztof/agent-deck-pico/blob/main/docs/using.md).
- **Print the case and stand:** [parts, print settings and assembly](https://github.com/3sztof/agent-deck-pico/blob/main/case/README.md) · [print-ready STLs in the latest release](https://github.com/3sztof/agent-deck-pico/releases/latest) · [editable OpenSCAD model](https://github.com/3sztof/agent-deck-pico/blob/main/case/agent_deck_case.scad).
- **Explore the firmware:** [MicroPython](https://micropython.org/) · [Pimoroni firmware used for the build](https://github.com/pimoroni/pimoroni-pico/releases/tag/v1.29.0-2) · [PicoGraphics reference](https://github.com/3sztof/agent-deck-pico/blob/main/docs/vendor/pimoroni/picographics.md).
- **Follow the engineering:** [how the bridge works](https://github.com/3sztof/agent-deck-pico/blob/main/docs/how-it-works.md) · [OpenCode plugin README](https://github.com/3sztof/agent-deck-pico/blob/main/opencode/README.md) · [knowledge base with measurements](https://github.com/3sztof/agent-deck-pico/blob/main/docs/kb/README.md) · [development and OpenSpec workflow](https://github.com/3sztof/agent-deck-pico/blob/main/docs/development.md) · [T3 Code proposal](https://github.com/3sztof/agent-deck-pico/blob/main/openspec/changes/add-t3code-backend/proposal.md).
