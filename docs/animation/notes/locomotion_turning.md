# Procedural / kinematic locomotion synthesis (walk, run, start, stop, 180° turn) and the gait biomechanics to parameterise it

Context for the report writer: the target is a kinematic (no physics, no root motion) gait generator for a 175 cm athletic female platformer character holding a ~0.9 kg bat (right hand) and a ~1 kg glass bottle (left hand). The root is driven by a platformer controller (top speed ~9.5 m/s = 237.5 units/s; acceleration ~2600 units/s² ≈ 104 m/s² at 1 unit = 4 cm; instant reversals). 3D skeleton projected to 2D side view. Numbers below are tagged with subjects/conditions. "Inference" bullets are my derivations, not findings.

Unit helpers used in inferences: 1 m = 25 units; 9.5 m/s = 237.5 u/s; 104 m/s² ≈ 10.6 g (far above any human horizontal acceleration, see Q7).

---

## Q1. Animation literature: what can a purely kinematic, real-time generator reuse?

### Takeaway
The most directly reusable pieces are (a) Bruderlin & Calvert's empirical speed→step-length/step-frequency and double-support relations, (b) Johansen's semi-procedural machinery (per-leg cycle keytimes, a "footbase" heel/toe contact model, continuously re-predicted footprints from root velocity, a multi-stage swing trajectory, hip-height from leg-length constraints), and (c) the foot-placement *laws* (not the torque control) of SIMBICON/Coros/Kwon-Hodgins: place the swing foot as a linear function of CoM offset and velocity, or from an inverted-pendulum prediction. The physics controllers themselves are not needed.

### Cited Findings
**Bruderlin & Calvert 1989 (SIGGRAPH '89, "Goal-directed, dynamic animation of human walking")**
- Hierarchical control: high-level parameters are forward velocity v, step length sl and step frequency sf; middle-level "gait refinements" include lateral distance between the feet, toe clearance during swing, maximum pelvic rotation and pelvic list; low level is a dynamic stance-leg model (5 DOF) and swing-leg model whose torques are iterated until the swing leg arrives in the exact time required, plus kinematic "cosmetics" (foot, pelvis). Arms and spine/shoulders compensating pelvic motion are "expressed as functions of the corresponding angles in the lower body" (arms swing forward with the opposite leg). — [Bruderlin & Calvert 1989 PDF](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)
- "Normalizing formula" (from Inman's data): sl / (sf · body_height) = 0.004, with sl and body_height in m and sf in steps/min; combined with v = sl·sf this gives sf² = v/(0.004·body_height). If only velocity is given, a "natural" step length and frequency are computed; if velocity and step length are both forced, motion becomes "more angular". — [Bruderlin & Calvert 1989](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)
- Double support decreases linearly with step frequency: t_ds = (−0.16·sf + 29.08)·t_cycle/100 (sf in steps/min); t_step = t_stance − t_ds = t_swing + t_ds; t_cycle = 2·t_step; "as t_ds vanishes, walking becomes running". — [Bruderlin & Calvert 1989](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)

**Bruderlin & Calvert 1996 (Graphics Interface, "Knowledge-driven, interactive animation of human running", pp. 213–221)**
- Running is controlled interactively through parameters such as desired velocity, step length, flight height and heel/toe strike (jog, sprint, "bouncy run"); empirical relationships between parameters are built in so that changing velocity also adjusts step length. Exact equations not retrieved. — [GI 1996 proceedings page](https://graphicsinterface.org/proceedings/gi1996/gi1996-25)

**Boulic, Magnenat-Thalmann & Thalmann 1990 (The Visual Computer 6:344–358, DOI 10.1007/BF01901021)**
- Two-level model: first level generates normalized spatial/temporal characteristics (normalized cycle length and duration); second level applies parameterised trajectories for body position and the internal configuration of pelvis and legs. Walking is normalised by a body length (thigh height) and covers relative velocities ~0.6–2.3; outside this range the model extrapolates "towards an immobile attitude". A garbled text extraction gives relative cycle length "LcR = 1.346 VR", relative cycle width lcR = 0.02·VR + 0.05 and a foot opening angle Op = −1.4·VR + 8.5 (degrees) — these formulas are UNVERIFIED (see Gaps). — [core.ac.uk text of Boulic et al. conference version](https://core.ac.uk/download/147926788.pdf); [DOI](https://doi.org/10.1007/BF01901021)

**Sun & Metaxas 2001 (SIGGRAPH, "Automating gait generation", DOI 10.1145/383259.383288)**
- Low-level generator ElevWalker uses sagittal elevation angles (segment angle w.r.t. vertical in the sagittal plane), which the authors argue have a stereotyped pattern across walking situations; ElevInterp adapts to uneven terrain; MetaGait lets the animator specify a path; claimed real-time and fully automated. — [SIGGRAPH history entry](https://history.siggraph.org/?p=116919); [UPenn repository](https://repository.upenn.edu/hms/86)

**Johansen 2009 (MSc thesis, Aarhus Univ., "Automated Semi-Procedural Animation for Character Locomotion"; Unity Locomotion System)** — read in full text
- Runtime: blend example cycles by current velocity and rotational velocity, then adjust leg bones by IK so feet hit predicted footprints on arbitrary terrain. — [Johansen thesis](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Per-leg analysis: a "stance time" (moment the foot stands most firmly/neutrally, found by a cost on heel/toe height and position along the movement axis) anchors each leg cycle (leg cycle time 0→1 between stance times). Six keytimes are derived: foot-lift = min(heel-off, toe-off, linear-speed-end); foot-off = max(heel-off, toe-off); post-foot-lift = max(foot-lift + a, foot-off); foot-land, foot-strike, pre-foot-land analogously backwards; a = minimum foot-roll duration = 0.2 of the cycle in his implementation. Toe-off/heel-strike are generalised to foot-off/foot-strike so toe-first running strikes work. — [Johansen thesis §4.3](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- "Footbase": a line segment of foot length kept parallel to the ground; a per-sample balance value (0 = heel lower, 1 = toe lower) decides whether heel or toe touches it; used to align feet on slopes without heel- or toe-only artefacts. — [Johansen thesis §4.3.3](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Footprint prediction (no root motion): nextFootprintTime = time + cycleDuration·(1 − leg.cycleTime); predicted character position = position + velocity·Δt (later versions use a circular path from rotational velocity); footprint = predicted pose · stancePosition; continuously re-predicted until foot-strike, previous footprint fixed; smoothing increases as the footprint time approaches; two downward raycasts (heel and toe) ground the footprint and check slope validity. — [Johansen thesis §7.2](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Swing ("footbase trajectory") built in five layers: (1) original flight progression (keeps the example's acceleration/deceleration along the path), (2) offset to follow curved character trajectories, (3) ground-tangent based lifting so the arc clears uneven ground, (4) lift to the height of the supporting foot if it stands higher, (5) add the example's original lift and sideways motion on top. — [Johansen thesis §7.3](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Hip/root height is computed from the feet, ignoring the physics capsule height: per leg, a desired hip height (keeps the original hip-ankle distance, i.e., knee bend) and a maximum hip height (leg fully stretched) are found by sphere/vertical-line intersection; hip height must stay below the lowest maximum to avoid hyper-extension. No horizontal root adjustment. — [Johansen thesis §7.4.2](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Blending: example cycles are aligned automatically by attracting stance times (stored as phase offsets 0–1), and per-leg time-warping uses keytimes (stance → foot-off → foot-strike → stance) before averaging normalized footbase trajectories. — [Johansen thesis §5.2](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Design argument relevant to turn-arounds: humans "are not vehicles" — a person turning around in surprise starts stepping in the new direction long before the body has fully turned (Muybridge plate), so locomotion should allow steps in arbitrary directions relative to facing, not only speed + turning angle. — [Johansen thesis ch. 3](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Secondary/industry: the system was presented at Unite 2008 and GDC 2009 (author's own site; not peer-reviewed). — [runevision thesis page](https://runevision.com/thesis/)

**Yin, Loken & van de Panne 2007 (SIGGRAPH, SIMBICON)** — read in full text
- Walking FSM with 4 states (2 per step: first lifts the swing foot up/forward for a fixed duration, second drives it down until contact); running needs as few as 2 states; switching styles is done by jumping from state n of one controller to state n+1 of another. — [SIMBICON PDF](https://www.cs.ubc.ca/~van/papers/2007-siggraph-simbicon.pdf)
- Torso and swing hip are controlled in the world frame (torso pitch held regardless of stance-leg motion). — [SIMBICON PDF](https://www.cs.ubc.ca/~van/papers/2007-siggraph-simbicon.pdf)
- Balance law: swing-hip target θd = θd0 + cd·d + cv·v, d = horizontal stance-ankle→CoM distance, v = CoM velocity; applied separately in sagittal and coronal planes; cd = 0.5, cv = 0.2 used for the swing hip; stable ranges sagittal cd ∈ [−0.71, 1.4], cv ∈ [0.03, 0.59], coronal cd ∈ [−1.29, 1.13], cv ∈ [−0.06, 0.48]; cd matters most for low-speed/in-place stepping. — [SIMBICON PDF](https://www.cs.ubc.ca/~van/papers/2007-siggraph-simbicon.pdf)

**Coros, Beaudoin & van de Panne 2010 (ACM TOG 29(4), "Generalized biped walking control", DOI 10.1145/1778765.1781156)**
- Combines PD tracking, inverted-pendulum-model foot placement, and Jacobian-transpose "virtual force" corrections for gravity and velocity errors; real-time, no per-character tuning; supports forward/backward walking, speed changes, turns, stop-to-walk, and carrying heavy crates. — [Coros et al. 2010 project page](https://www.cs.ubc.ca/~van/papers/2010-TOG-gbwc); [PDF](https://www.cs.ubc.ca/~van/papers/2010-TOG-gbwc/paper.pdf)

**Kwon & Hodgins 2010 (SCA, running)**
- Balance via an inverted pendulum on a cart; offline, a pendulum trajectory generator is fitted to mimic the CoM trajectory of a reference mocap run; at runtime the controller re-plans each frame from the current pendulum state and a predicted multi-step pendulum trajectory. — [Kwon & Hodgins 2010, Eurographics DL](https://diglib.eg.org/bitstream/handle/10.2312/SCA.SCA10.129-138/129-138.pdf?sequence=1)

### Inferences
- For a no-root-motion platformer, Johansen's architecture maps almost 1:1: the controller velocity drives a phase accumulator; footprints are predicted from velocity and re-predicted every frame until strike (this is what makes instant reversals work — the next footprint simply jumps to the other side and the swing trajectory re-targets); stance feet are locked to world footprints; pelvis height comes from leg-length constraints.
- Replace Johansen's example-clip analysis with analytic curves: the six keytimes per leg become functions of duty factor (Q2), and the "original flight progression" becomes an ease curve.
- SIMBICON's law can be used kinematically as a foot-placement offset: footprint_x = neutral_x + cd·(CoM − stance) + cv·v_root (or a Raibert-style v·T_stance/2 term). This gives automatic "catch-up" steps when the platformer accelerates/decelerates faster than the gait cycle.
- Bruderlin's double-support formula provides a ready duty-factor model for walking (see Q2 for the computed numbers).

### Gaps
- Boulic et al. 1990 exact formulas not verified: the extraction reads "LcR = 1.346 VR", but the commonly quoted form is a square-root law (relative cycle length = 1.346·√(relative velocity), normalized by thigh height). Check the Visual Computer paper before using.
- Multon, France, Cani-Gascuel & Debunne 1999 survey and Kokkevis et al. 1996 were not retrieved in this session.
- Coros et al. 2010 inverted-pendulum step-offset formula not verified in full text (often cited as d = v·√(h/g + v²/(4g²)) — unverified here).
- Bruderlin & Calvert 1996 running equations (step length vs velocity, flight height) not retrieved.

---

## Q2. Gait phase, cadence and stride length vs speed; duty factor; walk–run transition

### Takeaway
Walking: step frequency grows roughly with √v (Bruderlin/Inman normalizing formula; Grieve & Gear exponent ~0.58), stance ≈ 58–62 % of the cycle at normal speeds and double support shrinks linearly with cadence. Walk→run transition ≈ 1.9–2.1 m/s, ≈ Froude 0.5. Running: up to ~7 m/s speed is gained mainly by stride length, above ~7 m/s mainly by stride frequency; at top speed contact time ≈ 0.11 s.

### Cited Findings
- Nilsson & Thorstensson 1987 (8 males; treadmill; walking 1.0–3.0 m/s, running 1.5–8.0 m/s): at *normal* frequency, stride frequency ranged 0.83–1.95 Hz and stride length 1.16–4.10 m; voluntarily the overall range was 0.41–3.57 Hz and 0.40–5.00 m; range of voluntary modulation decreases with speed; stride length increased with speed in all conditions except low-frequency running (levels off ~6 m/s). — [Nilsson & Thorstensson 1987, Acta Physiol Scand 129:107–114, DOI](https://doi.org/10.1111/j.1748-1716.1987.tb08045.x)
- Grieve & Gear 1966 (Ergonomics 9:379–399; children and adults): relationship between stride length, step frequency, swing time and speed; secondary sources report step frequency ∝ v^0.58 (and Grieve 1968 stride length ∝ v^~0.42) — exponents secondary-reported, not verified. — [PubMed record](https://pubmed.ncbi.nlm.nih.gov/5976536); [secondary: arXiv 1608.03583](https://arxiv.org/pdf/1608.03583)
- Bruderlin & Calvert normalizing formula sl/(sf·H) = 0.004 and double-support t_ds% = 29.08 − 0.16·sf (sf in steps/min). — [Bruderlin & Calvert 1989](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)
- Walk–run transition: Thorstensson & Roberthson 1987 — 18 males (leg length 0.86–1.09 m), treadmill accelerating/decelerating at 0.05–0.11 m/s²: mean transition 1.88 m/s (range 1.30–2.55); lower when decelerating (hysteresis); tends to increase with leg length. — [Thorstensson & Roberthson 1987, Acta Physiol Scand 131:211–214, DOI](https://doi.org/10.1111/j.1748-1716.1987.tb08228.x)
- Hreljac 1993 — 20 adults (10 M, 10 F): preferred transition speed 2.06 m/s; energetically optimal 2.24 m/s; RPE higher walking (13.5) than running (10.0) at the PTS. — [Hreljac 1993, MSSE 25:1158–1162, DOI](https://doi.org/10.1249/00005768-199310000-00012)
- Kram, Domingo & Ferris 1997: bipeds of different leg length switch at about the same Froude number Fr = v²/(gL) ≈ 0.5; holds under simulated reduced gravity (inverted-pendulum explanation). — [Kram et al. 1997, J Exp Biol 200:821, DOI](https://doi.org/10.1242/jeb.200.4.821)
- Lee & Farley 1998: near the transition speed the stance limb sweeps 30.4° in walking vs 19.2° in running; virtual leg compression 0.091 m (walk) vs 0.123 m (run). — [Lee & Farley 1998, J Exp Biol 201:2935, DOI](https://doi.org/10.1242/jeb.201.21.2935)
- Nilsson & Thorstensson 1989 — 12 males, walking 1.0–3.0 m/s, running 1.5–6.0 m/s: the walk→run switch shortens the support phase; vertical peak force rises ~1.0→1.5 BW (walking) and ~2.0→2.9 BW (running) with speed. — [Nilsson & Thorstensson 1989, Acta Physiol Scand, DOI](https://doi.org/10.1111/j.1748-1716.1989.tb08655.x)
- Duty factor definition: stance duration / stride duration; >0.5 for walking (double support exists), <0.5 for running (flight phase); duty factor falls and step frequency rises with running speed. — [Patoz et al. 2022, Front Physiol](https://www.frontiersin.org/articles/10.3389/fphys.2022.1044363)
- Distance running: Cavanagh & Kram 1989 (stride length vs velocity, body dimensions and added mass); a secondary report states that from 3.15 to 4.12 m/s stride length rose 26% but stride frequency only 4% (83→86 strides/min). Numbers secondary-reported. — [Cavanagh & Kram 1989 record](https://vivo.colorado.edu/display/pubid_105215)
- Dorn, Schache & Pandy 2012 (9 subjects, slow running to maximal sprinting): up to ~7 m/s speed increases mainly via stride length (ankle plantarflexor support force); above 7 m/s the strategy shifts to stride frequency (hip muscles swing the legs faster). — [Dorn et al. 2012, J Exp Biol 215:1944, DOI](https://doi.org/10.1242/jeb.064527)

### Inferences (generator parameters for H = 1.75 m)
- Walking cadence: sf [steps/min] = √(60·v / (0.004·1.75)) ≈ 92.6·√v (v in m/s). → v = 1.0: 93 steps/min, step 0.65 m; v = 1.4: 110 steps/min, step 0.77 m; v = 2.0: 131 steps/min, step 0.92 m. Stride frequency = sf/120 (≈0.77, 0.91, 1.09 Hz), consistent with Nilsson & Thorstensson's 0.83 Hz floor at ~1 m/s.
- Walking duty factor from Bruderlin: stance fraction = 0.5 + (29.08 − 0.16·sf)/100 → ≈0.62 at 1.4 m/s, ≈0.58 at 2.0 m/s.
- Leg length of a 175 cm woman is roughly 0.9–0.93 m (standard anthropometric ratio ~0.53·H; not sourced here). Froude 0.5 ⇒ v_transition = √(0.5·9.81·0.92) ≈ 2.1 m/s — matches 1.88–2.06 m/s data. Use ~2.1 m/s up, ~1.9 m/s down (hysteresis per Thorstensson & Roberthson) to avoid gait flicker; in a platformer the run gait can be used for everything above ~2 m/s.
- Running anchor points for a stride-frequency curve f(v): ~1.38–1.43 Hz at 3.2–4.1 m/s (Cavanagh & Kram, secondary), ~1.95 Hz with ~4.1 m stride at ~8 m/s (Nilsson & Thorstensson upper normal range), ~2.1–2.2 Hz at 9.5 m/s (from Q3). Shape: nearly flat to ~6–7 m/s, then steeper (Dorn). Stride length = v/f.
- A normalized speed v̂ = v/√(gL) (Froude-based) is the natural single input for all curves, which also makes them scale to other characters.
- Gait phase: integrate φ += f(v)·dt with f evaluated from smoothed speed; never reset phase on speed changes (Johansen's cycle alignment shows walk and run cycles must share the phase reference — stance times aligned).

### Gaps
- No primary female-specific stride/cadence-vs-speed regression retrieved; most data are male (Nilsson & Thorstensson, Thorstensson & Roberthson, Weyand 2010).
- Exact running duty-factor values vs speed (e.g., ~0.35–0.4 at jogging) not retrieved as numbers; only the definition and trend.
- Dorn et al. 2012 per-speed stride length/frequency/contact-time table not accessible (PDF blocked).

---

## Q3. Sprint kinematics near the character's top speed (~9.5 m/s)

### Takeaway
At top speed humans spend ~0.11 s on the ground per step; faster runners do not swing their legs faster, they press harder (shorter contact, longer stride). For 9.5 m/s this implies ≈4.3 steps/s, ≈2.2 m steps, duty factor ≈0.24.

### Cited Findings
- Weyand, Sternlight, Bellizzi & Wright 2000 — 33 subjects of varied sprint ability, treadmill top speeds 6.2–11.1 m/s: stance-averaged vertical force (F_avg/W_b) was 1.26× greater for an 11.1 vs 6.2 m/s runner; swing time (time between stance periods of the same foot) did not vary with top speed (P = 0.18); declined vs inclined top speeds 9.96 vs 7.10 m/s with F_avg/W_b 2.30 vs 1.76 and similar minimum swing time. — [Weyand et al. 2000, J Appl Physiol 89:1991, DOI](https://doi.org/10.1152/jappl.2000.89.5.1991)
- Weyand, Sandell, Prime & Bundle 2010 — 7 athletic subjects: at top forward running speed contact time T_c = 0.110 ± 0.005 s (forward) vs 0.116 ± 0.004 s (backward), F_avg = 2.08 BW, F_peak = 3.62 BW; one-legged hopping T_c = 0.160 s; conclusion: the limit is the minimum time to apply force, not maximum force. — [Weyand et al. 2010, J Appl Physiol, DOI](https://doi.org/10.1152/japplphysiol.00947.2009)
- Dorn et al. 2012: above ~7 m/s stride frequency becomes the main lever. — [Dorn et al. 2012](https://doi.org/10.1242/jeb.064527)

### Inferences
- At 9.5 m/s with t_c ≈ 0.11 s and swing ≈ 0.35 s: stride time ≈ 0.46 s (2.17 Hz), step ≈ 0.23 s (4.3 Hz), flight ≈ 0.12 s per step, step length ≈ 2.2 m (≈55 units), stride ≈ 4.4 m (≈110 units), duty factor ≈ 0.11/0.46 ≈ 0.24. Consistent with Nilsson & Thorstensson's 1.95 Hz/4.1 m at ~8 m/s.
- Because swing time is ~constant across sprint speeds (Weyand 2000), a generator can hold swing duration fixed (~0.35–0.40 s) for v > ~6 m/s and shrink contact time with speed; at lower running speeds contact time is longer and stride frequency is lower.
- For a game, slightly lower cadence/longer strides than real (e.g., 3.5–4 steps/s) may read better in 2D; that is an art-direction choice, not a biomechanical one.

### Gaps
- Exact Weyand 2000 swing-time and aerial-time values not retrieved (secondary summaries say aerial ≈ 0.12 s, swing "slightly over a third of a second" — unverified).
- No female sprint-specific contact-time data retrieved.

---

## Q4. Pelvis rotation/obliquity/tilt, vertical bob and thorax–pelvis counter-rotation

### Takeaway
Vertical CoM bob in walking grows with speed (≈2.7→4.8 cm from 0.7→1.6 m/s) and is *in opposite phase* to running (walking CoM highest at midstance; running CoM lowest at midstance, ~7 cm drop in first half of stance near the transition speed). Thorax–pelvis yaw coordination goes from near in-phase (~25°) at slow walking to near anti-phase (~110°) at fast walking; in running, female pelvis ROM ≈ 14–17° rotation, 14–16.5° obliquity, ~8–9° tilt around ~23° peak anterior tilt.

### Cited Findings
- Orendurff et al. 2004 — 10 normal subjects at self-selected, 0.7, 1.0, 1.2, 1.6 m/s: vertical CoM excursion 2.74 ± 0.52 cm (slowest) → 4.83 ± 0.92 cm (fastest); mediolateral CoM excursion 6.99 ± 1.34 cm → 3.85 ± 1.41 cm (decreases with speed). — [Orendurff et al. 2004, J Rehabil Res Dev 41:829, DOI](https://doi.org/10.1682/jrrd.2003.10.0150)
- Lee & Farley 1998 (speeds near transition): CoM moves up 0.031 m during the first half of stance in walking but down 0.073 m in running. — [Lee & Farley 1998, DOI](https://doi.org/10.1242/jeb.201.21.2935)
- Running CoM vertical displacement decreases with speed (lower limb deforms less, "quicker and more rigid spring"; attributed to Cavagna and colleagues). WEAK: from search-result snippets of secondary papers; the original Cavagna paper was not read and the exact citing paper was not verified. — [candidate secondary source, PMC10368467](https://pmc.ncbi.nlm.nih.gov/articles/PMC10368467)
- Determinants of gait (Saunders, Inman & Eberhart 1953) re-evaluated: heel rise is the main determinant reducing CoM vertical excursion (up to 2/3 of the reduction; 23.4 ± 7.6 mm estimated vs 21.2 ± 6.5 mm actual, 30 subjects); pelvic rotation contributed up to ~10%; pelvic obliquity and stance knee flexion barely detectable at the actual CoM maximum. — [Della Croce et al. 2001, Gait Posture, DOI](https://doi.org/10.1016/s0966-6362(01)00128-x); [Kerrigan et al. 2000, Arch Phys Med Rehabil, DOI](https://doi.org/10.1053/apmr.2000.6306)
- Lin, Gfoehler & Pandy 2014 — 23 young adults at slow/normal/fast: hip flexion, stance knee flexion and ankle-foot interaction dominate sagittal CoM motion; hip adduction and pelvic list dominate mediolateral CoM motion; pelvic rotation and list contribute little to vertical CoM displacement. — [Lin et al. 2014, J Biomech, DOI](https://doi.org/10.1016/j.jbiomech.2014.02.002)
- Bruijn et al. 2008 — 9 healthy males, treadmill 2.0–5.2 km/h: above ~3 km/h transverse pelvic rotation lengthens the step ("pelvic step"); the shift of pelvis–thorax coordination from in-phase to out-of-phase with speed happens because the pelvis starts moving in phase with the femur while the thorax keeps counter-rotating against the femur; pelvis+thorax contribute <10% of total vertical angular momentum, legs and arms ~90%. — [Bruijn et al. 2008, Gait Posture, DOI](https://doi.org/10.1016/j.gaitpost.2007.05.017)
- van Emmerik & Wagenaar 1996 — 7 subjects, treadmill speed ramped up and down: pelvis–thorax relative phase ~25° at low speed → ~110° at higher speed; multistability and hysteresis (larger ROM and stride length on the decreasing ramp). — [van Emmerik & Wagenaar 1996, J Biomech, DOI](https://doi.org/10.1016/0021-9290(95)00128-x)
- Lamoth, Beek & Meijer 2002 (10 subjects, treadmill): with increasing walking velocity a triphasic component emerges in pelvic rotation while thoracic rotation stays harmonic; pelvis–thorax coordination evolves from in-phase towards antiphase. — [search summary of Lamoth et al. 2002, Gait Posture](https://research.vu.nl/en/publications/pelvis-thorax-coordination-in-the-transverse-plane-during-walking/)
- Spinal rotation during gait is initiated at the pelvis and propagates cranially; mid-thoracic (~T7) region is a transition zone with little rotation, upper thoracic counter-rotates (201 healthy participants, 5 km/h, surface topography). — [Huthwelker et al. 2023, Hum Mov Sci 88:103054](https://www.unimedizin-mainz.de/fileadmin/kliniken/physik_therapie/Dokumente/Praevention/IPTPR/Huthwelker_Reference_values_gait_HMS_2023.pdf)
- Running pelvis, FEMALE (Kovše et al. 2025/2026; 22 recreational female runners, 167 ± 4 cm, 59 ± 5 kg; Qualisys; treadmill 10/12/14 km/h = 2.8/3.3/3.9 m/s; non-fatigued values): rotation ROM 14.2 ± 4.0°, 15.8 ± 4.3°, 17.0 ± 4.3°; obliquity ROM 14.0 ± 4.1°, 15.5 ± 4.0°, 16.5 ± 3.7°; tilt ROM 8.2 ± 1.8°, 8.7 ± 1.8°, 8.6 ± 1.5°; peak anterior tilt 22.6–24.0°; peak obliquity 7.5–8.9°; peak rotation 6.1–7.6°. Rotation and obliquity ROM grow with speed; tilt ROM roughly constant. A correction to the article exists (DOI 10.3389/fspor.2026.2010170) — not checked. — [Kovše et al., Front Sports Act Living, DOI](https://doi.org/10.3389/fspor.2025.1721641)
- Schache et al. 2002 — 20 male runners at 4.0 m/s: lumbar flexion–extension vs pelvic tilt r = −0.84; lumbar lateral bend vs pelvic obliquity r = −0.75 (i.e., the lumbar spine counteracts pelvic motion); axial rotation of lumbar spine vs pelvis poorly correlated (r = 0.37) with a phase difference of 21% of the running cycle. — [Schache et al. 2002, Hum Mov Sci, DOI](https://doi.org/10.1016/s0167-9457(02)00080-5)
- Arms (not trunk) are the main counter-rotators: arms act as passive mass dampers that reduce torso and head rotation; changing upper-body inertia changes the shoulder–pelvis phase difference and head yaw. — [Pontzer et al. 2009, J Exp Biol, DOI](https://doi.org/10.1242/jeb.024927)

### Inferences
- Vertical bob: walking A_walk(v) ≈ 2.7 cm @0.7 m/s → 4.8 cm @1.6 m/s (peak-to-peak), peak at midstance; running: pelvis drops during first half of stance (≈7 cm near 2–3 m/s), lowest at midstance, rises through flight; amplitude should *decrease* toward sprint. The phase inversion at the walk–run switch is the single most important "read" difference between walk and run.
- Pelvis yaw in running: amplitude ≈ ±7–8.5° (ROM 14–17°) for 2.8–3.9 m/s in women, increasing with speed; obliquity ≈ ±7–8° with the swing-side hip dropping in stance (sign not given in abstract — verify); tilt ≈ ±4° around ~20° anterior. For sprint extrapolate upward cautiously (no data here).
- Thorax yaw: drive it in anti-phase with the femur at all speeds, and blend pelvis yaw from "anti-femur/thorax-coupled" at slow walk to "with femur" at fast walk and running (Bruijn); target pelvis–thorax relative phase ~25° slow → ~110° fast (van Emmerik). Implement as thoraxYaw = −k·legPhaseSignal with k fairly constant, and pelvisYaw = blend(+,−) with speed.
- Distribute counter-rotation up the spine (lumbar small, T7 ~0, upper thoracic counter-rotating — Huthwelker) rather than a single spine joint, for a more natural silhouette in side view.

### Gaps
- Textbook walking pelvic ROM values (Perry & Burnfield "Gait Analysis"; Saunders 1953: commonly quoted pelvic rotation ≈ ±4°, list ≈ ±5°) were NOT verified against primary text in this session.
- No thorax yaw amplitude numbers vs speed retrieved (only phase).
- No sprint (>6 m/s) pelvis/trunk 3D kinematics retrieved.

---

## Q5. Arm swing (function, coupling, speed dependence) and the effect of loads in the hands

### Takeaway
Arm swing is mostly passive pendular motion driven by the trunk/shoulders, with active stabilisation; it locks 1:1 to stride frequency above ~0.8 m/s (2:1 below). Its function is to cancel leg angular momentum (vertical ground moment +63% without it). Unilateral hand loads mainly increase trunk lateral bend and reduce shoulder swing/trunk rotation; adding mass at the arm changes the shoulder–pelvis phase. The character's ~1 kg loads are much lighter (~1.5% BW) than tested loads (10–20% BW).

### Cited Findings
- Collins, Adamczyk & Kuo 2009 — passive dynamic model produces human-like arm swing with no torques; humans (n = 10): normal arm swing requires minimal shoulder torque; holding arms still costs +12% metabolic energy; vertical ground reaction moment +63% without arm swing; opposite-to-normal phasing +26% metabolic. — [Collins et al. 2009, Proc R Soc B 276:3679, DOI](https://doi.org/10.1098/rspb.2009.0664)
- Pontzer, Holloway, Raichlen & Lieberman 2009 — 10 adults walking and running (control, arms folded, weights at the elbow): arms act as passive mass dampers powered by lower-body motion; anterior and posterior deltoid co-contract rather than alternate; trunk/shoulders act as elastic linkages; restricting arms did not change cost. — [Pontzer et al. 2009, J Exp Biol 212:523, DOI](https://doi.org/10.1242/jeb.024927)
- Meyns, Bruijn & Duysens 2013 review: arm swing mostly passive but with an active (CPG-related) muscular contribution; most likely reduces energy expenditure. — [Meyns et al. 2013, Gait Posture, DOI](https://doi.org/10.1016/j.gaitpost.2013.02.006)
- Wagenaar & van Emmerik 2000 — 7 subjects, treadmill 0.3–1.3 m/s: arms move at step frequency (2:1 with legs) at 0.3–0.7 m/s and lock to stride frequency (1:1) from 0.8 m/s; coordination more stable from 0.8–1.0 m/s; pendulum resonance ~0.98 Hz (arms) vs ~0.85 Hz (legs). — [Wagenaar & van Emmerik 2000, J Biomech, DOI](https://doi.org/10.1016/s0021-9290(00)00020-8)
- Zhang, Ye & Wang 2010 — 19 adults, dumbbell of 10% and 20% BW in right or left hand: trunk bends (towards loaded or unloaded side depending on hand/load, handedness and experience), bend amplitude increases with load; stride width decreases; legs progressively inclined towards the unloaded side; increased asymmetry in mediolateral GRF and free vertical moment. — [Zhang et al. 2010, Comput Methods Biomech Biomed Eng, DOI](https://doi.org/10.1080/10255840903213445)
- University of Ottawa thesis — 30 young adults, treadmill, no load vs unilateral 10% BW vs bilateral 10% BW hand loads: loading mainly affected the non-dominant side; shoulder swing amplitude and trunk rotation decreased with loading (thesis, not peer-reviewed article). — [uOttawa repository](https://ruor.uottawa.ca/items/eaffc801-f702-43ab-b870-04284882dfae)
- Bruderlin & Calvert model arms as functions of lower-body angles (opposite arm swings forward with each leg). — [Bruderlin & Calvert 1989](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)

### Inferences
- Generator: shoulder flexion/extension = A_arm(v)·sin(φ_leg_opposite + δ), with the arm driven by thorax yaw/pelvis rather than independently; below ~0.8 m/s optionally add a 2× frequency component (rare in gameplay). Lag the arm slightly behind the trunk (passive pendulum feel; implement with a second-order spring toward the target).
- Loads: bat (0.9 kg, long lever) greatly raises the right arm's moment of inertia about the shoulder vs the bottle (1 kg, compact). Following Pontzer's arm-weight result, expect a reduced/phase-shifted swing on the bat side; following Collins, reduced arm counter-rotation should be compensated by more thorax counter-rotation. Because the two loads are similar in mass and only ~1.5% BW each (for ~60–65 kg), lateral trunk bend should be minimal (Zhang tested 10–20% BW) — at most a degree or two toward the loaded side would be a stylistic choice.
- Practical: carry the bat angled (shoulder or forward-up) so it does not intersect the ground; swing amplitude on that side can be ~50–70% of the free arm (art-directed guess, no data).

### Gaps
- No numeric arm-swing amplitude (degrees) vs speed for walking/running retrieved; Pontzer 2009 full text blocked.
- No study found on arm swing when carrying a long rigid object (bat) or on running with hand-held loads.
- Ottawa thesis numbers (degrees) not extracted.

---

## Q6. Turning: 180° turn biomechanics, head–trunk–pelvis sequencing, sprint change-of-direction

### Takeaway
Turns are initiated top-down: CoM redirection via foot placement/trunk roll and head yaw lead, trunk/pelvis follow, feet last; the head leads the trajectory by up to ~25°. Two turn strategies depend on which foot is in front: spin turn (pivot on the inside foot) and step turn (wider base, more stable). A sprint 180° change of direction is dominated by braking: penultimate-step braking plus a long final contact (~0.42–0.52 s), with average speeds over the task falling to ~3.2–3.4 m/s.

### Cited Findings
**Walking turns**
- Hase & Stein 1999 (cue-triggered rapid turns during comfortable walking): two strategies depending on which leg is in front for braking. Turning right with right foot in front → spin turn around the right foot; turning left with right foot in front → weight shifted to right leg, left hip externally rotated, step onto left leg, keep turning until the right leg steps in the new direction (step turn). Step turn is easier and more stable (much wider base of support); some subjects used it in all phases. Initial deceleration resembles rapid stopping (distal-to-proximal activation: soleus → biceps femoris → erector spinae, an "ankle strategy"); swing-foot placement and trunk-rotating muscle activity occur within one step after the cue; gluteus medius pelvis elevation may help trunk rotation; timing tied to opposite foot strike. — [Hase & Stein 1999, J Neurophysiol 81:2914, DOI](https://doi.org/10.1152/jn.1999.81.6.2914)
- Akram, Frank & Chenouri 2010 (healthy older adults; 45° and 90° turns at three speeds): spin turns preferred when walking slower or faster than natural; step turns preferred only for 90° turns at fast speed; spin turns less stable and costlier. — [Akram et al. 2010, Gait Posture, DOI](https://doi.org/10.1016/j.gaitpost.2009.08.238)
- Patla, Adkin & Ballard 1999 (direction changes cued at walk start or one stride before): the CNS moves the CoM toward the new direction by foot placement and trunk roll ("piking" about the hip in the frontal plane), preferring foot placement when planning is early; CoM control precedes all other changes, then head reorientation, then the rest of the body. — [Patla et al. 1999, Exp Brain Res 129:629, DOI](https://doi.org/10.1007/s002210050932)
- Hollands, Sorensen & Patla 2001 (30°/60° cued turns at mid-path): head starts turning before the rest of the body; CoM translation via contralateral foot placement before the turn step plus a hip strategy; immobilising the head gave earlier trunk yaw, later and smaller trunk roll. — [Hollands et al. 2001, Exp Brain Res, DOI](https://doi.org/10.1007/s002210100811)
- Hollands, Ziavra & Bronstein 2004 (n = 5, whole-body on-the-spot turns to 45/90/135°): consistent onset sequence eye → head → upper body → feet; feet kinematics correlate with eye-in-space. — [Hollands et al. 2004, Exp Brain Res, DOI](https://doi.org/10.1007/s00221-003-1718-8)
- Imai, Moore, Raphan & Cohen 2001 (n = 5): sharp turns on 50 cm radius over two steps, 200 cm radius in 5–7 steps; peak centripetal acceleration ~0.4 g tilting the gravito-inertial vector ~21°, anticipated by head roll of up to 8°; head yaw anticipates the lateral trajectory change by up to 25°; the trunk did not anticipate; gaze leads in saccades, more when turning faster. — [Imai et al. 2001, Exp Brain Res 136:1, DOI](https://doi.org/10.1007/s002210000533)
- 180° turns in healthy adults (small gait-lab study; 16 younger 21–39 y, 15 older 40–83 y): median 2 steps and ~1.5 s, covering ~55% of body height. Weak evidence (small, protocol-specific). — [Southampton eprint (SS-180)](https://eprints.soton.ac.uk/18058)

**Sprint/sport 180° changes of direction**
- Dos'Santos, Thomas, Comfort & Jones 2018 review: COD demands are angle- and velocity-dependent; "angle–velocity trade-off" — faster approaches compromise execution of the intended turn, moderated by physical capacity; reviewed studies cover 30–180° at ~3–7 m/s approach. — [Dos'Santos et al. 2018, Sports Med 48:2235, DOI](https://doi.org/10.1007/s40279-018-0968-3)
- From the same review (full text): final-foot-contact ground contact time in pre-planned 180° turns 0.44 ± 0.07 s (male soccer), 0.42–0.47 s (female basketball), 0.517 ± 0.082 s (female soccer, approach 4.03 ± 0.2 m/s), 0.46 ± 0.10 s (male team sport); faster 180° performance associated with greater penultimate-contact horizontal braking force, which also lowers knee loading; Schreurs et al. 2017: average speeds 4.7/3.8/3.5/3.4 m/s (male) and 4.2/3.6/3.3/3.2 m/s (female) for 45/90/135/180°; sharp cuts (≥60°) need deceleration over several steps before the plant; in female soccer, faster 180° performance was inversely associated with approach velocity (r = −0.484), stronger players reduced velocity more over the penultimate contact. — [Dos'Santos et al. 2018 full text, PMC6132493](https://pmc.ncbi.nlm.nih.gov/articles/PMC6132493/)
- Jones, Herrington & Graham-Smith 2016 — 22 female soccer players (1.68 m, 58.9 kg), cutting and 180° pivoting on the right leg: penultimate contact has greater knee flexion and greater peak horizontal GRF (but lower average horizontal GRF) than final contact; penultimate braking relates to lower knee abduction moments at final contact. — [Jones et al. 2016, J Electromyogr Kinesiol, DOI](https://doi.org/10.1016/j.jelekin.2016.05.006)
- Follow-up by the same group (45°/90°/180°): as COD angle increases, velocity decreases and ground contact times increase, vertical GRF decreases. — [search summary of Dos'Santos et al. 2021, J Sports Sci](https://e-space.mmu.ac.uk/628171)
- 505 test (5 m approach + 180° turn + 5 m): elite female players often under ~2.50 s, males under ~2.20 s — NON-peer-reviewed calculator site, weak. — [Topend Sports 505](https://www.topendsports.com/testing/tests/505.htm)

### Inferences
- 180° reversal pipeline for the generator (2D side view, 3D skeleton):
  1. Frame 0 (input reversal): head/eyes yaw toward new direction first (lead up to ~25° ahead of the body path; Imai), CoM/pelvis lowered and trunk leaned back against travel (braking posture; Q7).
  2. Penultimate step: a braking step with more knee flexion, foot placed ahead of the CoM (Jones 2016).
  3. Plant/final step: long contact (~0.4–0.5 s in real athletes) during which the pelvis yaws ~180° about the planted foot; choose spin vs step turn by phase (Hase & Stein): if the foot that is currently forward is on the inside of the turn → spin on it; otherwise → step turn (wider base, looks more controlled).
  4. Re-acceleration with forward lean.
  Sequence order head → thorax → pelvis → feet (Hollands 2004; Patla 1999), offsets of a few frames each.
- The platformer allows instant reversal; real athletes take ~0.5–1 s. Compress: e.g., penultimate braking pose + a ~0.15–0.25 s pivot contact, while root velocity is already reversed — the stance foot stays world-locked and the body "slingshots" around it; Johansen's point that people step in the new direction before fully facing it legitimises stepping backward-relative-to-facing for a few frames.
- Turn strategy at sprint: approaching at 9.5 m/s is beyond the ~4 m/s approach speeds studied; real athletes would self-regulate speed down before a 180° (angle–velocity trade-off). For believability, show at least one braking step (heel-first, flexed knee, trunk upright/backward) before the pivot, even if the root decelerates instantly.

### Gaps
- No primary data on head–trunk–pelvis timing (ms) specifically for 180° turns while running.
- No primary data on time/steps for a 180° turn at sprint speed; 505 norms only from a non-peer-reviewed site.
- Dos'Santos review section on trunk lean/rotation during 180° turns not reached (only first 100k characters read).

---

## Q7. Starts and stops: lean vs acceleration, braking, gait initiation/termination

### Takeaway
Forward lean is the mechanical prerequisite for propulsion: the GRF direction in acceleration correlates r = 0.93 with body lean at toe-off, so lean ≈ atan(a/g) is a defensible kinematic rule. Steady-state walking is reached within the first step; maximal sprint acceleration progresses through ~3 sections in which a deep forward lean rises to upright. Stopping uses increased braking on the leading leg plus reduced push-off on the trailing leg, decided within a short window of the gait cycle.

### Cited Findings
- Kugler & Janshen 2010 — 28 male + 13 female PE students, submaximal and maximal accelerations: higher accelerations came from lower but more forward-oriented forces; orientation of the max force vector correlated with forward body lean at toe-off (r = 0.93, p ≤ 0.001); all subjects showed similar propulsive forces at equal body positions; faster subjects used a more posterior foot plant or longer contact to achieve greater lean. — [Kugler & Janshen 2010, J Biomech 43:343, DOI](https://doi.org/10.1016/j.jbiomech.2009.07.041)
- Nagahara et al. 2014 — 12 male sprinters, 60 m sprint, 60 cameras: two transitions divide acceleration into initial, middle, final sections; at the first transition (expected between steps 3 and 7) the foot starts landing in front of the CG, the support knee starts to flex and the increase in step frequency stops (support-time decrease suspended); at the second transition body-posture changes (head, trunk, CG height) end; at the first step sprinters have a "deeply hanging" forward-leaning trunk that becomes upright; step length and flight time keep increasing while support time decreases through acceleration. — [Nagahara et al. 2014, Biol Open 3:689, DOI](https://doi.org/10.1242/bio.20148284)
- Brenière & Do 1986 — 5 subjects, slow/normal/fast, 105 trials: by the end of the first step CoG progression velocity equals steady-state gait velocity; time to reach steady state from upright posture is constant (depends only on body segment parameters); first-step frequency equals steady-state frequency. — [Brenière & Do 1986, J Biomech, DOI](https://doi.org/10.1016/0021-9290(86)90120-x)
- Jaeger & Vanitchatchavan 1992: two stopping mechanisms — increased braking force and decreased push-off; there is a short interval in the gait cycle in which the decision to take an additional step is made. — [Jaeger & Vanitchatchavan 1992, J Biomech, DOI](https://doi.org/10.1016/0021-9290(92)90080-k)
- Hase & Stein 1999: deceleration at the start of a turn is similar to rapid stopping (ankle strategy, distal-to-proximal activation). — [Hase & Stein 1999](https://doi.org/10.1152/jn.1999.81.6.2914)
- Sparrow & Tirosh 2005 review of gait termination (planned vs unplanned stops, ageing). — [Sparrow & Tirosh 2005, Gait Posture, DOI](https://doi.org/10.1016/j.gaitpost.2004.11.005)

### Inferences
- Lean rule: θ_lean = clamp(atan(â/g), −θ_back, +θ_fwd), where â is a *low-pass filtered* (perceived) acceleration of the root, not the raw controller value: raw 104 m/s² would give 84°. Use a filter time constant of ~0.15–0.3 s and clamp forward lean to roughly 35–45° (sprint-start "deep hanging posture") and backward (braking) lean to ~15–25° (art-direction guesses; no numbers retrieved). Optionally scale by speed: large lean only at low speed (accelerating from rest), decaying as v approaches top speed — mirrors Nagahara's upright posture by the end of acceleration.
- Foot placement during acceleration: plant feet behind/under the CoM (posterior plant, Kugler & Janshen); after "transition 1" plant in front of the CoM (Nagahara). During braking, plant well in front of the CoM with flexed knee (Jones 2016 penultimate step).
- Start from idle: one full-size step reaches steady state (Brenière) — so a start can be one anticipatory weight shift + first step at target cadence; no multi-step ramp needed for walking. For sprint starts, ramp stride length over ~3–7 steps while cadence saturates early.
- Stop: when speed command drops to 0, choose to stop on the next foot strike if the current phase is before the "decision window", otherwise take one more (shorter) step (Jaeger & Vanitchatchavan); plant with braking pose; bring trailing foot alongside.

### Gaps
- No numeric trunk angles (degrees) per step in sprint acceleration retrieved (Nagahara 2014 figures not parsed).
- No numeric max human horizontal acceleration retrieved; no running-stop (from sprint) step count/time data.
- No data on decision-window timing (% gait cycle) for stopping.

---

## Q8. Swing foot trajectory (toe clearance, heel/toe roll) and how procedural systems generate it

### Takeaway
Real swing trajectories are precise: minimum toe clearance ~1.3 cm at mid-swing where the toe moves fastest, heel arrives with ~0 vertical and ~0.87 m/s horizontal velocity (walking). Procedural systems layer a progression curve, a terrain-aware lift arc, and stylistic lift/sideways offsets, and model heel/toe roll via keytimes (foot-lift, foot-off, foot-strike, foot-land) with a minimum roll duration.

### Cited Findings
- Winter 1992 — 11 young adults × 10 trials: minimum toe clearance 1.29 cm with ~4 mm variability; heel-contact velocity vertically negligible and 0.87 m/s horizontally; six joints with tiny changes (±0.86–3.3°) could each account for toe-clearance variability; swing-phase hamstrings are the only group able to alter heel-contact velocity before contact. — [Winter 1992, Phys Ther 72:45, DOI](https://doi.org/10.1093/ptj/72.1.45)
- MTC occurs near mid-swing where toe horizontal speed is near maximum; reported MTC values across studies ~0.85–3.5 cm; toe vertical peaks in early and late swing increase with walking speed. WEAK: these came from search-result snippets of secondary papers; which exact paper each statement belongs to was not verified (candidates listed). — [PMC5375113 (candidate)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5375113); [NASA technical report (candidate)](https://ntrs.nasa.gov/api/citations/20070005108/downloads/20070005108.pdf)
- Johansen 2009: swing generated in five layers (progression easing, path-curve offset, ground-tangent lifting over terrain, lift to supporting foot height, plus original lift/sideways); heel/toe roll via keytimes with minimum roll duration 0.2 of the cycle; footbase alignment chooses heel or toe contact. — [Johansen thesis](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- Bruderlin & Calvert 1989 expose toe clearance during swing as an animator-editable gait refinement and note that pelvic rotation can lower the hip during swing, forcing more hip torque to avoid toe stubbing. — [Bruderlin & Calvert 1989](https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf)
- SIMBICON's simple stepping gaits show only a small amount of swing-foot clearance, noted as a limitation for rough terrain. — [SIMBICON PDF](https://www.cs.ubc.ca/~van/papers/2007-siggraph-simbicon.pdf)
- Sun & Metaxas's ElevInterp handles uneven terrain via elevation-angle interpolation. — [Sun & Metaxas 2001](https://history.siggraph.org/?p=116919)

### Inferences
- Swing generator per foot: horizontal progress s(t) = ease(t_swing) (slow-fast-slow, max speed near mid-swing); vertical = max(terrain profile under the path + clearance, stylistic lift curve). Walking stylistic lift: bimodal (heel lift early, toe-peak late) with low ~1–3 cm clearance at mid-swing; running: much higher heel recovery (heel toward buttock at sprint) — amplitude scales with speed. Ensure ~zero vertical velocity at touchdown (Winter) to avoid "stomping".
- Heel/toe roll: map Johansen's keytimes to phase fractions derived from duty factor: e.g., in walking, heel-strike → foot-flat in ~first 10–15% of stance, heel-off at ~60–70% of stance, toe-off at end; in running/sprinting use forefoot contact (no heel-first) with roll only at take-off. Minimum roll time ~0.2 of the cycle per Johansen may be too long at sprint (cycle 0.46 s) — scale with contact time instead.
- Foot locking on uneven terrain: Johansen's heel+toe raycasts per predicted footprint and hip height from the min of per-leg "max reachable" heights is directly applicable; in 2D side-view, raycast at heel and toe x positions along the ground spline.

### Gaps
- No peak foot height (cm) vs speed retrieved for walking or running from primary sources.
- No primary data on heel/toe roll timing percentages retrieved in this session (Perry's gait phase percentages not verified).
