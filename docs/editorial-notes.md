# Writing for this blog

## Choosing the shape

A TIL can stop as soon as the reader can use the discovery. The [Hugo RSS note](../content/til/hugo-rss-feeds/index.md) gives the setting and the two feed paths in its first sentence. A post earns more space when the route to the answer matters: the [TRMNL build](../content/posts/trmnl-diy-build/index.md) explains why the NAS worked and what went wrong when the author tried a Pi instead.

## Practices worth borrowing

Choose tags by the archive a reader would want next. Use lowercase kebab-case and reuse existing terms (`bedrock`, `tools`, `static-site`). A model (`claude`) and a tool (`claude-code`) can both earn a tag. See the [tag audit](tag-audit.md) for examples.

- **Start at the decision.** The [Pulumi comparison](../content/posts/pulumi-vs-cdk-python/index.md) opens with an experienced CDK user choosing a tool for a particular project. By the end you know both why Pulumi fit and when the author would still choose CDK. Give the reader the constraint that could change your recommendation.
- **Show the artifact that explains the result.** The [uv workspace TIL](../content/til/uv-python-monorepo/index.md) follows the dependency drift problem with the actual shape of the workspace declaration. Pick the config, command, or output that lets the reader see the change for themselves.
- **Keep experience and inference distinct.** The TRMNL post reports rendering timeouts on a Pi 3B; it describes a Pi 4 as a possibility. When drafting in the author's voice, use supplied observations for first-person claims. If the result is missing, ask for it rather than turning a plausible outcome into an anecdote.

## Threads a new draft could pick up

| Thread | What readers already have | Question worth new evidence |
| --- | --- | --- |
| Shared memory for coding agents | The [LLM Wiki post](../content/posts/llm-wiki-persistent-agent-memory/index.md) explains how multiple agents share persistent notes. | Which old note actually changed a later decision, and how did the author spot a stale one? |
| Operating Python on AWS | The [Pulumi post](../content/posts/pulumi-vs-cdk-python/index.md) covers provisioning; the [uv TIL](../content/til/uv-python-monorepo/index.md) covers packaging and the admin CLI. | What happens during one real failed release, from identifying the bad bundle to recovering it? |

These questions are leads, not claims or assignments. Link back when a prior piece saves the reader an explanation. Add a note here when a published example changes how the next draft should be written; QMD already handles the article inventory.
