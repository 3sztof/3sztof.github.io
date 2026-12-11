# Blog tag audit, 2026-11-30

Before normalization, 49 tagged entries (19 posts including the consulting draft, 10 TILs, 17 speaking entries, two About pages and one music entry) used 177 distinct tag spellings; 130 occurred once. Those are front-matter values, not counts of public Hugo archives: `Python` and `python`, for example, resolve to the same `/tags/python/`.

**Migration outcome:** The site now uses lowercase kebab-case, including music and speaking entries. `aws-bedrock`, `tooling`, `static-sites`, `IT Days`, and `AI/ML` now point to `bedrock`, `tools`, `static-site`, `warsaw-it-days`, and `ai` respectively. The retired archive and RSS URLs are preserved using aliases on the canonical terms. The Claude Code guide now uses `claude-code` and `ai`, the Bedrock setup guides share `aws`, and the related terminal TILs share `terminal`. The following notes record the pre-migration review.

## Recommended decisions

1. **Merge exact synonyms first.** Prefer `bedrock` (3 entries) over `aws-bedrock` (2); `tools` (11) over `tooling` (1); `static-site` (1) over `static-sites` (1). Each pair currently has two archive URLs. If changing the front matter, redirect the retired archive URLs and account for subscribers to their `index.xml` feeds.
2. **Use lowercase kebab-case in new front matter.** Posts and TILs already do this. Speaking and music generally use display names. Normalize those when editing; capitalization alone is usually a source consistency issue, not a broken archive. A slash is different: `AI/ML` actually produces `/tags/ai/ml/`.
3. **Keep useful distinctions.** `claude` is a model family, `claude-code` a tool; `agents` can cover a deployed assistant, `agentic-development` a development workflow. A precise one-off tag like `scrcpy` is more useful than tagging every post `programming`. Add a broader tag when its archive is genuinely somewhere readers would want to go.

## Posts, one by one

| Post | Assessment |
| --- | --- |
| [About This Site](../content/posts/about-this-site/index.md) | Keep `static-site`; point the Hugo RSS TIL at the same term. `nodejs` is only an installation prerequisite, so it could go. |
| [Async Python](../content/posts/async-python-concurrency/index.md) | Keep `python`, `asyncio`, `concurrency`. The related PyCon talk already uses the same concepts with different capitalization. |
| [SES calendar invites](../content/posts/aws-ses-ics-python-lambda/index.md) | Keep. `calendar` and `ics` distinguish the user problem from the format; `ses` and `lambda` both matter to the implementation. |
| [LLM Wiki](../content/posts/llm-wiki-persistent-agent-memory/index.md) | Keep. `knowledge-management` connects the piece to the Obsidian post; `pi` and `opencode` identify actual integrations. |
| [Obsidian + AI](../content/posts/obsidian-smart-connections-mcp/index.md) | Keep `obsidian`, `smart-connections`, `knowledge-management`, `mcp`. Consider pruning client tags such as `kiro` if they only tell the reader which clients can consume the integration. |
| [OpenClaw on EC2](../content/posts/openclaw-on-graviton-ec2/index.md) | Keep `bedrock` and `openclaw` shared with the AgentCore TIL. `agents` fits a deployed assistant. |
| [OpenCode on Bedrock](../content/posts/opencode-aws-bedrock-setup/index.md) | Change `aws-bedrock` to `bedrock` in a migration. Add `aws` if readers of that archive should find all three Bedrock setup guides. |
| [OpenCode 2 migration](../content/posts/opencode-v2-migration/index.md) | Keep. `plugins`, `oh-my-openagent` and `mcp` identify migration work readers might search for specifically. |
| [OpenSpec](../content/posts/openspec-agentic-dev/index.md) | Keep. `agentic-development` and `software-design` describe the workflow beyond the product. |
| [Phonnect](../content/posts/phonnect/index.md) | Keep. `side-project` connects it to Collide, and `guitar` connects the original problem to the music section. |
| [Pi coding agent](../content/posts/pi-coding-agent-sports-car/index.md) | Keep. `pi` is the agent in this archive; `raspberry-pi` is already used for the hardware elsewhere. |
| [Pulumi vs CDK](../content/posts/pulumi-vs-cdk-python/index.md) | Keep. `iac`, `aws`, `cdk` also connect to speaking entries even though those use display case. |
| [Python monads](../content/posts/python-monads/index.md) | Keep `monads` and `functional-programming`; use the same spelling in its Warsaw IT Days companion talk. |
| [Raycast + LiteLLM](../content/posts/raycast-litellm-bedrock/index.md) | Change `aws-bedrock` to `bedrock`. Keep the OS tags: the article actually gives separate launchd, systemd and Task Scheduler instructions. |
| [Shell baseline](../content/posts/shell-baseline/index.md) | Keep. The broad `shell`, `cli`, `tools` tags connect several TILs; the individual tool tags describe demonstrations. |
| [DIY TRMNL](../content/posts/trmnl-diy-build/index.md) | Keep. A cluster of uncommon hardware tags is reasonable on a hardware build. |
| [Trust cap](../content/posts/trust-cap-in-ai-consulting/index.md) | Keep `ai`, `consulting`, `teamwork`, `trust`. `software-development` is broad but accurately scopes this essay; `agentic-development` would imply a coding workflow it does not teach. |
| [Claude Code on Bedrock](../content/posts/using-claude-code-with-bedrock/index.md) | Add `claude-code`: the dedicated guide is absent from that tool’s archive. Keep `bedrock`, `aws`; consider `ai` alongside the narrower `generative-ai` so the guide is discoverable with the others. |
| [Collide](../content/posts/virtual-coffee-the-story/index.md) | Keep. A `collide` tag could connect the product story, OpenSpec, calendar invites and Pulumi if a project reading list is wanted; cross-links already serve that purpose. |

## Other sections

- **TILs:** `uv-python-monorepo` is the only `tooling` entry; use `tools`. `hugo-rss-feeds` is the only `static-sites` entry; use `static-site`. `cmux` uses `terminal` whereas the related Ghostty/Karabiner/Zellij and Zellij entries use `cli` and `shell`; `terminal` would fit those two without making those terms synonyms. Keep the AGENTS.md, Atuin, k9s, OpenClaw/AgentCore and Tailscale tags as written.
- **Speaking:** Keep conference, workshop and subject terms; normalize spelling rather than flattening everything to `conference`. The clearest event split is `IT Days` (2025) vs `Warsaw IT Days` (2026): use `warsaw-it-days` for both. Keep `async` as a topic and `asyncio` as a library. Decide separately whether the AWS Summit workshop warrants an `ai-ml` archive or just the existing `ai` and `generative-ai` terms before retiring `/tags/ai/ml/`.
- **Music:** Normalize presentation (`Guitar` → `guitar`, `Math Rock` → `math-rock`, `Live Music` → `live-music`). Keep the genre and instrument tags; they let readers enter the site by a different route.
- **About:** Both entries already follow the lowercase convention. `about` is a useful shared term; `edit`, `contributions` and `pull-request` on Suggest Edits describe one task at different levels. Retain those only if these utility pages are intended as taxonomy destinations.

## Follow-up, 2026-12-11

New 3D printing posts introduced `3d-printing`, `openscad` and `klipper`. Changes:

- `3d-printing` now joins Agent Deck (printed case), the TRMNL build (printed case), the Klipper tuning post and the agent-designed parts post. Agent Deck also gets `openscad`.
- `homelab`, `self-hosting` and `synology` now join the TRMNL build (LaraPaper on the NAS), the Immich post and the Tailscale TIL. Immich also gets `networking` to sit next to Tailscale.
- The OpenClaw EC2 post gets `iac`, since it is provisioned with Pulumi like the Pulumi vs CDK post.
- The 2026 PyCon talk's `wrocław` tag was the only non-ASCII tag and the only one on that entry. It is dropped in favour of the shared `pycon`; `content/tags/pycon/_index.md` aliases `/tags/wroc%C5%82aw/`.
