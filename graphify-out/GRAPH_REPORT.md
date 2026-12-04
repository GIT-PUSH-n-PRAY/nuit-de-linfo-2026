# Graph Report - nuit-de-linfo-2026  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2776 nodes · 7048 edges · 171 communities (141 shown, 30 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5529b4f9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 117
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124
- Community 125
- Community 126
- Community 127
- Community 128
- Community 129
- Community 130
- Community 131
- Community 132
- Community 133
- Community 134
- Community 135
- Community 136
- Community 137
- Community 138
- Community 139
- Community 140
- Community 141
- Community 142
- Community 143
- Community 144
- Community 145
- Community 147
- Community 148
- Community 149
- Community 150
- Community 151
- Community 152
- Community 153
- Community 154
- Community 155
- Community 156
- Community 157
- Community 158
- Community 159
- Community 160
- Community 161
- Community 162
- Community 163
- Community 164
- Community 165
- Community 166

## God Nodes (most connected - your core abstractions)
1. `l()` - 116 edges
2. `react` - 89 edges
3. `D()` - 85 edges
4. `list()` - 78 edges
5. `check()` - 60 edges
6. `create()` - 59 edges
7. `retrieve()` - 58 edges
8. `vitest` - 55 edges
9. `three` - 49 edges
10. `delete()` - 43 edges

## Surprising Connections (you probably didn't know these)
- `arc()` --indirect_call--> `R()`  [INFERRED]
  src/components/three/museum/Rotunda.tsx → api/mnemo.js
- `handleMnemo()` --calls--> `at()`  [EXTRACTED]
  server/mnemo.ts → src/features/mnemo/core/at.ts
- `close()` --calls--> `normalize()`  [EXTRACTED]
  tests/mnemo/ballPath.test.ts → src/features/mnemo/core/spin.ts
- `configurePreviewServer()` --calls--> `createViteBghMiddleware()`  [EXTRACTED]
  vite.config.ts → server/bghAgent.mjs
- `configureServer()` --calls--> `createViteBghMiddleware()`  [EXTRACTED]
  vite.config.ts → server/bghAgent.mjs

## Import Cycles
- None detected.

## Communities (171 total, 30 thin omitted)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (49): axe-core, @testing-library/react, vitest, AudioGuide(), exhibit, FakeUtterance, renderFallback(), synth (+41 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (52): author, description, devDependencies, axe-core@^4.14.1, cross-env@^10.1.0, esbuild@^0.28.2, eslint@^10.16.0, @gltf-transform/cli@^4.5.1 (+44 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (37): @react-three/fiber, frames, Constellation(), CORE, POSITIONS, setCursor(), CosmosCanvas(), Nebula() (+29 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (46): angleDelta(), createNav(), forward(), Leg, NavSnapshot, GOAL_FOG, Navigator(), zoneKey() (+38 more)

### Community 5 - "Community 5"
Cohesion: 0.10
Nodes (44): DecorModel(), useFinish(), useTrim(), useWallFinish(), Ready(), Props(), PropStand(), arc() (+36 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (11): Finding, main(), Report, Scanner, snippet(), visit_AugAssign(), visit_Call(), visit_Compare() (+3 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (35): three, Bay(), BayLight(), eraName(), FeaturePanel(), HeroModel(), useEvents(), Vitrine() (+27 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (9): Salvia.Loyers, FakeBalanceService, Calls, IBalanceService, Sample, Tenant, RentReport, RentReportGreen (+1 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (34): collect(), FLOOR_CHIPS, markJackpot(), PAYOUT, settle(), spendHint(), Stake, START_CHIPS (+26 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (45): aborted(), adoptRequestHeaders(), assertRequest(), beginRequestNetwork(), beginRequestPlanning(), beginRequestPreparation(), bindRequest(), call() (+37 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (30): CARNET_PATH, CASINO_BASE, exhibitHref(), exhibitLinkLabel(), Linkable, MUSEUM_HOME, MUSEUM_ROOMS, CatalogueCard() (+22 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (44): _0(), $A(), bA(), Bu(), Cg(), constructor(), _createChatCompletion(), cuid() (+36 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (30): ARCHIVE, Body, CANON, createRateLimiter(), Deps, expired, FALLBACK, handleMnemo() (+22 more)

### Community 14 - "Community 14"
Cohesion: 0.07
Nodes (35): Props, blocker, FinishMaps, FinishOptions, loaded, loadFinish(), prepare(), decode (+27 more)

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (29): byId, exhibits, getExhibit(), modules, parseExhibits(), relatedExhibits(), valid, rooms (+21 more)

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (41): ac(), af(), AT(), _c(), Ca(), cD(), content(), dc() (+33 more)

### Community 17 - "Community 17"
Cohesion: 0.08
Nodes (34): BayProps, Bays, BaySlot, Culler(), fx(), GallerySceneProps, LoadSignal(), Register (+26 more)

### Community 18 - "Community 18"
Cohesion: 0.06
Nodes (39): a0(), B$(), c0(), Ch(), cz(), decode(), dz(), fd() (+31 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (26): ExhibitCard3D(), ExhibitImage(), RealBadge(), roomStyle(), roomVar(), useInView(), hasWebGL(), subscribe() (+18 more)

### Community 20 - "Community 20"
Cohesion: 0.06
Nodes (36): _6(), Ar(), AU(), b6(), bl(), bR(), cidrv6(), d6() (+28 more)

### Community 21 - "Community 21"
Cohesion: 0.06
Nodes (36): base64url(), check(), date(), duration(), endsWith(), gte(), includes(), int() (+28 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (23): react, react-router, JACKPOT_PATH, defaults(), loadWallet(), saveWallet(), Wallet, PrefsContext (+15 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (30): StationProps, COOL, Decor(), FOG_FUTURE, FOG_PAST, MuseumScene(), MuseumSceneProps, Rig() (+22 more)

### Community 24 - "Community 24"
Cohesion: 0.10
Nodes (14): at(), cryptoInt(), landingRotation(), pocketAtPointer(), pocketCenterAngle(), POINTER_DESKTOP, randomIndex(), SPIN_MS (+6 more)

### Community 25 - "Community 25"
Cohesion: 0.12
Nodes (30): easeOutQuart(), normalize(), POINTER_COMPACT, BALL_RADIUS, ballAt(), BOWL_IN, easeInOut(), POCKET_R (+22 more)

### Community 26 - "Community 26"
Cohesion: 0.07
Nodes (33): aE(), bm(), bN(), cidrv4(), ck(), createCharacter(), createVariation(), ct() (+25 more)

### Community 27 - "Community 27"
Cohesion: 0.08
Nodes (32): adminAPIKeyAuth(), authHeaders(), bearerAuth(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), calculateDefaultRetryTimeoutMillis(), _callApiKey() (+24 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (26): allowIp(), ASK_SCHEMA, auditStoryVsMetadata(), buildFallbackAsk(), buildFallbackInvestigation(), buildFallbackMemo(), buildFallbackStressCase(), computeScenarioMath() (+18 more)

### Community 29 - "Community 29"
Cohesion: 0.07
Nodes (30): Bj(), cc(), _D(), EC(), Fj(), Hj(), hU(), iT() (+22 more)

### Community 30 - "Community 30"
Cohesion: 0.07
Nodes (30): dependencies, @fontsource/fraunces@^5.3.0, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/space-grotesk@^5.3.0, @fontsource-variable/atkinson-hyperlegible-next@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, fuse.js@^7.5.0 (+22 more)

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (20): KONAMI, konamiDetector(), FADE_MS, IDLE_GRACE_MS, MEMORY_FLOOR, memoryLevel(), memoryWords(), Avatar (+12 more)

### Community 32 - "Community 32"
Cohesion: 0.12
Nodes (25): AgentInspectorBoxProps, AuditedRecommendationsResult, commit(), currentState, emit(), emptyState(), listeners, loadState() (+17 more)

### Community 33 - "Community 33"
Cohesion: 0.07
Nodes (27): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+19 more)

### Community 34 - "Community 34"
Cohesion: 0.13
Nodes (21): byId, defaultMode(), Drawer(), ERA_NAME, ExhibitPanel(), GalleryScene, Help(), KEYS (+13 more)

### Community 35 - "Community 35"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, BEFORE, jobs, test, name, on (+18 more)

### Community 36 - "Community 36"
Cohesion: 0.13
Nodes (24): dk(), DU(), ey(), fk(), FU(), getNextPage(), getPaginatedItems(), hasNextPage() (+16 more)

### Community 37 - "Community 37"
Cohesion: 0.10
Nodes (23): cancel(), compact(), complete(), create(), Gg(), JT(), listFiles(), mI() (+15 more)

### Community 38 - "Community 38"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+14 more)

### Community 39 - "Community 39"
Cohesion: 0.11
Nodes (9): credits, entry, i, [id, output, budget = "2", usedFor = ""], UA, work, budget, [input, output, budget = "2"] (+1 more)

### Community 40 - "Community 40"
Cohesion: 0.11
Nodes (22): authorizePlannedRequest(), e0(), Eh(), eO(), Ez(), fetch(), gd(), getToken() (+14 more)

### Community 41 - "Community 41"
Cohesion: 0.09
Nodes (22): scripts, build, build:api, coverage, dev, e2e, e2e:live, gen:audio (+14 more)

### Community 42 - "Community 42"
Cohesion: 0.15
Nodes (15): HINT_COST, CardBack(), keptLine(), plural(), Props, SLOTS, STAKES, Table() (+7 more)

### Community 43 - "Community 43"
Cohesion: 0.17
Nodes (14): A11yToolbar(), SIZES, Toggle, FloatingHud(), linkClass(), Logo(), NAV, Celebration() (+6 more)

### Community 44 - "Community 44"
Cohesion: 0.18
Nodes (16): Wings, AnyMaterial, Batch, batchStatic(), unchanged(), excluded(), hex(), MAPS (+8 more)

### Community 45 - "Community 45"
Cohesion: 0.20
Nodes (19): glow(), RAIL_Y, FLAT, FloorBand(), FloorYears(), Node(), Piece, pieces() (+11 more)

### Community 46 - "Community 46"
Cohesion: 0.28
Nodes (16): Timeline3D(), Timeline3DProps, YearInlays(), FIRST_YEAR, LAST_YEAR, PRESENT, TimelineStop, timelineStops() (+8 more)

### Community 47 - "Community 47"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+12 more)

### Community 48 - "Community 48"
Cohesion: 0.19
Nodes (13): DecodingText(), ExhibitDetail(), Props, Props, VideoPlayer(), DefiExhibitSlot(), RelatedTrustBadge(), useAuditedRecommendations() (+5 more)

### Community 49 - "Community 49"
Cohesion: 0.22
Nodes (15): bevelledFrame(), Picture(), Artwork(), bevelledFrame(), ExhibitStation(), HeroModel(), Plaque(), Vitrine() (+7 more)

### Community 50 - "Community 50"
Cohesion: 0.11
Nodes (17): jobs, tps-challenge, name, on, push, workflow_dispatch, permissions, contents (+9 more)

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (10): root, openMuseum(), page(), prefetchRoutes(), router, ROUTES, CrashPage(), renderFailingRoute() (+2 more)

### Community 52 - "Community 52"
Cohesion: 0.21
Nodes (14): AgentServerOptions, askAgentInspector(), generateAgentAuditMemo(), generateAgentStressCase(), investigateWithAgent(), postAgent(), AgentInspectorBox(), handleAskSubmit() (+6 more)

### Community 53 - "Community 53"
Cohesion: 0.22
Nodes (13): Architecture(), Columns(), EndWall(), Gateway(), WingSegment(), DIR, ENV, urls() (+5 more)

### Community 54 - "Community 54"
Cohesion: 0.18
Nodes (12): Exhibit, Ctx, Cue, sound, Casino(), IconDice(), useMediaQuery(), hasClass() (+4 more)

### Community 55 - "Community 55"
Cohesion: 0.11
Nodes (17): compilerOptions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 56 - "Community 56"
Cohesion: 0.12
Nodes (7): ROUTES, State, STATES, @playwright/test@^1.65.2, @playwright/test, PAGES, rows

### Community 57 - "Community 57"
Cohesion: 0.16
Nodes (11): zod@^4.6.7, zod, MnemoAI, Card, Theme, Year, Theme, THEME_LABEL (+3 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (15): args, AUTO, BASE, CPU, JSON_OUT, measure(), PHASES, PROFILES (+7 more)

### Community 59 - "Community 59"
Cohesion: 0.22
Nodes (16): _addRun(), _connected(), _createAssistantStream(), _createOrRetrieveResponse(), _createThreadAssistantStream(), _createToolAssistantStream(), _fromReadableStream(), _listenForAbort() (+8 more)

### Community 60 - "Community 60"
Cohesion: 0.18
Nodes (13): at, DETAIL_LAYER, detailCounts(), faders, flagDetail(), INVISIBLE, isText(), resetDetails() (+5 more)

### Community 61 - "Community 61"
Cohesion: 0.18
Nodes (9): createSvgWheelView(), setBall(), setRotor(), easeInOut(), Els, noopView, useWheel(), BALL_POCKET_R (+1 more)

### Community 62 - "Community 62"
Cohesion: 0.15
Nodes (15): B0(), fetchWithTimeout(), H0(), hh(), iA(), iz(), J0(), K0() (+7 more)

### Community 63 - "Community 63"
Cohesion: 0.25
Nodes (15): BO(), cN(), Dn(), EN(), FO(), ht(), jN(), Kf() (+7 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (15): C4(), D4(), E4(), h4(), i6(), m4(), N4(), n6() (+7 more)

### Community 65 - "Community 65"
Cohesion: 0.17
Nodes (9): @react-three/drei, GatedReflectorProps, @react-three/fiber, ThreeElements, acquireReflection(), Settings, shared, SharedReflection (+1 more)

### Community 66 - "Community 66"
Cohesion: 0.19
Nodes (9): exhibits, only, ids, OBJECTS, only, generate(), inlinePart(), KEY (+1 more)

### Community 67 - "Community 67"
Cohesion: 0.20
Nodes (10): DefiExhibitSlot(), DefiNavSlot(), BASE_SCENARIOS, DataDetectivePanel(), formatDateSafe(), formatPts(), QUICK_MOTIFS, timeFormat (+2 more)

### Community 68 - "Community 68"
Cohesion: 0.16
Nodes (14): bE(), cv(), Dw(), Fw(), iv(), nm(), nv(), Nw() (+6 more)

### Community 69 - "Community 69"
Cohesion: 0.15
Nodes (4): expectLandedYear(), status(), @axe-core/playwright@^4.14.1, @axe-core/playwright

### Community 70 - "Community 70"
Cohesion: 0.23
Nodes (8): cap(), createGroqAI(), FAKE_SCHEMA, Opts, TEXT_SCHEMA, tidyFalc(), tidySummary(), tidyTitle()

### Community 71 - "Community 71"
Cohesion: 0.23
Nodes (9): HolographicImage3D(), LIMIT, Relief(), Rotation, Model(), ModelInspector(), ModelProps, useNormalised() (+1 more)

### Community 72 - "Community 72"
Cohesion: 0.21
Nodes (10): Props, Props, ModelProps, DefiExhibitSlot(), DefiNavSlot(), defiRoutes, defiRoutes, DataDetectivePanelProps (+2 more)

### Community 73 - "Community 73"
Cohesion: 0.17
Nodes (12): bv(), createAndPoll(), GI(), gO(), nk(), ok(), poll(), rk() (+4 more)

### Community 74 - "Community 74"
Cohesion: 0.26
Nodes (9): ChronoJump(), Props, useRouteFocus(), COVERED_STAGES, DEFAULT_NEBULA, Stage, useStage(), CosmosCanvas (+1 more)

### Community 75 - "Community 75"
Cohesion: 0.29
Nodes (7): POCKETS, PRESENT_YEAR, YEARS, DISC_R, WheelTheme, idle, TABLE_POINTER

### Community 76 - "Community 76"
Cohesion: 0.20
Nodes (11): _4(), A4(), cl(), I4(), Kb(), ll(), uU(), v4() (+3 more)

### Community 77 - "Community 77"
Cohesion: 0.20
Nodes (11): AA(), DO(), kI(), MO(), nullish(), oe(), optional(), pE() (+3 more)

### Community 78 - "Community 78"
Cohesion: 0.24
Nodes (11): aj(), eg(), ej(), ij(), nj(), oj(), rj(), sj() (+3 more)

### Community 79 - "Community 79"
Cohesion: 0.25
Nodes (11): cx(), Ih(), d(), ox(), py(), vv(), vz(), x() (+3 more)

### Community 80 - "Community 80"
Cohesion: 0.18
Nodes (11): done(), finalChatCompletion(), finalContent(), finalFunctionToolCall(), finalFunctionToolCallResult(), finalMessage(), finalMessages(), finalResponse() (+3 more)

### Community 81 - "Community 81"
Cohesion: 0.18
Nodes (10): @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.15.0, typescript-eslint@^8.74.0, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 82 - "Community 82"
Cohesion: 0.33
Nodes (9): f(), polar(), Props, RAYS, sectorPath(), SECTORS, SEPARATORS, STUDS (+1 more)

### Community 83 - "Community 83"
Cohesion: 0.22
Nodes (7): createViteBghMiddleware(), resolveGroqApiKey(), LOOKUP, offline, unreachable, configurePreviewServer(), configureServer()

### Community 84 - "Community 84"
Cohesion: 0.22
Nodes (7): bghRoutes, decisionStore, DataDetectivePage(), handleGenerateMemo(), dateTimeFormat, formatDateSafe(), AgentMemoResponse

### Community 85 - "Community 85"
Cohesion: 0.49
Nodes (10): abort(), _createIterator(), emitted(), events(), off(), on(), [(Re=new WeakMap,Jd=new WeakMap,ln=new WeakMap,fi=new WeakMap,tt=new WeakMap,Ut=new WeakMap,$t=new WeakMap,ye=new WeakSet,cg=function(){this.ended||($(this,ln,new Set,"f"),$(this,tt,void 0,"f"),$(this,$t,{bytes:0,fragments:0,work:0},"f"))},Eo=function(n){let i=l(this,fi,"f")[n.index];return i||(i={content_done:!1,content_parse_state:void 0,refusal_done:!1,logprobs_content_done:!1,logprobs_refusal_done:!1,done_tool_calls:new Set,current_tool_call_index:null,tool_call_parse_states:new Map,tool_call_identities:new Map},l(this,fi,"f")[n.index]=i,i)},lg=function(n){if(this.ended)return;let i=new WeakMap,r=l(this,ye,"m",_A).call(this,n,i);this._emit("chunk",n,r);for(let s of n.choices){let o=i.get(s),a=r.choices[o?.index??s.index],u=o?.tool_calls??[],{delta:c}=s,d=mr(l(this,Re,"f")?.response_format),f=d||l(this,Ut,"f"),p=f?nc(a):a.message,m=f?Lt(p,"refusal"):p.refusal,_=!m&&d?Lt(p,"content"):p.content;c?.content!=null&&p.role==="assistant"&&_&&(this._emit("content",c.content,_),this._emit("content.delta",{delta:c.content,snapshot:_,parsed:p.parsed})),c?.refusal!=null&&p.role==="assistant"&&m&&this._emit("refusal.delta",{delta:c.refusal,snapshot:m}),s.logprobs?.content!=null&&p.role==="assistant"&&this._emit("logprobs.content.delta",{content:s.logprobs?.content,snapshot:a.logprobs?.content??[]}),s.logprobs?.refusal!=null&&p.role==="assistant"&&this._emit("logprobs.refusal.delta",{refusal:s.logprobs?.refusal,snapshot:a.logprobs?.refusal??[]});let w=l(this,ye,"m",Eo).call(this,a);a.finish_reason&&(l(this,ye,"m",fg).call(this,a),w.current_tool_call_index!=null&&l(this,ye,"m",dg).call(this,a,w.current_tool_call_index));for(let k of u)w.current_tool_call_index!==k.index&&(l(this,ye,"m",fg).call(this,a),w.current_tool_call_index!=null&&l(this,ye,"m",dg).call(this,a,w.current_tool_call_index)),w.current_tool_call_index=k.index;for(let k of u){let I=p.tool_calls?.[k.index];if(I?.type)if(I.type==="function"){let E=w.tool_call_identities.get(k.index),z;if(E?.parseable){let U=Lt(I.function,"arguments");if(typeof U!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");z=U}else z=I.function.arguments;this._emit("tool_calls.function.arguments.delta",{name:I.function.name,index:k.index,arguments:z,parsed_arguments:I.function.parsed_arguments,arguments_delta:k.arguments_delta})}else I.type!=="custom"&&I}}},dg=function(n,i){let r=l(this,ye,"m",Eo).call(this,n);if(r.done_tool_calls.has(i))return;let o=(l(this,Ut,"f")?nc(n):n.message).tool_calls?.[i];if(!o)throw new Error("no tool call snapshot");let a=r.tool_call_identities.get(i);if(a&&mg(o,a),!o.type)throw new Error("tool call snapshot missing `type`");if(o.type==="function"){let u=l(this,Re,"f")?.tools?.find(p=>pr(p)&&p.function.name===o.function.name),c=null,d=Qt(u)||u?.function.strict===!0,f;if(d){l(this,tt,"f")&&l(this,ye,"m",zo).call(this,l(this,tt,"f"));let p=Lt(o.function,"arguments");if(typeof p!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");f=p}else f=o.function.arguments;Qt(u)?c=u.$parseRaw(pi(f)):u?.function.strict&&(c=Tr({type:"json_schema",$parseRaw:void 0},pi(f))),n.finish_reason&&r.done_tool_calls.add(i),this._emit("tool_calls.function.arguments.done",{name:o.function.name,index:i,arguments:f,parsed_arguments:c})}else o.type!=="custom"&&o},fg=function(n){let i=l(this,ye,"m",Eo).call(this,n),r=mr(l(this,Re,"f")?.response_format),s=r||l(this,Ut,"f"),o=s?nc(n):n.message,a=s?Lt(o,"refusal"):o.refusal,u=!a&&r,c=u?Lt(o,"content"):o.content;c!=null&&(c!==""||!a&&!o.tool_calls?.length&&!o.function_call)&&!i.content_done&&(u&&l(this,tt,"f")&&l(this,ye,"m",zo).call(this,l(this,tt,"f")),i.content_done=!0,this._emit("content.done",{content:c,parsed:a?null:Tr(l(this,Re,"f")?.response_format,u?pi(c):c)})),a&&!i.refusal_done&&(i.refusal_done=!0,this._emit("refusal.done",{refusal:a})),n.logprobs?.content&&!i.logprobs_content_done&&(i.logprobs_content_done=!0,this._emit("logprobs.content.done",{content:n.logprobs.content})),n.logprobs?.refusal&&!i.logprobs_refusal_done&&(i.logprobs_refusal_done=!0,this._emit("logprobs.refusal.done",{refusal:n.logprobs.refusal}))},zo=function(n){let i={bytes:0,fragments:0,work:0},r=mr(l(this,Re,"f")?.response_format),s=new WeakMap,o=wA(n,"choices",Hd,"choice");if(!o)throw new b("Chat completion stream contains an unsafe snapshot choice collection");for(let a=0;a<o.length;a+=1){let u=pg(o,a);if(!u)continue;let c=nc(u),d=Lt(c,"refusal"),f=Lt(c,"content"),p=new Map,m=wA(c,"tool_calls",dn,"tool-call");s.set(u,Object.freeze({message:c,content:f,refusal:d,toolCallCollection:m,toolCalls:p}));let h=l(this,fi,"f")[u.index];r&&!d&&typeof f=="string"&&pi(f,i,l(this,$t,"f"));for(let[_,w]of h?.tool_call_identities??[]){let k=m&&pg(m,_);if(!k)throw new b("Chat completion stream contains a changed tool call identity");mg(k,w)}if(l(this,Ut,"f"))for(let _=0;_<(m?.length??0);_+=1){let w=pg(m,_);if(!w)continue;let k=Xd(w);if(!k){let U=Object.getOwnPropertyDescriptor(w,"type");if(U&&!("value"in U))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");if(U?.value!=="function")continue;let O=Object.getOwnPropertyDescriptor(w,"function");if(O&&!("value"in O))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");if(O&&typeof O.value=="object"&&O.value!==null){let j=Object.getOwnPropertyDescriptor(O.value,"name");if(j&&!("value"in j))throw new b("Chat completion stream contains an unsafe structured JSON snapshot")}continue}if(!jd(l(this,Re,"f"),{type:k.type,function:{name:k.name}}))continue;let I=Object.getOwnPropertyDescriptor(w,"function");if(!I||!("value"in I))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");let E=I.value,z=Lt(E,"arguments");if(typeof z!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");pi(z,i,l(this,$t,"f")),p.set(_,Object.freeze({tool:w,function:E,type:k.type,name:k.name,arguments:z}))}}return s},rc=function(){if(this.ended)throw new b("stream has ended, this shouldn't happen");let n=l(this,tt,"f");if(!n)throw new b("request ended without sending any chunks");let i=l(this,ye,"m",zo).call(this,n),r=l(this,ln,"f");return $(this,ln,new Set,"f"),$(this,tt,void 0,"f"),$(this,fi,[],"f"),xj(n,l(this,Re,"f"),r,i)},_A=function(n,i){var r,s,o,a,u;let c=l(this,tt,"f"),{choices:d,obfuscation:f,...p}=n;if(c)n.id&&ic(c,p);else{let _={...p,choices:[]};$(this,tt,_,"f"),c=_}let m=l(this,Re,"f")?.n,h=typeof m=="number"&&Number.isSafeInteger(m)&&m>0?Math.min(m,Hd):Hd;for(let _ of n.choices){let{delta:w,finish_reason:k,index:I,logprobs:E=null,...z}=_,U=[];if(i.set(_,Object.freeze({index:I,tool_calls:U})),!Number.isSafeInteger(I)||I<0||I>=h)throw new b(`Chat completion stream contains an invalid choice index: ${I}`);let O=c.choices[I];if(!O){let V={finish_reason:k??null,index:I,message:{},logprobs:null,...z};c.choices[I]=V,O=V}if((mr(l(this,Re,"f")?.response_format)||l(this,Ut,"f"))&&Lt(nc(O),"refusal"),E)if(O.logprobs){let{content:V,refusal:we,...de}=E;ic(O.logprobs,de),V&&((r=O.logprobs).content??(r.content=[]),O.logprobs.content.push(...V)),we&&((s=O.logprobs).refusal??(s.refusal=[]),O.logprobs.refusal.push(...we))}else O.logprobs={...E},E.content&&(O.logprobs.content=[...E.content]),E.refusal&&(O.logprobs.refusal=[...E.refusal]);if(k&&(O.finish_reason=k,l(this,Re,"f")&&(l(this,Jd,"f")||Kh(l(this,Re,"f"))))){if(k==="length")throw new on;if(k==="content_filter")throw new sn}if(ic(O,z),!w){Object.freeze(U);continue}l(this,ln,"f").delete(I);let{audio:j,content:T,refusal:M,function_call:N,role:B,...L}=w,{tool_calls:W,...ee}=L,ie=F(L,"tool_calls")?W:w.tool_calls;if(ic(O.message,ee),j?.expires_at!=null&&j.id==null&&j.data==null&&j.transcript==null&&T==null&&M==null&&N==null&&B==null&&ie==null&&Object.keys(ee).length===0&&l(this,ln,"f").add(I),M&&(O.message.refusal=(O.message.refusal||"")+M),B&&(O.message.role=B),j){let V=(o=O.message).audio??(o.audio={});j.id!=null&&(V.id=j.id),j.data!=null&&(V.data=(V.data??"")+j.data),j.transcript!=null&&(V.transcript=(V.transcript??"")+j.transcript),j.expires_at!=null&&(V.expires_at=j.expires_at)}if(N&&(O.message.function_call?(N.name&&(O.message.function_call.name=N.name),N.arguments&&((a=O.message.function_call).arguments??(a.arguments=""),O.message.function_call.arguments+=N.arguments)):O.message.function_call=N),T!=null)if(!O.message.refusal&&mr(l(this,Re,"f")?.response_format)){let V=l(this,ye,"m",Eo).call(this,O),we=V.content_parse_state??(V.content_parse_state=bg()),de=vg(we,l(this,$t,"f"),T);O.message.content=(Lt(O.message,"content")||"")+T,we.has_non_whitespace?de&&wg(we,l(this,$t,"f"))?(l(this,ye,"m",zo).call(this,c),O.message.parsed=bA(pi(O.message.content))):T.length>0&&(O.message.parsed=null):O.message.parsed=null}else O.message.content=(O.message.content||"")+T;if(ie){let V=(u=O.message).tool_calls??(u.tool_calls=[]);for(let we of ie){let{index:de,id:cd,type:wo,function:$o,custom:Or,...dh}=we;if(!Number.isSafeInteger(de)||de<0||de>=dn)throw new b(`Chat completion stream contains an invalid tool call index: ${de}`);let Pt="",je=V[de]??(V[de]={}),Ht=$o?.name,ir=l(this,Ut,"f")?l(this,ye,"m",Eo).call(this,O):void 0,Rt=ir?.tool_call_identities.get(de);if(Rt&&(mg(je,Rt),wo!==void 0&&wo!==Rt.type||Ht!==void 0&&Ht!==Rt.name))throw new b("Chat completion stream contains a changed tool call identity");if(ic(je,dh),cd&&(je.id=cd),wo&&(je.type=wo),Or){let lt=je.custom??(je.custom={name:Or.name??"",input:""});Or.name&&(lt.name=Or.name),Or.input&&(lt.input+=Or.input)}if($o){let lt=je.function??(je.function={name:Ht??"",arguments:""});if(Ht&&(lt.name=Ht),ir&&!Rt){let Et=Xd(je),fh=Et&&l(this,Re,"f")?.tools?.find(or=>pr(or)&&or.function.name===Et.name);if(Et&&(Rt={...Et,parseable:fh!==void 0&&jd(l(this,Re,"f"),{type:Et.type,function:{name:Et.name}})},ir.tool_call_identities.set(de,Rt),!Rt.parseable)){let or=ir.tool_call_parse_states.get(de);or&&(l(this,$t,"f").bytes-=or.bytes,l(this,$t,"f").fragments-=or.fragments,l(this,$t,"f").work-=or.work,ir.tool_call_parse_states.delete(de))}}let Xr=$o.arguments;if(Xr!=null)if(Pt=Xr,ir&&Rt?.parseable!==!1){let Et=ir.tool_call_parse_states.get(de);Et||(Et=bg(),ir.tool_call_parse_states.set(de,Et));let fh=vg(Et,l(this,$t,"f"),Xr),or=Lt(lt,"arguments");if(typeof or!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");lt.arguments=or+Xr,fh&&Rt?.parseable===!0&&wg(Et,l(this,$t,"f"))?(l(this,ye,"m",zo).call(this,c),lt.parsed_arguments=bA(pi(lt.arguments))):Xr.length>0&&F(lt,"parsed_arguments")&&(lt.parsed_arguments=void 0)}else lt.arguments+=Xr}U.push(Object.freeze({index:de,arguments_delta:Pt}))}}Object.freeze(U)}return c},Symbol.asyncIterator)](), [(rt=new WeakMap,In=new WeakMap,Kt=new WeakMap,na=new WeakMap,ra=new WeakMap,He=new WeakMap,Dr=new WeakMap,Ci=new WeakMap,On=new WeakMap,Nr=new WeakMap,Ti=new WeakMap,mt=new WeakMap,Bc=new WeakMap,Kc=new WeakMap,kn=new WeakMap,H=new WeakSet,Symbol.asyncIterator)]() (+2 more)

### Community 86 - "Community 86"
Cohesion: 0.27
Nodes (10): AN(), er(), iN(), kN(), Oa(), qO(), vg(), VO() (+2 more)

### Community 87 - "Community 87"
Cohesion: 0.20
Nodes (10): catchall(), clone(), describe(), loose(), meta(), partial(), passthrough(), rest() (+2 more)

### Community 88 - "Community 88"
Cohesion: 0.20
Nodes (6): credits, files, [id, dir, prefix, sizeArg = "512", usedFor = ""], maps, size, UA

### Community 89 - "Community 89"
Cohesion: 0.29
Nodes (8): ExhibitInspector3D(), frameUrl(), HINTS, HolographicImage3D, LABELS, Mode, ModelInspector, Turntable()

### Community 90 - "Community 90"
Cohesion: 0.31
Nodes (9): a6(), co(), Jb(), l6(), my(), O4(), o6(), s6() (+1 more)

### Community 91 - "Community 91"
Cohesion: 0.25
Nodes (9): b4(), c6(), Ge(), Hb(), j4(), r6(), U4(), u6() (+1 more)

### Community 93 - "Community 93"
Cohesion: 0.25
Nodes (5): Instance, PLAN, renderTable(), View, createTableLink()

### Community 94 - "Community 94"
Cohesion: 0.29
Nodes (8): attach(), Dl(), eq(), jp(), o(), qb(), rq(), tq()

### Community 95 - "Community 95"
Cohesion: 0.36
Nodes (8): el(), F(), ic(), Ma(), mv(), qr(), tl(), Zf()

### Community 96 - "Community 96"
Cohesion: 0.25
Nodes (6): credits, entry, i, info, [uid, output, budget = "2", usedFor = ""], work

### Community 97 - "Community 97"
Cohesion: 0.54
Nodes (7): buildAuditReport(), deduplicateTags(), formatPts(), normalizeTag(), pickCandidateOrThrow(), RULE_FORMULA, scoreCandidates()

### Community 98 - "Community 98"
Cohesion: 0.29
Nodes (7): accept(), downloadRecording(), fork(), ha(), hangup(), refer(), reject()

### Community 99 - "Community 99"
Cohesion: 0.38
Nodes (7): _addChatCompletion(), _addMessage(), cj(), _emit(), _emitFinal(), _run(), _runChatCompletion()

### Community 100 - "Community 100"
Cohesion: 0.29
Nodes (7): asResponse(), catch(), finally(), Gx(), parse(), then(), withResponse()

### Community 101 - "Community 101"
Cohesion: 0.29
Nodes (7): base64(), email(), gT(), im(), positive(), wm(), xr()

### Community 102 - "Community 102"
Cohesion: 0.29
Nodes (7): buildBody(), buildURL(), defaultQuery(), Eu(), gh(), ld(), stringifyQuery()

### Community 103 - "Community 103"
Cohesion: 0.33
Nodes (7): Cf(), Df(), lv(), mD(), oO(), sO(), xv()

### Community 104 - "Community 104"
Cohesion: 0.33
Nodes (7): Cp(), Dp(), Ep(), JL(), Np(), Pl(), zp()

### Community 105 - "Community 105"
Cohesion: 0.29
Nodes (7): dx(), kd(), lx(), n0(), Nh(), r0(), wz()

### Community 106 - "Community 106"
Cohesion: 0.29
Nodes (7): J$(), kA(), LO(), tee(), vd(), xA(), yN()

### Community 107 - "Community 107"
Cohesion: 0.38
Nodes (5): card(), Mock, mockApi(), spin(), spinAndSkip()

### Community 108 - "Community 108"
Cohesion: 0.38
Nodes (5): net8.0, Microsoft.NET.Sdk, Microsoft.NET.Test.Sdk (17.11.1), xunit (2.9.2), xunit.runner.visualstudio (2.8.2)

### Community 109 - "Community 109"
Cohesion: 0.33
Nodes (6): cR(), lR(), pv(), ql(), sv(), url()

### Community 110 - "Community 110"
Cohesion: 0.33
Nodes (6): e6(), K4(), L4(), ot(), q4(), x4()

### Community 111 - "Community 111"
Cohesion: 0.40
Nodes (6): ev(), fromReadableStream(), o(), s(), kr(), wv()

### Community 112 - "Community 112"
Cohesion: 0.33
Nodes (6): Hk(), qa(), sS(), tS(), Xk(), yt()

### Community 113 - "Community 113"
Cohesion: 0.40
Nodes (6): $i(), listEvents(), pause(), resume(), Wi(), zO()

### Community 116 - "Community 116"
Cohesion: 0.40
Nodes (5): bg(), pi(), prepare(), Rg(), wg()

### Community 117 - "Community 117"
Cohesion: 0.40
Nodes (5): continuation(), releaseRequestBody(), releaseRequestCredentials(), retireRequestBody(), runRequest()

### Community 118 - "Community 118"
Cohesion: 0.50
Nodes (5): De(), sD(), r(), s(), yP()

### Community 119 - "Community 119"
Cohesion: 0.40
Nodes (5): e164(), guid(), iR(), om(), xm()

### Community 120 - "Community 120"
Cohesion: 0.40
Nodes (5): get(), methodRequest(), patch(), post(), put()

### Community 121 - "Community 121"
Cohesion: 0.40
Nodes (5): guard(), Hp(), p4(), tm(), yS()

### Community 122 - "Community 122"
Cohesion: 0.50
Nodes (3): card(), mockApi(), slow3D

### Community 124 - "Community 124"
Cohesion: 0.67
Nodes (4): activate(), deactivate(), hi(), Og()

### Community 125 - "Community 125"
Cohesion: 0.50
Nodes (4): av(), dR(), emoji(), lm()

### Community 126 - "Community 126"
Cohesion: 0.50
Nodes (4): cm(), dv(), uR(), uuidv7()

### Community 127 - "Community 127"
Cohesion: 0.50
Nodes (4): Cu(), request(), responsePromise(), _thenUnwrap()

### Community 128 - "Community 128"
Cohesion: 0.50
Nodes (4): dm(), fR(), hv(), nanoid()

### Community 129 - "Community 129"
Cohesion: 0.50
Nodes (4): dT(), listRateLimits(), updateRateLimit(), VA()

### Community 130 - "Community 130"
Cohesion: 0.50
Nodes (4): E_(), lS(), Rp(), SL()

### Community 131 - "Community 131"
Cohesion: 0.67
Nodes (4): $g(), jo(), vj(), wj()

### Community 132 - "Community 132"
Cohesion: 0.50
Nodes (4): KL(), Pp(), "~standard"(), yl()

### Community 133 - "Community 133"
Cohesion: 0.50
Nodes (4): or(), sm(), uuid(), Yb()

### Community 134 - "Community 134"
Cohesion: 0.67
Nodes (3): am(), sR(), uuidv4()

### Community 135 - "Community 135"
Cohesion: 0.67
Nodes (3): bf(), finalResult(), LI()

### Community 136 - "Community 136"
Cohesion: 1.00
Nodes (3): checkAction(), error(), finish()

### Community 137 - "Community 137"
Cohesion: 0.67
Nodes (3): count(), fN(), tD()

### Community 138 - "Community 138"
Cohesion: 1.00
Nodes (3): f4(), rm(), Vb()

### Community 139 - "Community 139"
Cohesion: 0.67
Nodes (3): G4(), Ga(), Qk()

### Community 140 - "Community 140"
Cohesion: 0.67
Nodes (3): gm(), ksuid(), yR()

### Community 141 - "Community 141"
Cohesion: 0.67
Nodes (3): gR(), hm(), xid()

### Community 142 - "Community 142"
Cohesion: 0.67
Nodes (3): hR(), mm(), ulid()

### Community 143 - "Community 143"
Cohesion: 0.67
Nodes (3): ipv4(), _R(), ym()

### Community 144 - "Community 144"
Cohesion: 0.67
Nodes (3): isNullable(), isOptional(), safeParse()

### Community 145 - "Community 145"
Cohesion: 0.67
Nodes (3): Jy(), Vy(), xy()

## Knowledge Gaps
- **4 isolated node(s):** `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)`, `xunit.runner.visualstudio (2.8.2)`, `Calls`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 712 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `arc()` connect `Community 5` to `Community 20`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **What connects `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)`, `xunit.runner.visualstudio (2.8.2)` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.012422360248447204 - nodes in this community are weakly interconnected._
- **Why does `R()` connect `Community 20` to `Community 0`, `Community 5`, `Community 94`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05359831376091539 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 22` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 7`, `Community 9`, `Community 11`, `Community 14`, `Community 15`, `Community 17`, `Community 19`, `Community 23`, `Community 25`, `Community 30`, `Community 31`, `Community 32`, `Community 34`, `Community 42`, `Community 43`, `Community 44`, `Community 45`, `Community 46`, `Community 48`, `Community 49`, `Community 51`, `Community 52`, `Community 53`, `Community 54`, `Community 57`, `Community 61`, `Community 65`, `Community 67`, `Community 71`, `Community 72`, `Community 74`, `Community 82`, `Community 84`, `Community 89`, `Community 93`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05297532656023222 - nodes in this community are weakly interconnected._