# Smoke, Overworld Tele Soak, Tele Soak and fresh distributions

## Complete playtest suite: source closeout complete; full qualification deferred

**User decision, 2026-11-16:** close out the retained source and defer further full-suite implementation. **Full-suite qualification is no longer a prerequisite to starting the friends' world.** The friends' playtest has not started. The [suite status and authoritative deferrals](playtest-suite.md#explicit-deferrals) replace the earlier all-suite-before-play requirement, without changing technical qualification standards or existing release/publication gates.

The [complete playtest qualification suite](playtest-suite.md) remains **incomplete and unqualified**. Registered scenario code, narrow controls, diagnostic-only entries, regression sources and unfinished drafts are distinguished in [driver coverage](playtest-driver-coverage.md#current-closeout-inventory--2026-11-16). Repository assessments, catalogue entries and compile successes are not passing tests. Missing producers, acquisition/provider bindings, persistence coverage and broad gameplay implementations remain actual implementation gaps; `campaign`/`qualify` must continue to reject unsupported or incomplete coverage.

The bounded closeout completed static review and one approved pack/native/helper compilation batch, with no source repairs or retries. All three invocations succeeded with stable expanded input manifests; native Java and helper compilation tasks were **UP-TO-DATE**, not fresh Java compiles. It ran **no tests, GameTests, catalogue/fixture generators, helper/worker execution, Minecraft, GUI/Robot, distribution packaging, staging or deployment**. The ordinary harness `:jar` dependency ran during pack compilation. See [closeout verification](playtest-suite.md#closeout-verification) for exact receipts and limits. All suite work is paused again; this closeout did not select a candidate, start the friends' world or authorize those operations.

Separate future readiness work may check an exact candidate with Smoke, actual onboarding and early resource/tool/food/water progression, two-player interaction, and save–stop–restart–reconnect with inventory/container continuity. Those checks require applicable execution authorization and cannot be relabeled full-suite qualification. Smoke itself does not cover restart or two-player behavior.

Existing runtime tiers, standing permissions and release markers below retain their semantics; the scoped closeout does not invoke any of them. Historical Build71 exact-pair Smoke remains historical evidence for that pair only. A future `playtest-qualified.json` is a separate full-suite result and does not reinterpret a package-ready or Smoke-ready result. The expensive CI workflow remains manual-only and requires a separately provisioned qualification runner; this closeout does not invoke it.

## Existing runtime tiers and releases

There are three release-selectable pack-level runtime tiers; the focused Dimension Fonts and EMI index suites below are standalone. Ordinary configurable-duration Soak is retired; historical Soak receipts remain unchanged, but new commands reject it. They share one lifecycle and consume existing packaged inputs; they do not build mods, deploy JARs, refresh Packwiz, package a release, or run repository-local verification. Current authorization comes from workspace `AGENTS.md` and the user's requested operation, not historical consolidation instructions. A disposable fixture requires the selected command and exact candidate pair, and the run receipt must still prove its lifecycle.

| Tier | Acceptance |
| --- | --- |
| **Smoke** | Start one fresh dedicated server; connect one real full-pack client; wait for the client’s Distant Horizons renderer setup to complete, then verify current membership and a fresh message received by that client; disconnect; save and stop the server; validate the save, crash artifacts, process cleanup and unchanged ZIP hashes. |
| **Overworld Tele Soak** (`overworld-tele-soak`) | A separate fixed **one-hour responsive Overworld dwell** after verified remote arrival and TPS recovery, with one client in spectator mode, ten fresh ≥10,000-block Overworld relocations about six minutes apart, fresh server-position/client-arrival proof and ≥19 overall TPS for 30 continuous seconds within 120 seconds after the initial hop and each relocation. Preserve Smoke save/stop/hash/cleanup. It does **not** visit other dimensions or satisfy full Tele Soak. |
| **Tele Soak** | On one client connection, discover every live registered dimension; use spectator-mode, non-pre-generated remote chunks and prove each server dimension, fresh client arrival and server player coordinates. In every dimension, make ten fresh horizontal relocations of at least 10,000 blocks during a minimum 300-second responsive dwell (about one relocation every 30 seconds, delaying the next until TPS recovers). Recover official Forge overall TPS to ≥19.0 for 30 continuously sampled seconds within 120 seconds of **every** dimension hop and remote relocation; never reuse a previously visited landing chunk. Complete three additional varied-order full-roster circuits, with another fresh 10,000-block relocation in each dimension on each circuit. Record raw samples and preserve the Smoke save/stop/hash/cleanup gates. |

Tele Soak allocates remote X coordinates across the entire connected itinerary, rather than restarting at the same X in each dimension. This prevents a later real Font entry into Bumblezone from mapping to a chunk already visited during its initial dwell; the Font guard and interaction remain intact. Actual native Font arrivals must still be fresh and at least 10,000 blocks from the previous Bumblezone landing. No remote target is pre-generated.

No reconnect, second client, feature tour, multiplayer campaign, integrated-server branch or restart campaign is part of these tiers. Only the full Tele Soak sweeps dimensions; neither Smoke nor the Overworld-only hour implies it. A failed connection is a failure, not an invitation to reconnect until green. Initial preparation, dimension arrival and initial TPS recovery do not count toward dwell; remote relocation recovery during the dwell can extend its duration but cannot omit any of the ten relocations.

## Run existing artifacts

Use Java 17 and the repository's Gradle wrapper. The command requires Kotlin, Python 3.11+, pipx, Xvfb and xauth. PortableMC is pinned to 4.4.1 and downloads launcher/runtime dependencies into a reusable user cache. Software OpenGL is used when running the headless client. No pointer movement or mouse clicks are synthesized.

```sh
./test.main.kts smoke
./test.main.kts overworld-tele-soak

# Explicit paths avoid any ambiguity in candidate discovery:
./test.main.kts smoke --client /path/client.zip --server /path/server.zip
./test.main.kts overworld-tele-soak --client /path/client.zip --server /path/server.zip
./test.main.kts tele-soak --client /path/client.zip --server /path/server.zip
```

**Industrial heat (standalone, instrumented; not Smoke or a release gate).** With authorization to run:

```sh
./test.main.kts industrial-heat --client /path/client.zip --server /path/server.zip
```

Requires a warm offline ForgeGradle cache for `test-support/forge`, two simultaneous clients (8 GiB heap each) and a 6 GiB server. The runner compiles only test instrumentation against APIs from the extracted server, installs the reobfuscated fixture on all three disposable instances and classifies only `bc_heat_fixture` as infrastructure in their crafting policies. Never install it into a real pack. Seed 424242, fixed noon/clear weather, paired plains platforms 16 blocks apart. The harness changes players, chunks, inventories, fuel and initial temperatures **only in its own fresh world**. It starts two clients, saves, stops and boots that same world once more with both clients. This tier needs its own explicit run request.

- **23 first-boot cases + 1 restart case.** Power Grid → HeatSync → PneumaticCraft in both directions against broken paths, isolated HU balance, saturation and stale handles, rated TCon/Manufacturing surfaces, branching, firebox → Create demand and disconnection, reserved face, coolant and Create tank backpressure, AE2, Cold Sweat/Weather2, player exposure and body episodes, food storage, drying, cooking gates, cups, placed bites and Curios. Recovery requires observed chunk absence, new transfers from saved endpoints, and both clients independently reading retained heat, ratings, water and coal on both boots.
- **Limits:** live server ticks drive networks. Capability edge cases deliberately call the interfaces. Recipe grids use supplied ingredients, not survival acquisition. The firebox is fixture-placed when `captive_hearth` is off. Fluid collection uses Forge transfer into real Create tanks, not a powered pump. AE2 uses a finite test source and a competing injection, not a production source. Pot/mat gates use deliberately broad fixture recipes. The drink test enters at the Water receipt boundary. Cold Sweat WORLD response and seeded BODY transitions are separate tests, not proof of thermal damage. No physical GUI actions or scale qualification.
- **Evidence:** `generated/test-evidence/<run-id>/industrial-heat/` contains `run.json`, `events.jsonl`, `heat-results.json`, `heat-{qualify,restore}.json`, client snapshots and process logs. Missing mods, cases, controls, fresh receipts, saves or unchanged ZIP hashes cannot pass. Per-case status is not the terminal lifecycle result. The Power Grid surplus and stale-handle checks are mandatory.
- **Build 130, local disposable run:** `heat-130-b-1797120789/industrial-heat` passed all 24 cases and four client receipts on the same ZIP hashes as `20261212T235233Z-1295449/smoke`. At 1300 °C, extracting one heat unit left 1296.0734 °C (Build 129: 1196.0734 °C). The connected Create boiler reached heat level 2 while the cut rig stayed at 0, then returned to 0 after disconnection. This run did not test migration from an older save.

**EMI index pages (standalone client suite).** With authorization to run:

```sh
./test.main.kts emi-pages --client /path/client.zip --server /path/server.zip
```

The runner adds a test-only KubeJS probe to the disposable client, opens the inventory and scrolls the visible, unfiltered EMI item index one notch per rendered page. It reads the entry count and cells per page from the live sidebar. Success requires page 1 through the calculated last page in order (including any partial page), then a rendered wrap to page 1. An ignored scroll, skipped or repeated page, changed grid size, missing frame or lost client fails the run. Per-page counts and the total visited are in `generated/test-evidence/<run-id>/emi-pages/events.jsonl`; `run.json` records the terminal result after the normal lifecycle checks. This exercises EMI's wheel handler, not physical mouse delivery, pixel correctness or every recipe detail screen. It does not run with Smoke or gate releases.

**Dimension Fonts (standalone gameplay suite).** For example, with authorization to run:

```sh
./test.main.kts dimension-fonts --client dist/build-106/client/better-content.zip --server dist/build-106/server/better-content.zip
```

One fresh dedicated world and one connected full-pack client. The suite checks the live `/font audit` candidate roster against the expected Aether, Bumblezone and Nether routes (Overworld and End definitions are disabled in this pack). A missing or unexpected route fails the suite. For each route the server-only fixture command creates a charged origin and invokes the block's empty-hand use on the connected player. The suite requires fresh client receipt in the expected destination, native return-seal use, receipt back in the Overworld near that exact origin, and no remaining active/pending Font run. Evidence: `generated/test-evidence/<run-id>/dimension-fonts/{run.json,events.jsonl,server.log,client.log}`. Normal save, cleanup and ZIP hash checks still apply. This is a travel test, not proof of natural generation, survival acquisition, physical mouse input, or visual quality. It neither runs as part of Smoke nor writes a release marker.

Without explicit paths, `dist/` must contain exactly one matching `client/better-content.zip` and `server/better-content.zip` pair in the same release directory. Supply both explicit paths or neither. None of these tiers accepts `--minutes`. Overworld Tele Soak has a fixed one-hour Overworld dwell; full Tele Soak retains its five-minute-per-dimension dwells and three full-roster circuits. The standing approval covers these runs; neither `BC_PACK_EULA_ACCEPTED` nor `BC_PACK_EULA_AUTHORIZATION` is needed. A later user revocation supersedes the approval.

### Non-acceptance diagnostic replay after a failure

A code or JAR change cannot be hot-patched into a running Java client/server. After a failed run, use a **fresh disposable session** to investigate only the remaining work, without replaying every completed Tele Soak dwell/circuit hop:

```sh
./test.main.kts tele-soak --client /path/new/client.zip --server /path/new/server.zip \
  --diagnose-from /absolute/path/generated/test-evidence/FAILED_RUN/tele-soak/run.json
./test.main.kts smoke --client /path/new/client.zip --server /path/new/server.zip \
  --diagnose-from /absolute/path/generated/test-evidence/FAILED_RUN/smoke/run.json
```

The source must be a terminal **failed** run of the same tier; the new candidate may differ after a fix. A Tele Soak replay discovers and prepares the entire fresh live roster, checks that it matches the failed roster, then starts at the last attempted dimension visit (or the beginning if no visit was reached), repeating that visit's relocations before the remaining itinerary and circuits. It does not yet resume at an individual relocation ordinal. Overworld Tele Soak has no partial-hour diagnostic replay: retry its entire hour in a fresh session. Smoke reruns its short fresh lifecycle because startup and connection cannot be skipped. None reconnects to or mutates the failed fixture.

Diagnostic output lives in a separate `<tier>-diagnostic/` evidence directory, records its predecessor and checkpoint, and ends with `status: diagnostic` rather than `passed`; partial circuits and skipped dwells never generate acceptance completion. Even when all diagnostic work succeeds, **it cannot satisfy Smoke, Overworld Tele Soak, full Tele Soak or a release gate**. To accept a candidate, rerun the ordinary tier from the beginning with no `--diagnose-from`. The fail-fast runner lock, unique evidence, unchanged-ZIP hashes, fresh world and process cleanup still apply.

Old `dev`, `dist`, `debug`, targets, retry/handoff protocols and queue commands are removed, not supported aliases. `./gradlew test` remains an ordinary implementation-local check, not a third runtime tier and not a prerequisite of runtime-tier execution.

## Exact inputs and disposable profile

Each run hashes both ZIPs before starting and checks those hashes again after execution, including failure paths. The server is extracted into a new fixture, never into a player's installation. The client is assembled from its exported manifest, packaged overrides and the embedded `better-content-artifacts.json` lock. Downloads use the lock's exact URLs, filenames and digests. The runner does not consult current checkout configs/recipes/mod JARs, import another pack, or invoke `package.sh` as a fallback.

The packager creates the client artifact lock while packaging. Older exports lacking it are not silently supplemented from live source: explicitly prepare a new distribution.

Fixture-only settings are recorded in evidence: offline authentication on loopback, an ephemeral server port, reduced render/simulation distance, bounded JVM heaps (the full client uses 2–8 GiB for every tier so its initial resource reload does not exhaust a 4 GiB Smoke heap), disabled scheduled backups and disabled background Distant Horizons generation. The fixture preserves the packaged DH renderer mode even on software OpenGL; Smoke requires a renderer setup receipt in the fresh game log. Both Tele Soak tiers use a spectator client to land safely in fresh, ungenerated terrain without a prepared pad at the remote destination; the loaded-dimension probe and client/server position receipts are still mandatory. The complete packaged mod set remains installed. This profile proves this local dedicated session, not authenticated public-server login or production graphics performance.

A heartbeat executes only for the named connected player and sends a fresh unpredictable marker. Acceptance requires that marker in the real client's current output, not merely the command echoed in the server console. During an in-flight Tele Soak hop, an actual received marker may precede its dimension-conditioned arrival receipt; the independent release validator accepts that temporary unqualified marker only within the hop's existing 120-second budget. Between arrivals it requires live, dimension-qualified client evidence within 30 seconds. The separate ≥19 TPS for 30 continuously sampled seconds within 120 seconds of **every** hop and relocation remains unchanged. After the connected interval, a server kick ends the network session; the client/display processes are closed before normal server `stop`, which performs Minecraft's complete save itself. A normal run must observe a fresh all-dimensions-saved acknowledgement and a zero server exit; forced teardown cannot substitute for successful shutdown. The runner does not redundantly force a full console flush while the tick watchdog is still active.

Startup, response and shutdown deadlines bound hangs. They are not TPS, FPS, memory or performance acceptance thresholds. WARN records and nonfatal ERROR messages are retained for diagnosis, not blanket-failed. Crashes, unexpected disconnects, lost responsiveness, incomplete saves, unsuccessful shutdown, surviving owned processes and candidate mutation are failures.

## Evidence and process ownership

Evidence is retained at `generated/test-evidence/<run-id>/<smoke|overworld-tele-soak|tele-soak>/`:

- terminal `run.json`, exact candidate paths/hashes and status;
- ordered `events.jsonl`, heartbeat and diagnostic memory observations;
- full server, client, materialization and display logs;
- disposable extracted installations and saved world;
- process/thread diagnostics on failure and cleanup outcome.

Run IDs cannot overwrite an existing tier result. Inspect the first useful error and retained fixture before retrying. Reruns get fresh identities/worlds; there is no automatic retry campaign. Neither success nor failure prunes old evidence, player worlds or launcher state. Manual cleanup of known disposable runs is a separate operation.

Smoke, Overworld Tele Soak, full Tele Soak and fresh releases share a fail-fast kernel-backed runner lock. Contention exits 75 with owner metadata. The lock is a safety primitive, not a coordinator/queue service. Do not bypass the supported facade to run heavyweight Gradle tasks.

## Standalone start/stop stress (server only)

```sh
./test.main.kts start-stop-stress --server dist/build-114/server/better-content.zip \
  --world same --minutes 120 --timeout-minutes 45
```

Select the intended packaged server ZIP (Java 17). `same` (default) reopens the previous cycle's disposable save; `fresh` extracts a separate clean server for every cycle, including its world-management state. No client, existing player world, or release marker is used. Both modes take the shared pack-test runner lock.

`--minutes` (default 60) controls whether to **start another cycle**. The current cycle finishes even if it exceeds the budget. `--timeout-minutes` (default 30) is a separate fail-safe limit for each wait: startup marker, command reply, tick recovery, shutdown and resource release. Both options take positive whole minutes. No timeout counts as success.

After the playable server logs `Done`, the runner sends `list` on the dedicated console and waits for a fresh player-count reply. That marks command readiness, not world stability. Separately, the runner checks tick health: each boot must respond to fresh `forge tps` probes with ≥19 overall TPS across a 30-second observation window. A low sample or a gap over five seconds resets that window. Each `stop` must produce a fresh all-dimensions save acknowledgement, exit zero, and leave a parseable `level.dat`. Before another cycle the tracked process tree must be gone and the world’s `session.lock` acquirable. There is no fixed shutdown delay. In `same` mode the next boot checks the prior save hash before launch. A failed cycle ends the run without retry. Inspect `generated/test-evidence/start-stop-stress-*/events.jsonl` and `cycle-*/server.log`; only a terminal `passed` event means completion. Fixtures are retained: **fresh mode needs space for an unpacked server and save per cycle**. This checks server lifecycle, not player inventory continuity or release readiness.

## Fresh distributions: explicit, optional runtime tiers

Epic ParCool's animation accessor returns a client-only ParCool class, although upstream registers it as common. Valkyrien Skies similarly registers a Chain Conveyor renderer in common and an unsupported vibration interface injector. New candidate descriptors require the **original pinned Epic ParCool and Valkyrien Skies JARs on both sides**. Better Compat Fixes owns exact upstream Mixin cancellation (via its packaged MixinSquared dependency) and the bounded VS vibration replacement. Packaging rejects any `bc-interface` derivative and requires the provider's cancellation service and JarJar dependency. MixinSquared cancels at target pre-apply, so packaging alone cannot rule out an earlier config-parse or server entrypoint failure. Build 109's `ready.json` records Smoke and both Tele Soaks passed on its exact ZIP pair (visual not run). That result does not qualify a later candidate or verify every integration.

**Earlier generated pairs containing a derivative are immutable local evidence**, and neither a package-ready nor Smoke-ready marker authorizes uploading them. Historical recipes and scripts remain in recovery and under `docs/historical/`; old Git history is retained, not the active pack index. No binary publication or redistribution authorization is granted by this change; review bundled dependency terms and produce fresh exact-pair runtime evidence before any release claim.

Better World Management is an active runtime provider for Better Spawns and Better Discovery Guides. Its custom initial-spawn search remains removed. For the ordinary source-aware build, supply a reviewed `better-chemlib-hazards-0.2.0.jar` as the **nonshipping** feasibility API fixture. Use a directory containing only that reviewed JAR; do not put Hazards in `mods/`.

```sh
fixtures=$(mktemp -d "${TMPDIR:-/tmp}/bc-release-fixtures.XXXXXX")
cp ../mod_source/better-chemlib-hazards/build/libs/better-chemlib-hazards-0.2.0.jar "$fixtures/"
BC_RELEASE_COMPILE_FIXTURE_DIR="$fixtures" BC_RELEASE_FORCE_REBUILD_ALL=1 \
  ./release.main.kts --runtime-tiers smoke
```

Omit `BC_RELEASE_FORCE_REBUILD_ALL=1` for an incremental source-aware dist; omit `--runtime-tiers smoke` for package-only. Additional runtime tiers may be selected explicitly, e.g. `--runtime-tiers smoke,overworld-tele-soak,tele-soak`.

Fresh release preparation reuses source-identical bundled custom JARs and stages changed runtime sources in dependency order. Building uses `stageRuntimeJar`, not `clean`, `verifyFull` or a blanket repository test sweep. Native staging uses the shared `$HOME/.tmp/better-content-gradle.lock` and caps each Gradle invocation at two workers; the preparation job count does not bypass Forge/MCP cache serialization. Local verification belongs to the owning repository and is deliberately separate from release acceptance.

The ordinary route can reuse source-identical bundled JARs. The force switch instead rebuilds every active source-owned JAR with Gradle's `--no-build-cache --rerun-tasks`, in provider order, before packaging. Compile-only inputs are recorded in `release/provider-inputs.tsv` under the run's evidence directory and are not deployed. The current Cooking-retired source route rejects `--use-bundled-mods`; the force switch does not select or relax `--fresh-source-plan` qualification and does not run the owning repositories' test suites. Celestial Events is an active typed provider for Fonts in the candidate manifest. See [custom mod workspace](implementation.md#custom-mod-workspace).

The release flow refreshes Packwiz, snapshots existing releases, invokes the packager **once**, selects exactly one newly created complete ZIP pair, validates the archive inventory and unchanged hashes, then atomically writes `dist/<release>/package-ready.json`. This means packaged only, not client/server tested. The default `--runtime-tiers none` runs no runtime tier. Explicitly select ordered, nonduplicate `smoke`, `overworld-tele-soak`, and/or `tele-soak` with `--runtime-tiers`; neither `--soak-minutes` nor standalone `soak` is supported. Every selected tier runs on the **same unchanged ZIP pair**, with a fresh world/real client, shared runner lock and its ordinary full validation. No repackaging occurs after packaging. Previous accepted and failed releases are retained.

`dist/<release>/ready.json` is issued only if **requested Smoke passes** and every other tier requested in that release also passes. It is Smoke-certified, not proof of unrun Overworld Tele Soak, full Tele Soak or visual review. The immutable package marker records selected runtime tiers as `pending` and unselected tiers as `not_run`; the separate release result records `passed`/`failed`/`not_run`. A Smoke-ready marker records `passed`/`not_run` with exact candidate hashes and receipt hashes for passed tiers. A requested-tier failure leaves the package marker and failure evidence but **no** ready marker. Later standalone tier runs record separate evidence; they do not rewrite existing package or Smoke claims. `--skip-tests` does not exist. `dist.sh` is only a package-once primitive, not a release marker. With multiple retained ZIP pairs, supply both paths explicitly for standalone tiers.

### Strict qualified fresh-source candidate

This separate **pack-release route** still has its existing all-source qualification rules. The current consolidation deliberately uses the non-strict experimental route: freshly rebuild every included source-owned JAR, run existing source/unit checks, then run exact-artifact Smoke. No strict full-source qualification, Overworld Tele Soak, full Tele Soak, native campaign or visual acceptance is claimed. The user's later reduction of the Better Cooking **recipe-migration task** does not require using this strict route or completing unrelated Cooking gameplay gates to make recipe edits; nor does it grant an exception to strict-release requirements if that route is selected.

`./release.main.kts --fresh-source-plan /absolute/path/qualified-plan.json --runtime-tiers smoke` is the strict route, distinct from an ordinary force rebuild. Cooking is retired, not an active source or a bundled fallback. This path requires a fresh qualification for **every approved active custom source**, including a **new World Management JAR and supervisor script**: no fixed membership count and no substitution of Build 1's accepted World Management bytes. Plans and receipts bind source, test, build, provider hashes, native checks, supervisor snapshot and the independent current-request cohort bound (`BC_FRESH_SOURCE_REQUEST_NOT_BEFORE_UTC`). Qualified raw JAR hashes must agree with staged and packaged bytes. Build 1's historical archive/hash guard stays intact; it is not authorization for a new artifact. Unqualified or source-only projects cannot be activated to fill the cohort. Third-party binaries remain hash-pinned.

The standing full-pack world approval requires no per-run environment tokens. Strict source qualification remains mandatory even if no runtime tier is requested. Tele Soak, when selected, retains the complete raw-event/live-roster/remote-relocation/TPS/lifecycle checks; omitting it makes no Tele Soak claim. Packaging writes the separate `package-ready.json`; a selected Smoke must pass before its distinct `ready.json` exists. Smoke alone does not qualify recipe migration or gameplay. Never mutate accepted Build 1 or repackage a candidate after a failed tier.

### Independent visual tier (optional, separate invocation)

After a candidate is packaged, a **different identified reviewer** may conduct a fresh owned, real-client, in-world session and submit its capture/review receipts using `./release.main.kts --visual-tier /absolute/path/package-ready.json --visual-review /absolute/path/review.json`. Validation binds the actual package marker, unchanged ZIP hashes, provenance/inventory, candidate/world identity, reviewer independence, in-world screenshots and authentic input log, save and cleanup. A failed or stale review cannot become acceptance; attempted world identities are retained to prevent reuse. Success creates separate `generated/test-evidence/<run-id>/visual/receipt.json` and **never rewrites** `package-ready.json` or `ready.json`. No synthetic mouse evidence or old-world screenshots. The first Smoke-only candidate does **not** run this tier. Historical `--finalize-visual PENDING_JSON --visual-review REVIEW_JSON` is retained solely for previously issued pending receipts; it does not approve a new candidate.

## Local regressions

**2026-11-17 maintenance-value pruning:** the active Kotlin suite at that checkpoint contained **309 `@Test fun`
declarations**, down from 481. The 172 retired methods and original mixed classes are preserved
in the [retired meta-test archive](historical/retired-meta-tests-2026-11-17/README.md), outside
active compilation and execution—not as another maintained test profile. Counts are source
counts, not passing results. Synthetic approval/provenance/qualification fixtures and redundant
evidence bookkeeping were retired even inside driver/client test areas. Mixed classes retain
their useful assertions unchanged: game action/outcome checks, crafting-root calculations,
process/save/workspace/ZIP safety and real runtime-tier measurements. Actual gameplay scenario
implementations, native GameTests and custom-mod tests are unchanged. No blanket package
exclusion, weaker assertions or replacement qualification system was added. Both worker-provenance
bridges are archived; their previous failures are not converted to passes. Main/test compilation
passed after pruning; no test or world run was performed for this change.

```sh
./gradlew test
python3 .github/scripts/test_prepare_provider_jars.py
node scripts/test_tacz_machine_recipes.js
```

The small pack-local checks protect retained process cleanup, lifecycle/duration behavior, artifact materialization, provider staging and release-result identity. Local checks also require Node.js to execute the real KubeJS culinary policy consumer against its quarantined audit policy, proving that retained historical IDs install no recipes. The Python materializer checks retain their 30-second local test-process budget. The separate supervisor transaction check has its own three-minute local test-process budget; neither changes any pack runtime acceptance deadline. They do not start Minecraft and are not runtime-tier dependencies.

Feature regressions live in their owning independent source repositories under `../mod_source/`, using their documented JVM/native GameTest checks. Existing local behavioral coverage replaces duplicate source-text assertions. Pack-authored recipe/configuration/teaching choices do not acquire a false mod owner; the old bulk source/prose/recipe assertions were retired rather than recreated as a legacy suite.

Headless native tests do not prove real-client rendering or the full integration matrices that were deliberately removed. In particular the World Management shell supervisor stays pack-owned; pure archive/state tests do not establish its entire successor-world transaction.
