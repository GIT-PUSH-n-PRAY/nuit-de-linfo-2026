# Graph Report - nuit-de-linfo-2026  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2878 nodes · 7204 edges · 166 communities (130 shown, 36 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d75f2530`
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
- Community 146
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

## God Nodes (most connected - your core abstractions)
1. `l()` - 116 edges
2. `react` - 91 edges
3. `D()` - 85 edges
4. `list()` - 78 edges
5. `check()` - 60 edges
6. `create()` - 59 edges
7. `retrieve()` - 58 edges
8. `vitest` - 56 edges
9. `three` - 49 edges
10. `react-router` - 44 edges

## Surprising Connections (you probably didn't know these)
- `arc()` --indirect_call--> `R()`  [INFERRED]
  src/components/three/museum/Rotunda.tsx → api/mnemo.js
- `handleMnemo()` --calls--> `at()`  [EXTRACTED]
  server/mnemo.ts → src/features/mnemo/core/at.ts
- `from()` --indirect_call--> `roundReducer()`  [INFERRED]
  tests/mnemo/round.test.ts → src/features/mnemo/game/round.ts
- `configurePreviewServer()` --calls--> `createViteBghMiddleware()`  [EXTRACTED]
  vite.config.ts → server/bghAgent.mjs
- `configureServer()` --calls--> `createViteBghMiddleware()`  [EXTRACTED]
  vite.config.ts → server/bghAgent.mjs

## Import Cycles
- None detected.

## Communities (166 total, 36 thin omitted)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (50): openai@^7.69.0, openai, cap(), createGroqAI(), FAKE_SCHEMA, MnemoAI, Opts, TEXT_SCHEMA (+42 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (11): Bench, Salvia.Loyers, FakeBalanceService, Calls, IBalanceService, Sample, Tenant, RentReport (+3 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (32): axe-core, @testing-library/react, vitest, AudioGuide(), exhibit, FakeUtterance, renderFallback(), synth (+24 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (51): angleDelta(), createNav(), forward(), Leg, Nav, NavSnapshot, GOAL_FOG, Navigator() (+43 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (56): _4(), A4(), a6(), b4(), C4(), c6(), cl(), co() (+48 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (37): JumpLink(), useWarpLink(), byId, getExhibit(), modules, parseExhibits(), relatedExhibits(), valid (+29 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (50): author, description, devDependencies, axe-core@^4.14.1, cross-env@^10.1.0, esbuild@^0.28.2, eslint@^10.16.0, @gltf-transform/cli@^4.5.1 (+42 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (25): at(), cryptoInt(), landingRotation(), pocketAtPointer(), pocketCenterAngle(), POINTER_COMPACT, POINTER_DESKTOP, randomIndex() (+17 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (41): at, DETAIL_LAYER, detailCounts(), faders, flagDetail(), INVISIBLE, isText(), resetDetails() (+33 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (37): collect(), defaults(), FLOOR_CHIPS, loadWallet(), markJackpot(), PAYOUT, saveWallet(), settle() (+29 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (32): react-router, CARNET_PATH, CASINO_BASE, exhibitHref(), exhibitLinkLabel(), JACKPOT_PATH, Linkable, MUSEUM_HOME (+24 more)

### Community 12 - "Community 12"
Cohesion: 0.06
Nodes (48): a0(), B$(), c0(), Ch(), decode(), dk(), DU(), ey() (+40 more)

### Community 13 - "Community 13"
Cohesion: 0.10
Nodes (29): DecodingText(), ExhibitCard3D(), Props, ExhibitDetail(), Props, ExhibitImage(), Props, RealBadge() (+21 more)

### Community 14 - "Community 14"
Cohesion: 0.05
Nodes (42): aborted(), beginRequestNetwork(), beginRequestPlanning(), beginRequestPreparation(), call(), canHandle(), currentChatCompletionSnapshot(), currentEvent() (+34 more)

### Community 15 - "Community 15"
Cohesion: 0.11
Nodes (29): frames, Constellation(), CORE, POSITIONS, setCursor(), CosmosCanvas(), Nebula(), Parallax() (+21 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (33): allowIp(), ASK_SCHEMA, auditStoryVsMetadata(), buildFallbackAsk(), buildFallbackInvestigation(), buildFallbackMemo(), buildFallbackStressCase(), computeScenarioMath() (+25 more)

### Community 17 - "Community 17"
Cohesion: 0.11
Nodes (40): ac(), af(), append(), AT(), _c(), Ca(), content(), dc() (+32 more)

### Community 18 - "Community 18"
Cohesion: 0.09
Nodes (38): AN(), bg(), BO(), cN(), Dn(), el(), EN(), er() (+30 more)

### Community 19 - "Community 19"
Cohesion: 0.05
Nodes (38): base64url(), check(), cuid(), date(), duration(), endsWith(), fm(), gte() (+30 more)

### Community 20 - "Community 20"
Cohesion: 0.11
Nodes (26): ChronoJump(), Props, Component(), MuseumExperience, wantsTable(), hasWebGL(), subscribe(), useView2D() (+18 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (33): glow(), RAIL_Y, FLAT, FloorBand(), FloorYears(), Node(), Piece, pieces() (+25 more)

### Community 22 - "Community 22"
Cohesion: 0.06
Nodes (36): _6(), Ar(), AU(), b6(), bl(), bR(), cidrv6(), d6() (+28 more)

### Community 23 - "Community 23"
Cohesion: 0.07
Nodes (36): calculateDefaultRetryTimeoutMillis(), Cu(), cz(), dz(), ev(), fromSSEResponse(), u(), get() (+28 more)

### Community 24 - "Community 24"
Cohesion: 0.11
Nodes (24): @react-three/drei, DecorModel(), Props, addPending(), removePending(), Pending(), Prepared(), Ready() (+16 more)

### Community 25 - "Community 25"
Cohesion: 0.14
Nodes (27): blocker, FinishMaps, FinishOptions, loaded, loadFinish(), prepare(), decode, renderWithMaps() (+19 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (25): arc(), cofferTexture(), Dome(), DOOR_HALF, Drum(), Floor(), Plinth(), Rotunda() (+17 more)

### Community 27 - "Community 27"
Cohesion: 0.13
Nodes (25): Bay(), BayLight(), bevelledFrame(), eraName(), FeaturePanel(), HeroModel(), Picture(), useEvents() (+17 more)

### Community 28 - "Community 28"
Cohesion: 0.08
Nodes (30): AA(), Cf(), dD(), Df(), DO(), gd(), getNextPage(), getPaginatedItems() (+22 more)

### Community 29 - "Community 29"
Cohesion: 0.07
Nodes (30): dependencies, @fontsource/fraunces@^5.3.0, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/space-grotesk@^5.3.0, @fontsource-variable/atkinson-hyperlegible-next@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, fuse.js@^7.5.0 (+22 more)

### Community 30 - "Community 30"
Cohesion: 0.15
Nodes (21): react, savePrefs(), announce(), PrefsContext, UpdatePrefs, usePrefsState(), useWalletState(), WalletContext (+13 more)

### Community 31 - "Community 31"
Cohesion: 0.10
Nodes (25): @react-three/test-renderer@^9.1.1, @react-three/test-renderer, BayProps, GallerySceneProps, InspectMode, ROTUNDA, DISC_R, MnemoPanelProps (+17 more)

### Community 32 - "Community 32"
Cohesion: 0.12
Nodes (19): @react-three/fiber, hold, PLAN, renderGallery(), View, Warmup(), pending, Renderer (+11 more)

### Community 33 - "Community 33"
Cohesion: 0.08
Nodes (26): ARCHIVES_EDGE_GEO, ARCHIVES_MAT_MATERIAL, ART_ARCHIVES_GEO, ART_OBS_GEO, Artwork(), ExhibitStation, FLOOR_POOL_GEO, FRAME_GEO (+18 more)

### Community 34 - "Community 34"
Cohesion: 0.07
Nodes (27): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+19 more)

### Community 35 - "Community 35"
Cohesion: 0.15
Nodes (23): AgentServerOptions, askAgentInspector(), generateAgentStressCase(), investigateWithAgent(), postAgent(), handleAskSubmit(), runInvestigation(), runStressGenerator() (+15 more)

### Community 36 - "Community 36"
Cohesion: 0.12
Nodes (21): byId, defaultMode(), Drawer(), ERA_NAME, ExhibitPanel(), GalleryScene, Help(), KEYS (+13 more)

### Community 37 - "Community 37"
Cohesion: 0.08
Nodes (27): Bj(), _D(), EC(), Fj(), Hj(), hU(), iT(), jC() (+19 more)

### Community 38 - "Community 38"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, BEFORE, jobs, test, name, on (+18 more)

### Community 39 - "Community 39"
Cohesion: 0.14
Nodes (18): A11Y_DEFAULTS, a11yStore, applyA11ySettings(), listeners, state, load(), Memory, MEMORY_MAX (+10 more)

### Community 40 - "Community 40"
Cohesion: 0.13
Nodes (17): KONAMI, konamiDetector(), FADE_MS, IDLE_GRACE_MS, MEMORY_FLOOR, memoryLevel(), memoryWords(), Avatar (+9 more)

### Community 41 - "Community 41"
Cohesion: 0.13
Nodes (17): createSvgWheelView(), setBall(), setRotor(), easeInOut(), Els, BALL_POCKET_R, BALL_TRACK_R, f() (+9 more)

### Community 42 - "Community 42"
Cohesion: 0.16
Nodes (19): ExhibitInspector3D(), frameUrl(), HINTS, HolographicImage3D, LABELS, Mode, ModelInspector, Turntable() (+11 more)

### Community 43 - "Community 43"
Cohesion: 0.09
Nodes (24): adminAPIKeyAuth(), authHeaders(), bearerAuth(), buildBody(), buildHeaders(), buildRequest(), buildURL(), _buildWebSocketHeaders() (+16 more)

### Community 44 - "Community 44"
Cohesion: 0.09
Nodes (22): concurrency, cancel-in-progress, group, jobs, update, name, on, push (+14 more)

### Community 45 - "Community 45"
Cohesion: 0.17
Nodes (19): StationProps, MuseumSceneProps, Rig(), RigProps, Wing, wingOf(), WINGS, EYE (+11 more)

### Community 47 - "Community 47"
Cohesion: 0.09
Nodes (22): scripts, build, build:api, coverage, dev, e2e, e2e:live, gen:audio (+14 more)

### Community 48 - "Community 48"
Cohesion: 0.15
Nodes (15): HINT_COST, CardBack(), keptLine(), plural(), Props, SLOTS, STAKES, Table() (+7 more)

### Community 49 - "Community 49"
Cohesion: 0.17
Nodes (14): A11yToolbar(), SIZES, Toggle, FloatingHud(), linkClass(), Logo(), NAV, Celebration() (+6 more)

### Community 50 - "Community 50"
Cohesion: 0.19
Nodes (16): three, AnyMaterial, Batch, batchStatic(), unchanged(), excluded(), hex(), MAPS (+8 more)

### Community 51 - "Community 51"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+12 more)

### Community 52 - "Community 52"
Cohesion: 0.16
Nodes (18): Architecture(), BEAM_GEO, Columns(), EndWall(), Gateway(), SKY_GEO, Skylights(), WingSegment() (+10 more)

### Community 53 - "Community 53"
Cohesion: 0.11
Nodes (19): bI(), cc(), create(), JT(), Lf(), Mf(), mI(), nD() (+11 more)

### Community 54 - "Community 54"
Cohesion: 0.20
Nodes (16): easeOutQuart(), normalize(), BALL_RADIUS, ballAt(), BOWL_IN, easeInOut(), POCKET_R, pocketAtLocal() (+8 more)

### Community 55 - "Community 55"
Cohesion: 0.14
Nodes (18): aE(), bN(), ct(), D0(), iE(), jm(), jv(), Ke() (+10 more)

### Community 56 - "Community 56"
Cohesion: 0.11
Nodes (17): jobs, tps-challenge, name, on, push, workflow_dispatch, permissions, contents (+9 more)

### Community 57 - "Community 57"
Cohesion: 0.25
Nodes (14): useInView(), clampYear(), eraOf(), FIRST_YEAR, LAST_YEAR, stopNear(), timelineStops(), DECADES (+6 more)

### Community 58 - "Community 58"
Cohesion: 0.11
Nodes (17): compilerOptions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 59 - "Community 59"
Cohesion: 0.13
Nodes (17): attach(), bE(), cv(), Dw(), Fw(), iv(), nm(), nv() (+9 more)

### Community 60 - "Community 60"
Cohesion: 0.15
Nodes (3): main(), main(), main()

### Community 61 - "Community 61"
Cohesion: 0.12
Nodes (15): args, AUTO, BASE, CPU, JSON_OUT, measure(), PHASES, PROFILES (+7 more)

### Community 62 - "Community 62"
Cohesion: 0.29
Nodes (14): Timeline3D(), Timeline3DProps, YearInlays, PRESENT, TimelineStop, cameraYear(), cameraZ(), chronoLayout() (+6 more)

### Community 63 - "Community 63"
Cohesion: 0.14
Nodes (14): commit(), currentState, emit(), emptyState(), listeners, loadState(), makeDecisionKey(), STORAGE_KEY (+6 more)

### Community 64 - "Community 64"
Cohesion: 0.17
Nodes (16): _0(), $A(), Bu(), _createChatCompletion(), jd(), lj(), oc(), P() (+8 more)

### Community 65 - "Community 65"
Cohesion: 0.13
Nodes (6): expectLandedYear(), status(), @playwright/test@^1.65.2, @playwright/test, PAGES, rows

### Community 66 - "Community 66"
Cohesion: 0.19
Nodes (11): DefiExhibitSlot(), DefiNavSlot(), AgentInspectorBox(), BASE_SCENARIOS, DataDetectivePanel(), DataDetectivePanelProps, formatDateSafe(), formatPts() (+3 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (15): B0(), fetchWithTimeout(), H0(), hh(), iA(), iz(), J0(), K0() (+7 more)

### Community 68 - "Community 68"
Cohesion: 0.13
Nodes (15): bm(), cidrv4(), ck(), createCharacter(), createVariation(), downloadContent(), edit(), extend() (+7 more)

### Community 69 - "Community 69"
Cohesion: 0.19
Nodes (15): constructor(), dx(), F(), ic(), Ik(), jh(), kd(), kh() (+7 more)

### Community 70 - "Community 70"
Cohesion: 0.14
Nodes (4): Cursor, fake_get(), Resp, Session

### Community 71 - "Community 71"
Cohesion: 0.13
Nodes (5): ROUTES, State, STATES, @axe-core/playwright@^4.14.1, @axe-core/playwright

### Community 72 - "Community 72"
Cohesion: 0.19
Nodes (9): exhibits, only, ids, OBJECTS, only, generate(), inlinePart(), KEY (+1 more)

### Community 73 - "Community 73"
Cohesion: 0.18
Nodes (14): bA(), Fg(), gN(), gv(), hN(), mg(), mN(), mr() (+6 more)

### Community 74 - "Community 74"
Cohesion: 0.15
Nodes (14): Cp(), Dl(), Dp(), E_(), Ep(), JL(), jp(), lS() (+6 more)

### Community 75 - "Community 75"
Cohesion: 0.20
Nodes (3): budget, [input, output, budget = "2"], only

### Community 76 - "Community 76"
Cohesion: 0.21
Nodes (7): DefiExhibitSlot(), DefiNavSlot(), GAINS, RULES, greenskillRoutes, defiRoutes, defiRoutes

### Community 77 - "Community 77"
Cohesion: 0.17
Nodes (12): bv(), createAndPoll(), GI(), gO(), nk(), ok(), poll(), rk() (+4 more)

### Community 78 - "Community 78"
Cohesion: 0.18
Nodes (12): cancel(), compact(), complete(), Gg(), $i(), listFiles(), pause(), resume() (+4 more)

### Community 79 - "Community 79"
Cohesion: 0.18
Nodes (3): Finding, main(), Report

### Community 80 - "Community 80"
Cohesion: 0.33
Nodes (11): _addRun(), _connected(), _createAssistantStream(), _createOrRetrieveResponse(), _createThreadAssistantStream(), _createToolAssistantStream(), _listenForAbort(), _runAssistantStream() (+3 more)

### Community 81 - "Community 81"
Cohesion: 0.24
Nodes (11): aj(), eg(), ej(), ij(), nj(), oj(), rj(), sj() (+3 more)

### Community 82 - "Community 82"
Cohesion: 0.18
Nodes (11): done(), finalChatCompletion(), finalContent(), finalFunctionToolCall(), finalFunctionToolCallResult(), finalMessage(), finalMessages(), finalResponse() (+3 more)

### Community 83 - "Community 83"
Cohesion: 0.18
Nodes (10): @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.15.0, typescript-eslint@^8.74.0, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 84 - "Community 84"
Cohesion: 0.24
Nodes (7): bghRoutes, generateAgentAuditMemo(), decisionStore, DataDetectivePage(), handleGenerateMemo(), dateTimeFormat, formatDateSafe()

### Community 85 - "Community 85"
Cohesion: 0.49
Nodes (10): abort(), _createIterator(), emitted(), events(), off(), on(), [(Re=new WeakMap,Jd=new WeakMap,ln=new WeakMap,fi=new WeakMap,tt=new WeakMap,Ut=new WeakMap,$t=new WeakMap,ye=new WeakSet,cg=function(){this.ended||($(this,ln,new Set,"f"),$(this,tt,void 0,"f"),$(this,$t,{bytes:0,fragments:0,work:0},"f"))},Eo=function(n){let i=l(this,fi,"f")[n.index];return i||(i={content_done:!1,content_parse_state:void 0,refusal_done:!1,logprobs_content_done:!1,logprobs_refusal_done:!1,done_tool_calls:new Set,current_tool_call_index:null,tool_call_parse_states:new Map,tool_call_identities:new Map},l(this,fi,"f")[n.index]=i,i)},lg=function(n){if(this.ended)return;let i=new WeakMap,r=l(this,ye,"m",_A).call(this,n,i);this._emit("chunk",n,r);for(let s of n.choices){let o=i.get(s),a=r.choices[o?.index??s.index],u=o?.tool_calls??[],{delta:c}=s,d=mr(l(this,Re,"f")?.response_format),f=d||l(this,Ut,"f"),p=f?nc(a):a.message,m=f?Lt(p,"refusal"):p.refusal,_=!m&&d?Lt(p,"content"):p.content;c?.content!=null&&p.role==="assistant"&&_&&(this._emit("content",c.content,_),this._emit("content.delta",{delta:c.content,snapshot:_,parsed:p.parsed})),c?.refusal!=null&&p.role==="assistant"&&m&&this._emit("refusal.delta",{delta:c.refusal,snapshot:m}),s.logprobs?.content!=null&&p.role==="assistant"&&this._emit("logprobs.content.delta",{content:s.logprobs?.content,snapshot:a.logprobs?.content??[]}),s.logprobs?.refusal!=null&&p.role==="assistant"&&this._emit("logprobs.refusal.delta",{refusal:s.logprobs?.refusal,snapshot:a.logprobs?.refusal??[]});let w=l(this,ye,"m",Eo).call(this,a);a.finish_reason&&(l(this,ye,"m",fg).call(this,a),w.current_tool_call_index!=null&&l(this,ye,"m",dg).call(this,a,w.current_tool_call_index));for(let k of u)w.current_tool_call_index!==k.index&&(l(this,ye,"m",fg).call(this,a),w.current_tool_call_index!=null&&l(this,ye,"m",dg).call(this,a,w.current_tool_call_index)),w.current_tool_call_index=k.index;for(let k of u){let I=p.tool_calls?.[k.index];if(I?.type)if(I.type==="function"){let E=w.tool_call_identities.get(k.index),z;if(E?.parseable){let U=Lt(I.function,"arguments");if(typeof U!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");z=U}else z=I.function.arguments;this._emit("tool_calls.function.arguments.delta",{name:I.function.name,index:k.index,arguments:z,parsed_arguments:I.function.parsed_arguments,arguments_delta:k.arguments_delta})}else I.type!=="custom"&&I}}},dg=function(n,i){let r=l(this,ye,"m",Eo).call(this,n);if(r.done_tool_calls.has(i))return;let o=(l(this,Ut,"f")?nc(n):n.message).tool_calls?.[i];if(!o)throw new Error("no tool call snapshot");let a=r.tool_call_identities.get(i);if(a&&mg(o,a),!o.type)throw new Error("tool call snapshot missing `type`");if(o.type==="function"){let u=l(this,Re,"f")?.tools?.find(p=>pr(p)&&p.function.name===o.function.name),c=null,d=Qt(u)||u?.function.strict===!0,f;if(d){l(this,tt,"f")&&l(this,ye,"m",zo).call(this,l(this,tt,"f"));let p=Lt(o.function,"arguments");if(typeof p!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");f=p}else f=o.function.arguments;Qt(u)?c=u.$parseRaw(pi(f)):u?.function.strict&&(c=Tr({type:"json_schema",$parseRaw:void 0},pi(f))),n.finish_reason&&r.done_tool_calls.add(i),this._emit("tool_calls.function.arguments.done",{name:o.function.name,index:i,arguments:f,parsed_arguments:c})}else o.type!=="custom"&&o},fg=function(n){let i=l(this,ye,"m",Eo).call(this,n),r=mr(l(this,Re,"f")?.response_format),s=r||l(this,Ut,"f"),o=s?nc(n):n.message,a=s?Lt(o,"refusal"):o.refusal,u=!a&&r,c=u?Lt(o,"content"):o.content;c!=null&&(c!==""||!a&&!o.tool_calls?.length&&!o.function_call)&&!i.content_done&&(u&&l(this,tt,"f")&&l(this,ye,"m",zo).call(this,l(this,tt,"f")),i.content_done=!0,this._emit("content.done",{content:c,parsed:a?null:Tr(l(this,Re,"f")?.response_format,u?pi(c):c)})),a&&!i.refusal_done&&(i.refusal_done=!0,this._emit("refusal.done",{refusal:a})),n.logprobs?.content&&!i.logprobs_content_done&&(i.logprobs_content_done=!0,this._emit("logprobs.content.done",{content:n.logprobs.content})),n.logprobs?.refusal&&!i.logprobs_refusal_done&&(i.logprobs_refusal_done=!0,this._emit("logprobs.refusal.done",{refusal:n.logprobs.refusal}))},zo=function(n){let i={bytes:0,fragments:0,work:0},r=mr(l(this,Re,"f")?.response_format),s=new WeakMap,o=wA(n,"choices",Hd,"choice");if(!o)throw new b("Chat completion stream contains an unsafe snapshot choice collection");for(let a=0;a<o.length;a+=1){let u=pg(o,a);if(!u)continue;let c=nc(u),d=Lt(c,"refusal"),f=Lt(c,"content"),p=new Map,m=wA(c,"tool_calls",dn,"tool-call");s.set(u,Object.freeze({message:c,content:f,refusal:d,toolCallCollection:m,toolCalls:p}));let h=l(this,fi,"f")[u.index];r&&!d&&typeof f=="string"&&pi(f,i,l(this,$t,"f"));for(let[_,w]of h?.tool_call_identities??[]){let k=m&&pg(m,_);if(!k)throw new b("Chat completion stream contains a changed tool call identity");mg(k,w)}if(l(this,Ut,"f"))for(let _=0;_<(m?.length??0);_+=1){let w=pg(m,_);if(!w)continue;let k=Xd(w);if(!k){let U=Object.getOwnPropertyDescriptor(w,"type");if(U&&!("value"in U))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");if(U?.value!=="function")continue;let O=Object.getOwnPropertyDescriptor(w,"function");if(O&&!("value"in O))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");if(O&&typeof O.value=="object"&&O.value!==null){let j=Object.getOwnPropertyDescriptor(O.value,"name");if(j&&!("value"in j))throw new b("Chat completion stream contains an unsafe structured JSON snapshot")}continue}if(!jd(l(this,Re,"f"),{type:k.type,function:{name:k.name}}))continue;let I=Object.getOwnPropertyDescriptor(w,"function");if(!I||!("value"in I))throw new b("Chat completion stream contains an unsafe structured JSON snapshot");let E=I.value,z=Lt(E,"arguments");if(typeof z!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");pi(z,i,l(this,$t,"f")),p.set(_,Object.freeze({tool:w,function:E,type:k.type,name:k.name,arguments:z}))}}return s},rc=function(){if(this.ended)throw new b("stream has ended, this shouldn't happen");let n=l(this,tt,"f");if(!n)throw new b("request ended without sending any chunks");let i=l(this,ye,"m",zo).call(this,n),r=l(this,ln,"f");return $(this,ln,new Set,"f"),$(this,tt,void 0,"f"),$(this,fi,[],"f"),xj(n,l(this,Re,"f"),r,i)},_A=function(n,i){var r,s,o,a,u;let c=l(this,tt,"f"),{choices:d,obfuscation:f,...p}=n;if(c)n.id&&ic(c,p);else{let _={...p,choices:[]};$(this,tt,_,"f"),c=_}let m=l(this,Re,"f")?.n,h=typeof m=="number"&&Number.isSafeInteger(m)&&m>0?Math.min(m,Hd):Hd;for(let _ of n.choices){let{delta:w,finish_reason:k,index:I,logprobs:E=null,...z}=_,U=[];if(i.set(_,Object.freeze({index:I,tool_calls:U})),!Number.isSafeInteger(I)||I<0||I>=h)throw new b(`Chat completion stream contains an invalid choice index: ${I}`);let O=c.choices[I];if(!O){let V={finish_reason:k??null,index:I,message:{},logprobs:null,...z};c.choices[I]=V,O=V}if((mr(l(this,Re,"f")?.response_format)||l(this,Ut,"f"))&&Lt(nc(O),"refusal"),E)if(O.logprobs){let{content:V,refusal:we,...de}=E;ic(O.logprobs,de),V&&((r=O.logprobs).content??(r.content=[]),O.logprobs.content.push(...V)),we&&((s=O.logprobs).refusal??(s.refusal=[]),O.logprobs.refusal.push(...we))}else O.logprobs={...E},E.content&&(O.logprobs.content=[...E.content]),E.refusal&&(O.logprobs.refusal=[...E.refusal]);if(k&&(O.finish_reason=k,l(this,Re,"f")&&(l(this,Jd,"f")||Kh(l(this,Re,"f"))))){if(k==="length")throw new on;if(k==="content_filter")throw new sn}if(ic(O,z),!w){Object.freeze(U);continue}l(this,ln,"f").delete(I);let{audio:j,content:T,refusal:M,function_call:N,role:B,...L}=w,{tool_calls:W,...ee}=L,ie=F(L,"tool_calls")?W:w.tool_calls;if(ic(O.message,ee),j?.expires_at!=null&&j.id==null&&j.data==null&&j.transcript==null&&T==null&&M==null&&N==null&&B==null&&ie==null&&Object.keys(ee).length===0&&l(this,ln,"f").add(I),M&&(O.message.refusal=(O.message.refusal||"")+M),B&&(O.message.role=B),j){let V=(o=O.message).audio??(o.audio={});j.id!=null&&(V.id=j.id),j.data!=null&&(V.data=(V.data??"")+j.data),j.transcript!=null&&(V.transcript=(V.transcript??"")+j.transcript),j.expires_at!=null&&(V.expires_at=j.expires_at)}if(N&&(O.message.function_call?(N.name&&(O.message.function_call.name=N.name),N.arguments&&((a=O.message.function_call).arguments??(a.arguments=""),O.message.function_call.arguments+=N.arguments)):O.message.function_call=N),T!=null)if(!O.message.refusal&&mr(l(this,Re,"f")?.response_format)){let V=l(this,ye,"m",Eo).call(this,O),we=V.content_parse_state??(V.content_parse_state=bg()),de=vg(we,l(this,$t,"f"),T);O.message.content=(Lt(O.message,"content")||"")+T,we.has_non_whitespace?de&&wg(we,l(this,$t,"f"))?(l(this,ye,"m",zo).call(this,c),O.message.parsed=bA(pi(O.message.content))):T.length>0&&(O.message.parsed=null):O.message.parsed=null}else O.message.content=(O.message.content||"")+T;if(ie){let V=(u=O.message).tool_calls??(u.tool_calls=[]);for(let we of ie){let{index:de,id:cd,type:wo,function:$o,custom:Or,...dh}=we;if(!Number.isSafeInteger(de)||de<0||de>=dn)throw new b(`Chat completion stream contains an invalid tool call index: ${de}`);let Pt="",je=V[de]??(V[de]={}),Ht=$o?.name,ir=l(this,Ut,"f")?l(this,ye,"m",Eo).call(this,O):void 0,Rt=ir?.tool_call_identities.get(de);if(Rt&&(mg(je,Rt),wo!==void 0&&wo!==Rt.type||Ht!==void 0&&Ht!==Rt.name))throw new b("Chat completion stream contains a changed tool call identity");if(ic(je,dh),cd&&(je.id=cd),wo&&(je.type=wo),Or){let lt=je.custom??(je.custom={name:Or.name??"",input:""});Or.name&&(lt.name=Or.name),Or.input&&(lt.input+=Or.input)}if($o){let lt=je.function??(je.function={name:Ht??"",arguments:""});if(Ht&&(lt.name=Ht),ir&&!Rt){let Et=Xd(je),fh=Et&&l(this,Re,"f")?.tools?.find(or=>pr(or)&&or.function.name===Et.name);if(Et&&(Rt={...Et,parseable:fh!==void 0&&jd(l(this,Re,"f"),{type:Et.type,function:{name:Et.name}})},ir.tool_call_identities.set(de,Rt),!Rt.parseable)){let or=ir.tool_call_parse_states.get(de);or&&(l(this,$t,"f").bytes-=or.bytes,l(this,$t,"f").fragments-=or.fragments,l(this,$t,"f").work-=or.work,ir.tool_call_parse_states.delete(de))}}let Xr=$o.arguments;if(Xr!=null)if(Pt=Xr,ir&&Rt?.parseable!==!1){let Et=ir.tool_call_parse_states.get(de);Et||(Et=bg(),ir.tool_call_parse_states.set(de,Et));let fh=vg(Et,l(this,$t,"f"),Xr),or=Lt(lt,"arguments");if(typeof or!="string")throw new b("Chat completion stream contains an unsafe structured JSON snapshot");lt.arguments=or+Xr,fh&&Rt?.parseable===!0&&wg(Et,l(this,$t,"f"))?(l(this,ye,"m",zo).call(this,c),lt.parsed_arguments=bA(pi(lt.arguments))):Xr.length>0&&F(lt,"parsed_arguments")&&(lt.parsed_arguments=void 0)}else lt.arguments+=Xr}U.push(Object.freeze({index:de,arguments_delta:Pt}))}}Object.freeze(U)}return c},Symbol.asyncIterator)](), [(rt=new WeakMap,In=new WeakMap,Kt=new WeakMap,na=new WeakMap,ra=new WeakMap,He=new WeakMap,Dr=new WeakMap,Ci=new WeakMap,On=new WeakMap,Nr=new WeakMap,Ti=new WeakMap,mt=new WeakMap,Bc=new WeakMap,Kc=new WeakMap,kn=new WeakMap,H=new WeakSet,Symbol.asyncIterator)]() (+2 more)

### Community 86 - "Community 86"
Cohesion: 0.24
Nodes (10): adoptRequestHeaders(), assertRequest(), authorizePlannedRequest(), bindRequest(), Eh(), eO(), fetch(), Io() (+2 more)

### Community 87 - "Community 87"
Cohesion: 0.20
Nodes (10): catchall(), clone(), describe(), loose(), meta(), partial(), passthrough(), rest() (+2 more)

### Community 89 - "Community 89"
Cohesion: 0.38
Nodes (9): buildAuditReport(), deduplicateTags(), formatPts(), normalizeTag(), pickCandidateOrThrow(), RULE_FORMULA, SCENARIO_META, scoreCandidates() (+1 more)

### Community 90 - "Community 90"
Cohesion: 0.25
Nodes (9): _addChatCompletion(), _addMessage(), cj(), _fromReadableStream(), mj(), pj(), _runChatCompletion(), ug() (+1 more)

### Community 91 - "Community 91"
Cohesion: 0.22
Nodes (9): e0(), Ez(), getToken(), jz(), refreshToken(), remainingTimeout(), t0(), Tz() (+1 more)

### Community 92 - "Community 92"
Cohesion: 0.31
Nodes (4): snippet(), visit_AugAssign(), visit_Call(), visit_Compare()

### Community 94 - "Community 94"
Cohesion: 0.22
Nodes (6): credits, entry, i, info, [uid, output, budget = "2", usedFor = ""], work

### Community 95 - "Community 95"
Cohesion: 0.22
Nodes (6): credits, files, [id, dir, prefix, sizeArg = "512", usedFor = ""], maps, size, UA

### Community 97 - "Community 97"
Cohesion: 0.25
Nodes (8): cx(), Ih(), lx(), Nh(), ox(), vv(), vz(), wz()

### Community 98 - "Community 98"
Cohesion: 0.32
Nodes (8): De(), eq(), o(), sD(), r(), s(), tS(), yP()

### Community 99 - "Community 99"
Cohesion: 0.36
Nodes (5): net8.0, Microsoft.NET.Sdk, Microsoft.NET.Test.Sdk (17.11.1), xunit (2.9.2), xunit.runner.visualstudio (2.8.2)

### Community 100 - "Community 100"
Cohesion: 0.25
Nodes (6): credits, entry, i, [id, output, budget = "2", usedFor = ""], UA, work

### Community 101 - "Community 101"
Cohesion: 0.29
Nodes (7): accept(), downloadRecording(), fork(), ha(), hangup(), refer(), reject()

### Community 102 - "Community 102"
Cohesion: 0.29
Nodes (7): asResponse(), catch(), finally(), Gx(), parse(), then(), withResponse()

### Community 103 - "Community 103"
Cohesion: 0.29
Nodes (7): base64(), email(), gT(), im(), positive(), wm(), xr()

### Community 104 - "Community 104"
Cohesion: 0.29
Nodes (7): J$(), kA(), LO(), tee(), vd(), xA(), yN()

### Community 106 - "Community 106"
Cohesion: 0.38
Nodes (5): card(), Mock, mockApi(), spin(), spinAndSkip()

### Community 107 - "Community 107"
Cohesion: 0.33
Nodes (6): cR(), lR(), pv(), ql(), sv(), url()

### Community 108 - "Community 108"
Cohesion: 0.53
Nodes (6): d(), py(), x(), f(), s(), u()

### Community 112 - "Community 112"
Cohesion: 0.40
Nodes (5): continuation(), releaseRequestBody(), releaseRequestCredentials(), retireRequestBody(), runRequest()

### Community 113 - "Community 113"
Cohesion: 0.40
Nodes (5): e164(), guid(), iR(), om(), xm()

### Community 114 - "Community 114"
Cohesion: 0.40
Nodes (5): guard(), Hp(), p4(), tm(), yS()

### Community 115 - "Community 115"
Cohesion: 0.40
Nodes (5): Hk(), qa(), sS(), Xk(), yt()

### Community 116 - "Community 116"
Cohesion: 0.50
Nodes (3): card(), mockApi(), slow3D

### Community 117 - "Community 117"
Cohesion: 0.80
Nodes (4): hasClass(), subscribe(), useReducedMotion(), useView2D()

### Community 118 - "Community 118"
Cohesion: 0.67
Nodes (4): activate(), deactivate(), hi(), Og()

### Community 119 - "Community 119"
Cohesion: 0.50
Nodes (4): av(), dR(), emoji(), lm()

### Community 120 - "Community 120"
Cohesion: 0.50
Nodes (4): cm(), dv(), uR(), uuidv7()

### Community 121 - "Community 121"
Cohesion: 0.50
Nodes (4): dm(), fR(), hv(), nanoid()

### Community 122 - "Community 122"
Cohesion: 0.50
Nodes (4): dT(), listRateLimits(), updateRateLimit(), VA()

### Community 123 - "Community 123"
Cohesion: 0.67
Nodes (4): $g(), jo(), vj(), wj()

### Community 124 - "Community 124"
Cohesion: 0.50
Nodes (4): KL(), Pp(), "~standard"(), yl()

### Community 125 - "Community 125"
Cohesion: 0.50
Nodes (4): or(), sm(), uuid(), Yb()

### Community 127 - "Community 127"
Cohesion: 0.67
Nodes (3): am(), sR(), uuidv4()

### Community 128 - "Community 128"
Cohesion: 0.67
Nodes (3): bf(), finalResult(), LI()

### Community 129 - "Community 129"
Cohesion: 1.00
Nodes (3): Cg(), js(), zI()

### Community 130 - "Community 130"
Cohesion: 1.00
Nodes (3): checkAction(), error(), finish()

### Community 131 - "Community 131"
Cohesion: 0.67
Nodes (3): count(), fN(), tD()

### Community 132 - "Community 132"
Cohesion: 1.00
Nodes (3): _emit(), _emitFinal(), _run()

### Community 133 - "Community 133"
Cohesion: 1.00
Nodes (3): fromReadableStream(), o(), s()

### Community 134 - "Community 134"
Cohesion: 0.67
Nodes (3): gm(), ksuid(), yR()

### Community 135 - "Community 135"
Cohesion: 0.67
Nodes (3): gR(), hm(), xid()

### Community 136 - "Community 136"
Cohesion: 0.67
Nodes (3): hR(), mm(), ulid()

### Community 137 - "Community 137"
Cohesion: 0.67
Nodes (3): ipv4(), _R(), ym()

### Community 138 - "Community 138"
Cohesion: 0.67
Nodes (3): isNullable(), isOptional(), safeParse()

### Community 139 - "Community 139"
Cohesion: 0.67
Nodes (3): Jy(), Vy(), xy()

## Knowledge Gaps
- **4 isolated node(s):** `Calls`, `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)`, `xunit.runner.visualstudio (2.8.2)`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 764 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `arc()` connect `Community 26` to `Community 22`?**
  _High betweenness centrality (0.253) - this node is a cross-community bridge._
- **What connects `Calls`, `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.012422360248447204 - nodes in this community are weakly interconnected._
- **Why does `R()` connect `Community 22` to `Community 0`, `Community 98`, `Community 26`?**
  _High betweenness centrality (0.253) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05087719298245614 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 30` to `Community 1`, `Community 3`, `Community 4`, `Community 6`, `Community 7`, `Community 8`, `Community 9`, `Community 10`, `Community 11`, `Community 13`, `Community 15`, `Community 20`, `Community 21`, `Community 24`, `Community 25`, `Community 26`, `Community 27`, `Community 29`, `Community 31`, `Community 32`, `Community 33`, `Community 35`, `Community 36`, `Community 39`, `Community 40`, `Community 41`, `Community 42`, `Community 48`, `Community 49`, `Community 50`, `Community 52`, `Community 57`, `Community 62`, `Community 63`, `Community 66`, `Community 76`, `Community 84`, `Community 117`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06557377049180328 - nodes in this community are weakly interconnected._