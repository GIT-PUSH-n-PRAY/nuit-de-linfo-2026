# Graph Report - nuit_info  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2637 nodes · 6842 edges · 141 communities (111 shown, 30 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 94 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e3ecfd73`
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

## God Nodes (most connected - your core abstractions)
1. `l()` - 116 edges
2. `react` - 87 edges
3. `D()` - 85 edges
4. `list()` - 78 edges
5. `check()` - 60 edges
6. `create()` - 59 edges
7. `retrieve()` - 58 edges
8. `vitest` - 52 edges
9. `delete()` - 43 edges
10. `three` - 42 edges

## Surprising Connections (you probably didn't know these)
- `arc()` --indirect_call--> `R()`  [INFERRED]
  src/components/three/museum/Rotunda.tsx → api/mnemo.js
- `rm()` --indirect_call--> `at()`  [INFERRED]
  api/mnemo.js → src/features/mnemo/core/at.ts
- `handleMnemo()` --calls--> `at()`  [EXTRACTED]
  server/mnemo.ts → src/features/mnemo/core/at.ts
- `close()` --calls--> `normalize()`  [EXTRACTED]
  tests/mnemo/ballPath.test.ts → src/features/mnemo/core/spin.ts
- `configurePreviewServer()` --calls--> `createViteBghMiddleware()`  [EXTRACTED]
  vite.config.ts → server/bghAgent.mjs

## Import Cycles
- None detected.

## Communities (141 total, 30 thin omitted)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (77): HolographicImage3D(), LIMIT, Relief(), Rotation, Architecture(), Columns(), EndWall(), Gateway() (+69 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (49): zod, cap(), createGroqAI(), FAKE_SCHEMA, MnemoAI, Opts, TEXT_SCHEMA, tidyFalc() (+41 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (41): at(), cryptoInt(), easeOutQuart(), landingRotation(), normalize(), pocketAtPointer(), pocketCenterAngle(), POINTER_COMPACT (+33 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (40): KONAMI, konamiDetector(), FADE_MS, IDLE_GRACE_MS, MEMORY_FLOOR, memoryLevel(), memoryWords(), Avatar (+32 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (50): createNav(), Leg, Nav, NavSnapshot, PropItem, Instance, PLAN, renderTable() (+42 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (56): _4(), A4(), a6(), b4(), C4(), c6(), cl(), co() (+48 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (11): Finding, main(), Report, Scanner, snippet(), visit_AugAssign(), visit_Call(), visit_Compare() (+3 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (32): react-router, CARNET_PATH, CASINO_BASE, JACKPOT_PATH, Linkable, MUSEUM_HOME, MUSEUM_ROOMS, JACKPOT_YEAR (+24 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (37): collect(), defaults(), FLOOR_CHIPS, HINT_COST, loadWallet(), markJackpot(), PAYOUT, saveWallet() (+29 more)

### Community 10 - "Community 10"
Cohesion: 0.06
Nodes (46): a0(), B$(), c0(), Ch(), decode(), dk(), DU(), dz() (+38 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (46): abort(), AN(), BO(), cN(), _createIterator(), dD(), Dn(), el() (+38 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (9): Salvia.Loyers, FakeBalanceService, Calls, IBalanceService, Sample, Tenant, RentReport, RentReportGreen (+1 more)

### Community 13 - "Community 13"
Cohesion: 0.10
Nodes (26): axe-core, @testing-library/react, vitest, AudioGuide(), exhibit, FakeUtterance, renderFallback(), synth (+18 more)

### Community 14 - "Community 14"
Cohesion: 0.10
Nodes (33): frames, Constellation(), CORE, POSITIONS, setCursor(), CosmosCanvas(), Nebula(), Parallax() (+25 more)

### Community 15 - "Community 15"
Cohesion: 0.06
Nodes (44): author, description, devDependencies, axe-core@^4.14.1, cross-env@^10.1.0, esbuild@^0.28.2, eslint@^10.16.0, @gltf-transform/cli@^4.5.1 (+36 more)

### Community 16 - "Community 16"
Cohesion: 0.08
Nodes (44): _addChatCompletion(), _addMessage(), _addRun(), Cg(), cj(), _connected(), constructor(), _createAssistantStream() (+36 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (31): react, @react-three/drei, @react-three/fiber, three, Model(), ModelInspector(), useNormalised(), Bay() (+23 more)

### Community 18 - "Community 18"
Cohesion: 0.05
Nodes (42): aborted(), beginRequestNetwork(), beginRequestPlanning(), beginRequestPreparation(), call(), canHandle(), currentChatCompletionSnapshot(), currentEvent() (+34 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (40): ac(), af(), append(), AT(), _c(), Ca(), content(), delete() (+32 more)

### Community 20 - "Community 20"
Cohesion: 0.14
Nodes (36): DecorModel(), useFinish(), useTrim(), useWallFinish(), Ready(), Props(), PropStand(), arc() (+28 more)

### Community 21 - "Community 21"
Cohesion: 0.06
Nodes (39): _6(), Ar(), AU(), b6(), bl(), bR(), cidrv6(), d6() (+31 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (39): AA(), aj(), cx(), De(), DO(), eg(), ej(), eq() (+31 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (31): Bays(), DevProbe(), fx(), GalleryScene(), Register, SpotPool(), hold, PLAN (+23 more)

### Community 24 - "Community 24"
Cohesion: 0.06
Nodes (36): adminAPIKeyAuth(), authHeaders(), bearerAuth(), buildBody(), buildHeaders(), buildRequest(), buildURL(), _buildWebSocketHeaders() (+28 more)

### Community 25 - "Community 25"
Cohesion: 0.06
Nodes (36): base64url(), check(), date(), duration(), endsWith(), gte(), includes(), int() (+28 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (31): BayProps, glow(), FLAT, FloorBand(), FloorYears(), Node(), Piece, pieces() (+23 more)

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (34): calculateDefaultRetryTimeoutMillis(), Cu(), cz(), fromSSEResponse(), u(), get(), getAPIList(), hz() (+26 more)

### Community 28 - "Community 28"
Cohesion: 0.07
Nodes (33): aE(), bm(), bN(), cidrv4(), ck(), createCharacter(), createVariation(), ct() (+25 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (24): ChronoJump(), ExhibitInspector3D(), frameUrl(), HINTS, HolographicImage3D, LABELS, Mode, ModelInspector (+16 more)

### Community 30 - "Community 30"
Cohesion: 0.11
Nodes (27): allowIp(), ASK_SCHEMA, auditStoryVsMetadata(), buildFallbackAsk(), buildFallbackInvestigation(), buildFallbackMemo(), buildFallbackStressCase(), computeScenarioMath() (+19 more)

### Community 31 - "Community 31"
Cohesion: 0.07
Nodes (31): _0(), $A(), asResponse(), bA(), Bu(), catch(), cuid2(), Fg() (+23 more)

### Community 32 - "Community 32"
Cohesion: 0.06
Nodes (31): dependencies, @fontsource/fraunces@^5.3.0, @fontsource/ibm-plex-mono@^5.3.0, @fontsource/space-grotesk@^5.3.0, @fontsource-variable/atkinson-hyperlegible-next@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, fuse.js@^7.5.0 (+23 more)

### Community 33 - "Community 33"
Cohesion: 0.11
Nodes (20): exhibitHref(), exhibitLinkLabel(), CardBack(), CatalogueCard(), keptLine(), plural(), Props, SLOTS (+12 more)

### Community 34 - "Community 34"
Cohesion: 0.16
Nodes (20): byId, exhibits, getExhibit(), modules, parseExhibits(), relatedExhibits(), valid, fuse (+12 more)

### Community 35 - "Community 35"
Cohesion: 0.08
Nodes (27): Bj(), _D(), EC(), Fj(), Hj(), hU(), iT(), jC() (+19 more)

### Community 36 - "Community 36"
Cohesion: 0.07
Nodes (26): concurrency, cancel-in-progress, group, BEFORE, jobs, test, name, on (+18 more)

### Community 37 - "Community 37"
Cohesion: 0.16
Nodes (17): DecodingText(), ExhibitCard3D(), ExhibitDetail(), RealBadge(), Props, VideoPlayer(), DefiExhibitSlot(), eraOf() (+9 more)

### Community 38 - "Community 38"
Cohesion: 0.16
Nodes (21): AgentServerOptions, askAgentInspector(), generateAgentStressCase(), investigateWithAgent(), postAgent(), AgentInspectorBoxProps, QUICK_QUESTIONS, AgentAskResponse (+13 more)

### Community 39 - "Community 39"
Cohesion: 0.12
Nodes (18): byId, defaultMode(), Drawer(), ERA_NAME, ExhibitPanel(), GalleryScene, Help(), KEYS (+10 more)

### Community 40 - "Community 40"
Cohesion: 0.14
Nodes (16): createSvgWheelView(), setBall(), setRotor(), easeInOut(), Els, BALL_POCKET_R, BALL_TRACK_R, f() (+8 more)

### Community 41 - "Community 41"
Cohesion: 0.10
Nodes (23): Cf(), Df(), getNextPage(), getPaginatedItems(), hasNextPage(), kI(), lv(), mD() (+15 more)

### Community 42 - "Community 42"
Cohesion: 0.19
Nodes (17): ExhibitImage(), roomStyle(), roomVar(), View2DButton(), useInView(), clampYear(), eraOf(), stopNear() (+9 more)

### Community 43 - "Community 43"
Cohesion: 0.10
Nodes (21): scripts, build, build:api, coverage, dev, e2e, e2e:live, gen:audio (+13 more)

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+12 more)

### Community 45 - "Community 45"
Cohesion: 0.18
Nodes (13): A11yToolbar(), SIZES, Toggle, FloatingHud(), linkClass(), Logo(), NAV, Celebration() (+5 more)

### Community 46 - "Community 46"
Cohesion: 0.19
Nodes (13): load(), Memory, MEMORY_MAX, useMemories(), VisitedApi, VisitedContext, knownIds, load() (+5 more)

### Community 47 - "Community 47"
Cohesion: 0.22
Nodes (11): exhibitsInRoom(), roomJump(), rooms, roomYear(), Room, MuseumExperience, Room(), RoomGrid() (+3 more)

### Community 48 - "Community 48"
Cohesion: 0.11
Nodes (18): archive(), bc(), bI(), create(), dc(), hc(), JT(), Mf() (+10 more)

### Community 49 - "Community 49"
Cohesion: 0.11
Nodes (17): jobs, tps-challenge, name, on, push, workflow_dispatch, permissions, contents (+9 more)

### Community 50 - "Community 50"
Cohesion: 0.17
Nodes (15): Culler(), BAY_BOX, bayCorners(), FRAME, local(), Portal, portalOf(), seenThrough() (+7 more)

### Community 51 - "Community 51"
Cohesion: 0.16
Nodes (13): DefiExhibitSlot(), DefiNavSlot(), AgentInspectorBox(), handleAskSubmit(), runInvestigation(), runStressGenerator(), BASE_SCENARIOS, DataDetectivePanel() (+5 more)

### Community 52 - "Community 52"
Cohesion: 0.11
Nodes (17): compilerOptions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit, noUnusedLocals (+9 more)

### Community 53 - "Community 53"
Cohesion: 0.13
Nodes (17): attach(), bE(), cv(), Dw(), Fw(), iv(), nm(), nv() (+9 more)

### Community 54 - "Community 54"
Cohesion: 0.12
Nodes (7): card(), mockApi(), slow3D, @playwright/test@^1.65.2, @playwright/test, PAGES, rows

### Community 55 - "Community 55"
Cohesion: 0.21
Nodes (9): root, page(), prefetchRoutes(), router, ROUTES, CrashPage(), renderFailingRoute(), Exhibit() (+1 more)

### Community 56 - "Community 56"
Cohesion: 0.16
Nodes (10): A11Y_DEFAULTS, a11yStore, applyA11ySettings(), listeners, state, dotName, openGallery(), openTimeline() (+2 more)

### Community 57 - "Community 57"
Cohesion: 0.15
Nodes (14): AuditedRecommendationsResult, commit(), currentState, emit(), emptyState(), listeners, loadState(), makeDecisionKey() (+6 more)

### Community 58 - "Community 58"
Cohesion: 0.17
Nodes (11): bghRoutes, DefiExhibitSlot(), DefiNavSlot(), defiRoutes, defiRoutes, mediaPath, ROOM_IDS, RoomIdSchema (+3 more)

### Community 59 - "Community 59"
Cohesion: 0.15
Nodes (15): B0(), fetchWithTimeout(), H0(), hh(), iA(), iz(), J0(), K0() (+7 more)

### Community 60 - "Community 60"
Cohesion: 0.19
Nodes (9): exhibits, only, ids, OBJECTS, only, generate(), inlinePart(), KEY (+1 more)

### Community 61 - "Community 61"
Cohesion: 0.22
Nodes (12): blocker, FinishMaps, FinishOptions, loaded, loadFinish(), prepare(), decode, renderWithMaps() (+4 more)

### Community 62 - "Community 62"
Cohesion: 0.19
Nodes (14): adoptRequestHeaders(), assertRequest(), authorizePlannedRequest(), bindRequest(), Eh(), eO(), fetch(), gd() (+6 more)

### Community 63 - "Community 63"
Cohesion: 0.15
Nodes (14): Cp(), Dl(), Dp(), E_(), Ep(), JL(), jp(), lS() (+6 more)

### Community 64 - "Community 64"
Cohesion: 0.20
Nodes (3): budget, [input, output, budget = "2"], only

### Community 65 - "Community 65"
Cohesion: 0.17
Nodes (12): bv(), createAndPoll(), GI(), gO(), nk(), ok(), poll(), rk() (+4 more)

### Community 66 - "Community 66"
Cohesion: 0.18
Nodes (9): @react-three/test-renderer@^9.1.1, @react-three/test-renderer, context2d, models, onFloor, PLAN, renderScene(), settle() (+1 more)

### Community 67 - "Community 67"
Cohesion: 0.26
Nodes (11): GallerySceneProps, InspectMode, CLOTH, Cloth(), MnemoStation(), MUSEUM_WHEEL, OakTable(), RouletteTable() (+3 more)

### Community 68 - "Community 68"
Cohesion: 0.18
Nodes (11): done(), finalChatCompletion(), finalContent(), finalFunctionToolCall(), finalFunctionToolCallResult(), finalMessage(), finalMessages(), finalResponse() (+3 more)

### Community 69 - "Community 69"
Cohesion: 0.20
Nodes (7): ROUTES, State, STATES, expectLandedYear(), status(), @axe-core/playwright@^4.14.1, @axe-core/playwright

### Community 70 - "Community 70"
Cohesion: 0.18
Nodes (10): @eslint/js@^10.0.1, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.8, globals@^17.15.0, typescript-eslint@^8.74.0, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh (+2 more)

### Community 71 - "Community 71"
Cohesion: 0.20
Nodes (10): catchall(), clone(), describe(), loose(), meta(), partial(), passthrough(), rest() (+2 more)

### Community 72 - "Community 72"
Cohesion: 0.24
Nodes (9): @tailwindcss/vite@^4.3.5, vite@^8.4.1, @vitejs/plugin-react@^6.3.1, @tailwindcss/vite, vite, @vitejs/plugin-react, createViteBghMiddleware(), configurePreviewServer() (+1 more)

### Community 73 - "Community 73"
Cohesion: 0.22
Nodes (9): e0(), Ez(), getToken(), jz(), refreshToken(), remainingTimeout(), t0(), Tz() (+1 more)

### Community 74 - "Community 74"
Cohesion: 0.22
Nodes (6): credits, entry, i, info, [uid, output, budget = "2", usedFor = ""], work

### Community 75 - "Community 75"
Cohesion: 0.22
Nodes (6): credits, entry, i, [id, output, budget = "2", usedFor = ""], UA, work

### Community 76 - "Community 76"
Cohesion: 0.22
Nodes (6): credits, files, [id, dir, prefix, sizeArg = "512", usedFor = ""], maps, size, UA

### Community 77 - "Community 77"
Cohesion: 0.28
Nodes (6): generateAgentAuditMemo(), decisionStore, DataDetectivePage(), handleGenerateMemo(), dateTimeFormat, formatDateSafe()

### Community 78 - "Community 78"
Cohesion: 0.44
Nodes (8): buildAuditReport(), deduplicateTags(), formatPts(), normalizeTag(), pickCandidateOrThrow(), RULE_FORMULA, SCENARIO_META, scoreCandidates()

### Community 79 - "Community 79"
Cohesion: 0.25
Nodes (8): cancel(), compact(), complete(), Gg(), listFiles(), rl(), uf(), Yf()

### Community 81 - "Community 81"
Cohesion: 0.25
Nodes (8): Props, Props, Props, ModelProps, ModelProps, DataDetectivePanelProps, RawCandidateInput, Exhibit

### Community 83 - "Community 83"
Cohesion: 0.29
Nodes (7): accept(), downloadRecording(), fork(), ha(), hangup(), refer(), reject()

### Community 84 - "Community 84"
Cohesion: 0.29
Nodes (7): base64(), email(), gT(), im(), positive(), wm(), xr()

### Community 85 - "Community 85"
Cohesion: 0.38
Nodes (5): card(), Mock, mockApi(), spin(), spinAndSkip()

### Community 86 - "Community 86"
Cohesion: 0.38
Nodes (5): net8.0, Microsoft.NET.Sdk, Microsoft.NET.Test.Sdk (17.11.1), xunit (2.9.2), xunit.runner.visualstudio (2.8.2)

### Community 87 - "Community 87"
Cohesion: 0.33
Nodes (6): cR(), lR(), pv(), ql(), sv(), url()

### Community 88 - "Community 88"
Cohesion: 0.40
Nodes (6): $i(), listEvents(), pause(), resume(), Wi(), zO()

### Community 91 - "Community 91"
Cohesion: 0.40
Nodes (5): bg(), pi(), prepare(), Rg(), wg()

### Community 92 - "Community 92"
Cohesion: 0.40
Nodes (5): continuation(), releaseRequestBody(), releaseRequestCredentials(), retireRequestBody(), runRequest()

### Community 93 - "Community 93"
Cohesion: 0.40
Nodes (5): e164(), guid(), iR(), om(), xm()

### Community 94 - "Community 94"
Cohesion: 0.40
Nodes (5): guard(), Hp(), p4(), tm(), yS()

### Community 96 - "Community 96"
Cohesion: 0.80
Nodes (4): hasClass(), subscribe(), useReducedMotion(), useView2D()

### Community 97 - "Community 97"
Cohesion: 0.67
Nodes (4): activate(), deactivate(), hi(), Og()

### Community 98 - "Community 98"
Cohesion: 0.50
Nodes (4): av(), dR(), emoji(), lm()

### Community 99 - "Community 99"
Cohesion: 0.50
Nodes (4): cm(), dv(), uR(), uuidv7()

### Community 100 - "Community 100"
Cohesion: 0.50
Nodes (4): dm(), fR(), hv(), nanoid()

### Community 101 - "Community 101"
Cohesion: 0.50
Nodes (4): dT(), listRateLimits(), updateRateLimit(), VA()

### Community 102 - "Community 102"
Cohesion: 0.67
Nodes (4): $g(), jo(), vj(), wj()

### Community 103 - "Community 103"
Cohesion: 0.50
Nodes (4): KL(), Pp(), "~standard"(), yl()

### Community 104 - "Community 104"
Cohesion: 0.50
Nodes (4): or(), sm(), uuid(), Yb()

### Community 106 - "Community 106"
Cohesion: 0.67
Nodes (3): am(), sR(), uuidv4()

### Community 107 - "Community 107"
Cohesion: 0.67
Nodes (3): bf(), finalResult(), LI()

### Community 108 - "Community 108"
Cohesion: 0.67
Nodes (3): cc(), uc(), validate()

### Community 109 - "Community 109"
Cohesion: 1.00
Nodes (3): checkAction(), error(), finish()

### Community 110 - "Community 110"
Cohesion: 0.67
Nodes (3): count(), fN(), tD()

### Community 111 - "Community 111"
Cohesion: 1.00
Nodes (3): fromReadableStream(), o(), s()

### Community 112 - "Community 112"
Cohesion: 0.67
Nodes (3): gm(), ksuid(), yR()

### Community 113 - "Community 113"
Cohesion: 0.67
Nodes (3): gR(), hm(), xid()

### Community 114 - "Community 114"
Cohesion: 0.67
Nodes (3): hR(), mm(), ulid()

### Community 115 - "Community 115"
Cohesion: 0.67
Nodes (3): ipv4(), _R(), ym()

### Community 116 - "Community 116"
Cohesion: 0.67
Nodes (3): isNullable(), isOptional(), safeParse()

### Community 117 - "Community 117"
Cohesion: 0.67
Nodes (3): Jy(), Vy(), xy()

## Knowledge Gaps
- **4 isolated node(s):** `Calls`, `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)`, `xunit.runner.visualstudio (2.8.2)`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 637 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `at()` connect `Community 3` to `Community 33`, `Community 2`, `Community 4`, `Community 6`, `Community 8`, `Community 9`?**
  _High betweenness centrality (0.254) - this node is a cross-community bridge._
- **What connects `Calls`, `Microsoft.NET.Test.Sdk (17.11.1)`, `xunit (2.9.2)` to the rest of the system?**
  _4 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.012422360248447204 - nodes in this community are weakly interconnected._
- **Why does `rm()` connect `Community 6` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.252) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05562714776632302 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 17` to `Community 1`, `Community 2`, `Community 3`, `Community 4`, `Community 5`, `Community 8`, `Community 9`, `Community 13`, `Community 14`, `Community 15`, `Community 20`, `Community 23`, `Community 26`, `Community 29`, `Community 32`, `Community 33`, `Community 34`, `Community 37`, `Community 38`, `Community 39`, `Community 40`, `Community 42`, `Community 45`, `Community 46`, `Community 47`, `Community 51`, `Community 55`, `Community 56`, `Community 57`, `Community 58`, `Community 61`, `Community 66`, `Community 67`, `Community 77`, `Community 96`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05257312106627175 - nodes in this community are weakly interconnected._