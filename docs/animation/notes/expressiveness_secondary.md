# Expressiveness and secondary motion in procedural character animation: animation principles, motion filters, springs and dynamics, responsiveness

Scope: citation-backed techniques and parameters for a fast, expressive, procedurally animated 2D side-view platformer character. Skeleton and motion are computed in 3D and projected to 2D. The character holds a bat in one hand and a bottle in the other and may have a ponytail. Pipeline: control/physics → procedural target pose → per-joint dynamics (springs) → displayed pose.

Evidence labels used below: **[PR]** = peer-reviewed paper (full text read in this session unless noted); **[PR-abstract]** = peer-reviewed, but only the abstract or bibliographic record was seen; **[SEC]** = secondary source (GDC talk, blog, engine docs); **[WEAK]** = unsourced rule of thumb or a claim that could not be verified.

---

## Q1. How are the classical animation principles (anticipation, squash & stretch, follow-through/overlap, arcs, timing, exaggeration, secondary action, staging) operationalised in procedural or real-time systems?

### Takeaway
Lasseter (1987) and Neff & Fiume (2002, 2003) turn the principles into concrete operators:
- **Timing:** the number of in-between frames sets the meaning of a move. 0–3 in-betweens read as impacts, twitches or dodges.
- **Succession (overlap):** joint start times are offset down the hierarchy by a fixed step per level.
- **Tension:** joint stiffness and damping control lag and overshoot.
- **Amplitude and extent:** pose deltas are scaled relative to an average or reference pose.
- **Arcs:** the path is separated from the timing curve, so fast moves don't flatten into straight lines.
- **Squash & stretch:** objects are scaled while volume is preserved.
- **Secondary action:** it must stay subordinate to the primary action.

A 50–120 ms transition sits at the "violent/impact/twitch" end of the classical timing chart. Snappy moves therefore need strong held poses, overshoot and overlap to read as intentional rather than twitchy.

### Cited Findings
**Lasseter 1987 [PR]** — J. Lasseter, "Principles of traditional animation applied to 3D computer animation", *Computer Graphics* (SIGGRAPH '87) 21(4):35–44, DOI 10.1145/37401.37407. The DOI comes from the NPR bibliography and was not resolved in this session. — [PDF](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf); [bib record](https://isgwww.cs.uni-magdeburg.de/~stefans/npr/entry-Lasseter-1987-PTA.html)
- **Timing chart** (quoted from Thomas & Johnston): two extreme head poses with N in-betweens. NO in-betweens = "hit by a tremendous force… head nearly snapped off"; ONE = "hit by a brick, rolling pin, frying pan"; TWO = "a nervous tic, a muscle spasm, an uncontrollable twitch"; THREE = "dodging a brick"; FOUR = "giving a crisp order"; FIVE = "more friendly"; SIX–TEN = progressively more leisurely (… TEN = "stretches a sore muscle"). — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Timing defines weight:** "A heavy body is slower to accelerate and decelerate than a light one". The effect of weight "depend[s] entirely on the spacing of the poses and not on the poses themselves." — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Readability vs speed:** "The faster the movement, the more important it is to make sure the audience can follow what is happening." — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Anticipation trades against speed:** "The amount of anticipation used considerably affects the speed of the action which follows it. If the audience expects something to happen, then it can be much faster without losing them." Anticipation is also "the anatomical provision for an action": "A foot must be pulled back before it can be swung forward to kick a ball." — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Follow-through and overlap:**
  - "Actions very rarely come to a sudden and complete stop, but are generally carried past their termination point."
  - "the actions of the parts are not simultaneous: some part must initiate the move… This is called the lead. In walking, the action starts with the hips."
  - Different materials get different follow-through rates. Wally B.'s light antennae "dragged behind just slightly"; the steel-like stinger "dragged behind the action more"; the heavy, flexible feet "always followed far behind the main action with a lot of squash and stretch."
  - The feet "zipped off, one after the other, about one or two frames apart" — this is overlapping action.
  - — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Squash & stretch:** "no matter how squashed or stretched out… the volume [stays the same]". In 3D: "When scaling up in Z, the object should be scaled down in X and Y to keep the volume the same", with the stretch direction aligned to the path of action. — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Arcs:** when one spline drives both path and timing, "when the action is fast, the arc flattens out: the faster the action, the flatter the arc… Straight inbetweens can completely kill the essence of an action." The path spline "should be separate from the spline that defines the timing". — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Exaggeration** means developing the "essence" of an idea, not arbitrary distortion. It must be balanced: "If just one thing is exaggerated in an otherwise lifelike scene, it will stick out and seem unrealistic." — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Secondary action** "results directly from another action" (Luxo Jr.'s cord rippling from the hop). It "is always kept subordinate to the primary action. If it conflicts, becomes more interesting, or dominates in any way, it is either the wrong choice or is staged improperly." — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Staging in silhouette:** Disney staged actions in silhouette for clarity; all of Luxo Jr.'s action "was animated with silhouette in mind", staged to the side. — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)

**Neff & Fiume 2003 [PR]** — M. Neff & E. Fiume, "Aesthetic edits for character animation", SCA 2003, pp. 239–244 (EG DL id 10.2312/SCA03/239-244). — [PDF](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Without succession:** when all parts reach a pose at the same time, "as commonly happens in physical and kinematic control solutions, the result will have a very robotic appearance." — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Forward vs reverse succession:** forward successions "start at the hip and move out to the limbs"; reverse successions run from the extremities inward. "Most motions have at least a slight forward succession". The paper cites Disney's observation that "almost all actions start with the hips". Reverse successions carry negative associations ("falsity, insincerity or evil"). — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Succession algorithm:** two parameters, normal/reverse direction and a time offset t. A normal succession "would not modify the first joint in the spine, it would offset the next joint by t, the following joint by 2t etc.", and it traces all branches in parallel. In the bow example the offset was **0.2 s for the first transition and 0.3 s for the second**, which "gives the movements a remarkable sense of flow". — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Amplitude edit:** takes a positive float a (1 = no change, >1 = increase). By default it computes the inter-pose average and multiplies the deltas by a. It can instead work relative to a reference pose. "Bold and excited gestures often have large amplitude." — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Extent edit:** sets how far from the body an action occurs (near/mid/far). Near reads as nervous or shy; far uses space "as far from the body as possible". — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Dynamics as a final pass:** dynamic simulation is used "analogous to a final rendering pass", adding "pendular limb motion, force transference between joints, smoothing, and envelope shaping caused by tension changes." — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)

**Neff & Fiume 2002 [PR]** — "Modeling tension and relaxation for computer animation", SCA 2002, pp. 81–88. — [PDF](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Antagonistic actuator:** each DOF has two opposing angular springs with fixed set points placed past the joint limits, plus a damper. Tension (stiffness) is taken as "the sum of the two spring gains"; the equilibrium angle is set by the ratio of the gains. The equation glyphs did not survive PDF extraction. The standard reading is τ = k_L(θ_L − θ) + k_H(θ_H − θ) − k_d·θ̇, and that form is a reconstruction, not a quotation. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Low vs high gain:** at low gain the limb first lags the kinematic curve and then "slightly overshoots the desired position. This overshoot is often visually desirable." High gain "precisely tracks the kinematic transition function" and tends to look stiff. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Damping:** it reduces overshoot but "also creates some lag"; if it is too low on fast moves, "ringing can occur". The rule of thumb: "**damping values that are approximately one tenth of gain values work well**". These are torque-controller units on a simulated body with real inertia, so it is not a dimensionless damping ratio. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Relaxed vs tense characters:** a relaxed character produces arm swing, wrist flicks, collar-bone motion from force transference, and a post-movement sway "at the end of the movement". The paper contrasts a precise police officer with a loose, flamboyant character. Bracing (raising tension) in anticipation of an impact mutes the reaction to a shove. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Motion shape:** motions "can be exaggerated by either recoiling backwards before starting the forward path of the motion or overshooting the end position". Shape is authored with a cubic Hermite transition function on [0,1]. Striking motions "maintain a high velocity near the end", while gentle ones ease in. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)

**Neff & Fiume 2005 [PR-abstract]** — "AER: Aesthetic exploration and refinement for expressive character animation", SCA 2005 (EG id 10.2312/SCA/SCA05/161-170; a search snippet also gives ACM DOI 10.1145/1073368.1073391). It extends the 2003 edits into a framework for rapid exploration and detailed refinement. Full details are in Neff's 2005 PhD thesis. — [PDF](https://www.cs.ucdavis.edu/~neff/papers/aerElectronic.pdf); [thesis](https://www.cs.ucdavis.edu/~neff/papers/thesisDoubleSided.pdf)

**Chi, Costa, Zhao & Badler 2000 [PR-abstract]** — "The EMOTE model for effort and shape", SIGGRAPH 2000, pp. 173–182, DOI 10.1145/344779.352172. It applies Laban Effort (Space, Weight, Time, Flow) and Shape qualities to separately defined underlying movements (key poses and times) and cites Kochanek–Bartels splines. — [SIGGRAPH history](https://history.siggraph.org/?p=118266)

### Inferences
- **Timing arithmetic** (inference from Lasseter's chart, assuming 24 fps "on ones"): N in-betweens = N+1 frame intervals.
  - 0 → ≈42 ms, 1 → ≈83 ms, 2 → ≈125 ms, 3 → ≈167 ms, 4 → ≈208 ms.
  - The requested 50–120 ms transitions therefore fall in the "tremendous force / brick / twitch" band. Animated "on twos" the durations double; the paper does not say which is meant.
  - Practical consequence: fast transitions read as intentional, not twitchy, only if they are framed by (a) a clearly held, strong key pose after the move, (b) overshoot/follow-through, and (c) overlap of loose parts. That is the classic "fast move, long hold" pattern.
- **Succession offsets** map directly to per-level offsets in a procedural rig. Neff's 0.2–0.3 s per level is for slow, gestural acting. For a snappy platformer, Lasseter's "one or two frames apart" (≈42–83 ms at 24 fps, or about 1–3 frames at 60 Hz ≈ 17–50 ms) is the better-matched scale.
- **Arcs with springs:** springs on joint angles (quaternions) preserve arcs, because the end effectors move on circles. Springs on Cartesian IK targets (hand, bat tip) produce straight-line in-betweens, which Lasseter warns flatten fast actions. Run the dynamics layer in joint-rotation space, or add explicit arc offsets when it must run in Cartesian space.
- **Neff's tension principle** maps onto a per-joint stiffness schedule:
  - Raise stiffness (short spring half-life) on the core and on the attacking limb during committed actions ("tense": precise, snappy).
  - Lower it on the non-attacking arm, wrists, head and props during recovery ("relaxed": sway, overshoot).
  - The bottle arm can be relaxed while the bat arm is tense, which gives contrast within one pose.
- **Staging:** in a side-view projection, strong poses should keep the bat, the bottle and the free limbs outside the torso silhouette at key frames (Lasseter's silhouette staging). The 3D→2D projection makes this checkable automatically, for example as projected overlap area per limb.

### Gaps
- Thomas & Johnston, *The Illusion of Life*, was not consulted directly; its content here is cited only through Lasseter (who quotes it) and Neff & Fiume.
- The EMOTE Effort-to-parameter mapping (how Time/Weight/Flow set anticipation, overshoot, inflection time, path curvature and Kochanek–Bartels tension/continuity/bias) could not be verified. The PDF URL redirects (cis.upenn.edu → normbadler.com), and the Penn repository returned 403. Treat any specific EMOTE equations from memory as unverified.
- Neff & Fiume 2003 does not report numeric amplitude factors a used in examples, beyond the definition.

---

## Q2. Which motion filters and operators add expressiveness (exaggeration, cartoon filters, retiming, successions), and which are usable causally in real time?

### Takeaway
Wang et al. (2006) give a one-parameter filter: subtract a Gaussian-smoothed second derivative, which is equivalent to convolving with an inverted Laplacian-of-Gaussian. Its ringing yields anticipation and follow-through, and time-shifting it per vertex yields squash & stretch. It used amplitude A = 3 on mocap DOFs, with σ adapted to the dominant frequency. The filter is non-causal, though, because the anticipation lobe needs future samples. In a control-first game, anticipation must therefore be authored into the procedural generator, and only the follow-through half can be produced causally by springs. Other operators fit the same layered architecture:
- Motion warping (Witkin & Popović 1995)
- Frequency-band gains (Bruderlin & Williams 1995; Unuma et al. 1995)
- Staggered poses / extrema timing (Coleman et al. 2008)
- Rubber-like stretching via sub-joints (Kwon & Lee 2007/2008/2012)
- Velocity- or collision-driven squash & stretch (Chenney et al. 2002)
- Line-of-motion deformation (Noble & Tang 2006)

### Cited Findings
**Wang, Drucker, Agrawala & Cohen 2006, "The cartoon animation filter" [PR]** — *ACM TOG* 25(3) (SIGGRAPH 2006), DOI 10.1145/1141911.1142010. — [PDF](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf); [DOI](https://www.doi.org/10.1145/1141911.1142010)

Some Greek symbols were lost in PDF text extraction; the forms below are reconstructed from the surviving text.
- **Definition:** the filter "subtracts a smoothed (and potentially time shifted) version of the motion signal's second derivative from the original motion": x*(t) = x(t) − x″(t) ⊗ A·exp(−((t/σ ± Δt)²)) (Eq. 3). The compact form is convolution with an inverted LoG, x*(t) = x(t) ⊗ (δ − LoG) (Eq. 2). — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Why it produces anticipation:** it behaves like an image unsharp mask. "As with any sharpening filter, it produces a ringing… In our case, the same ringing produces a desired anticipation and follow-through effect." Applied to a ball that starts, moves and stops, the ball first moves slightly backwards and then overshoots the stop because of the "negative lobes… that precede and follow the main positive lobe". — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Parameters:**
  - A (strength) is the only user parameter.
  - σ is set automatically from the dominant visual frequency ω, found with an FFT over a **32-frame moving window** of the velocity signal. σ(t) ∝ 1/ω(t); the extracted text reads "σ(t) = 2[π]/ω(t)".
  - Δt (time shift) is set automatically for squash & stretch.
  - — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Squash & stretch:** each outline vertex p gets a time shift Δt = s_p·σ(t), where s_p = B̃_p · ẍ̂ is the normalised centroid-to-vertex vector dotted with the acceleration direction. Leading vertices anticipate and trailing vertices lag. Area is approximately preserved by scaling perpendicular to the acceleration. — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **On mocap:**
  - The filter is applied independently to each DOF of a 43-DOF skeleton, except root translation parallel to the ground. "In all the examples we set the amplitude of the filter to be 3".
  - Squash & stretch for skeletons: the vertical root motion is filtered and "the whole figure [is scaled] vertically based on the ratio of the filtered height from the floor vs. the unfiltered height."
  - Constraints are kept with the "simplest of inverse kinematics that translates the root node", for example at foot-down.
  - — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Authors' positioning:** "fast enough to be applied in real-time… the amplitude of the filter can be modified in online settings such as games to reflect the character's momentary energy level". It "probably is not satisfactory for hand crafted off-line animation systems". — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Wang et al.'s account of prior signal-processing work:**
  - Unuma, Anjyo & Takeuchi 1995 ("Fourier principles for emotion-based human figure animation", SIGGRAPH 95, pp. 91–96) interpolate and extrapolate between mocap walks (brisk, tired) in the frequency domain.
  - Bruderlin & Williams 1995 ("Motion signal processing", SIGGRAPH 95, pp. 97–104) offer graphic-equalizer gains per frequency band for joint angles. Carefully tuned bands can produce anticipation and follow-through, "the controls are extremely low level and unintuitive", and neither addresses squash & stretch.
  - — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Follow-up (title only):** White, Loken & van de Panne, "Slow in and slow out cartoon animation filter" (SIGGRAPH 2007) exists, but only its title was seen. — [SIGGRAPH history](https://history.siggraph.org/?p=139393) [PR-abstract/WEAK: content not seen]

**Witkin & Popović 1995, "Motion warping" [PR-abstract]** — SIGGRAPH 95, pp. 105–108, DOI 10.1145/218380.218422. Keyframe-like constraints derive a smooth deformation (displacement) of motion curves that "preserves the fine structure of the original motion". — [CMU RI](https://www.ri.cmu.edu/publications/motion-warping)

**Coleman, Bibliowicz, Singh & Gleicher 2008, "Staggered poses" [PR-abstract]** — SCA 2008, pp. 137–146, DOI 10.2312/SCA/SCA08/137-146. The representation explicitly encodes timing differences between coordinated motion extrema, so poses can be edited geometrically while staggered (overlapping) timing is preserved. It finds coordinated extrema and stores residual detail as splines plus displacement maps. — [project page](https://dgp.toronto.edu/~patrick/papers/staggeredPosesSca08/index.html); [PDF](https://research.cs.wisc.edu/graphics/Papers/Gleicher/Mocap/splayedSca08Final.pdf)

**Kwon & Lee [PR-abstract]**
- **2008:** "Exaggerating character motions using sub-joint hierarchy", *Computer Graphics Forum* 27(6):1677–1686, DOI 10.1111/j.1467-8659.2008.01177.x. It mimics rubber-like exaggeration by exaggerating joint trajectories and allowing stretched links. Links are split into sub-links whose joints are placed by Bézier interpolation and a mass-spring simulation, "fast enough to be used in real time". — [EG DL](https://diglib.eg.org/items/ef7405d6-5012-422a-a0af-6ee2f5cf8bfa/full)
- **2007:** "Rubber-like exaggeration for character animation", Pacific Graphics 2007, pp. 18–26.
- **2012:** "The squash-and-stretch stylization for character motions", *IEEE TVCG* 18(3):488–500. It applies spatial exaggeration, then a temporal exaggeration that computes a per-joint time-warping function.
- Correction to the brief: "Rubber-like exaggeration" is the 2007 PG paper, not 2012; the 2012 paper is the TVCG squash-and-stretch one. — [Yonsei CGA](https://cga.yonsei.ac.kr/26fb79e7-b116-8154-ae7c-dd58120075be); [IEEE record](https://www.infona.pl/resource/bwmeta1.element.ieee-art-000006068305)

**Chenney, Pingel, Iverson & Szymanski 2002, "Simulating cartoon style animation" [PR-abstract]** — NPAR 2002, pp. 133–138, DOI 10.1145/508530.508553. Squash-and-stretch deformations for procedurally animated objects are driven by each object's velocity and collision parameters; the demo is a Breakout-style game. — [project page](https://pages.cs.wisc.edu/~schenney/research/npar/cartoon/index.html)

**Noble & Tang 2006, "Automatic expressive deformations for stylizing motion" [PR-abstract]** — GRAPHITE 2006, pp. 57–63, DOI 10.1145/1174429.1174438; journal version in *The Visual Computer* 23(7):523–533 (2007). Each limb's geometry is warped along its own line of motion, with lines of action and lines of motion taken from animation practice; on top of skeletal animation. — [Teesside repository](https://research.tees.ac.uk/en/publications/automatic-expressive-deformations-for-stylizing-motion/)

**Hit-stop / impact freeze [SEC/WEAK]**
- Lin et al. 2022, "What features influence impact feel? A study of impact feedback in action games" (arXiv 2208.06155; venue not verified), built a 19-feature framework from Steam reviews. Hit stop, sound coherence and camera control "may strongly influence" impact feel. It gives no millisecond values. — [arXiv](https://arxiv.org/abs/2208.06155)
- Developer practice (secondary): Sakurai's *Smash Bros.* hit-stop scales freeze length with attack power and a per-move multiplier, and the struck character shakes more than the attacker. — [wikidocs summary (Korean)](https://wikidocs.net/461505)
- An unsourced blog suggests 2–4 frames for light hits, 5–8 medium, 8–12 heavy and 12–20 for the biggest moments. — [gamejuice blog](https://gamejuice.pages.dev/articles/hit-stop-frame-trick) [WEAK]

### Inferences
- **Causality problem:** the LoG kernel is centred, so its anticipation lobe at time t depends on motion at t+σ. Applying Wang's filter to a live, player-driven target signal would add a latency of about σ, often tens to hundreds of ms, which violates "animation never delays control". Real-time options:
  1. Apply only the causal (trailing) half. That gives follow-through/overshoot only, which is essentially what an under-damped spring does.
  2. Author anticipation inside the procedural generator for actions whose start is known, so the anticipation is the action's own start-up phase (for example, the bat wind-up of an attack).
  3. Per Lasseter, when anticipation cannot be shown, compensate with stronger follow-through, overshoot and a held pose.
- **Squash & stretch for an athletic human:** Wang's skeletal recipe (filtered vs unfiltered root height → vertical scale), Chenney's velocity/collision-driven deformation and Lasseter's volume preservation suggest a cheap per-frame vertical scale of the torso/pelvis segment, driven by root vertical velocity or landing impact, with reciprocal horizontal scale. Lasseter's balance rule argues for keeping it small for a realistic 175 cm character.
- **Exaggeration of procedural poses** can be done like Neff's amplitude edit: target = neutral + a·(pose − neutral), with a > 1 at committed key poses. Wang's A plays a similar role and can be tied to "energy level" (e.g., attack charge, landing speed).
- **Hit-stop** is a time operator orthogonal to the springs. Freezing the displayed pose and spring state for a few frames on bat impact, while input buffering continues, is consistent with the secondary evidence. Its durations are not research-validated.

### Gaps
- No peer-reviewed controlled study of optimal hit-stop durations was found.
- Dvorožňák et al. 2018 "ToonSynth" was not verified in this session (venue/DOI unconfirmed). It is example-based appearance synthesis for hand-coloured cartoons and appears tangential to motion dynamics.
- Kim et al. and Coros et al. squash-and-stretch works (e.g., "Deformable objects alive!") were not verified in this session.
- No numeric parameter values were obtained for the Kwon & Lee methods; only abstracts were seen.

---

## Q3. How should springs and simple dynamics generate follow-through and secondary motion (per-joint springs, damping ratio, Verlet/PBD chains for a ponytail, lagging held props)?

### Takeaway
Two tools cover the needs here:
- **Exact (closed-form) damped-spring updates per joint, parameterised by half-life.** They are frame-rate independent and unconditionally stable. Critically damped springs suit snappy, non-oscillating tracking; under-damped ones give overshoot and follow-through.
- **A Verlet/PBD particle chain with distance constraints for the ponytail,** with the root pinned (inverse mass 0) to the head, 1–4 relaxation iterations and mild drag. It is one-way coupled: the character drives it, it never drives the character.

Successions/overlap come either from explicit per-level time offsets (Neff) or from increasing half-life and decreasing damping down the chain (Lasseter's "rate of follow-through" per material).

### Cited Findings
**Damped springs (Holden 2021, "Spring-It-On: The Game Developer's Spring-Roll-Call") [SEC]** — theorangeduck.com, 2021-03-04. The author is Daniel Holden (site owner); the fetched page text did not print his name. — [blog](https://theorangeduck.com/page/spring-roll-call)
- **Notation:** stiffness s, damping d, half-life h, goal g, goal velocity q.
  - Half-life to damping: d = 4·ln2/(h+ε); the factor 4 is called "a bit of a fudge factor". Decay rate y = d/2.
  - s = (2πf)²; damping ratio r = d/(2√s); r = 1 critical, r < 1 under-damped, r > 1 over-damped.
- **Exact critically damped update for step dt** (with c = g + 4q/d):
  - j0 = x−c; j1 = v + j0·y; e = exp(−y·dt)
  - x′ = e·(j0 + j1·dt) + c
  - v′ = e·(v − j1·y·dt)
  - It "returns to the goal as fast as possible without extra oscillation."
- **Under-damped closed form** (w = √(s − d²/4)): x(t) = j·e^(−yt)·cos(wt+p) + c, with amplitude j and phase p computed from the initial state. An over-damped closed form is also given.
- **Timed spring:** steady lag of a spring tracking a moving goal is lag = h/ln2. A "timed spring" moves an intermediate goal at constant velocity so that x reaches x_goal at time t_goal. Useful when a pose must be hit at a specific frame.
- No specific recommended half-life values; only qualitative guidance (longer = smoother, shorter = more responsive).

**Verlet + relaxation (Jakobsen 2001, "Advanced character physics", IO Interactive / GDC 2001) [SEC — industry paper, not peer-reviewed]** — [PDF](https://www.cs.cmu.edu/afs/cs/academic/class/15462-s13/www/lec_slides/Jakobsen.pdf)
- **Verlet step:** x′ = 2x − x* + a·Δt², then x* = x. "By lowering the value 2 to something like 1.99 a small amount of drag can also be introduced".
- **Stick constraint:**
  - Projection: delta = x2−x1; diff = (|delta| − restlength)/|delta|; x1 −= 0.5·delta·diff; x2 += 0.5·delta·diff.
  - Mass-weighted version uses invmass, and "If we want a particle to be immovable, simply set invmass=0".
  - Square-root-free approximation: delta *= r²/(delta·delta + r²) − 0.5.
- **Iterations:**
  - For cloth "only one iteration is necessary".
  - Rigid bodies from particles: "3 or 4 iterations should be enough".
  - In *Hitman* iterations "vary between 1 and 10 with the kind of object simulated".
  - Early termination is fine because Verlet converges over subsequent frames, and incomplete convergence makes bodies slightly non-rigid, "mostly a nice feature".

**Position Based Dynamics (Müller, Heidelberger, Hennix & Ratcliff) [PR]** — VRIPHYS 2006 workshop, DOI 10.2312/PE/vriphys/vriphys06/071-080; journal version in *J. Visual Communication and Image Representation*, 2007, DOI 10.1016/j.jvcir.2007.01.005. The text read was the VRIPHYS version. — [PDF](https://alecjacobson.com/seminar/mueller-et-al-2007.pdf); [JVCIR record](https://www.bohrium.com/paper-details/position-based-dynamics/812012792876892161-2631)
- **Loop:** damp velocities → predict p = x + Δt·v → generate collision constraints → project all constraints `solverIterations` times (Gauss–Seidel) → v = (p − x)/Δt; x = p.
- Overshoot problems of explicit force integration are avoided, and positions can be manipulated directly. That covers pinning a strand root to an animated head.
- **Stiffness correction:** multiplying corrections by k ∈ [0,1] is non-linear in the iteration count n_s. Using k′ = 1 − (1 − k)^(1/n_s) makes the effective stiffness linear in k and independent of n_s. It is "still dependent on the time step", which is not a problem with fixed time steps.
- **Damping:** a velocity-damping scheme with k_damping ∈ [0,1] damps deviations from the rigid-body motion of the point set "without influencing the rigid body modes of the object". For a ponytail, this damps wiggle without damping the gross swing.
- PBD differs from Jakobsen in using explicit velocities, "which makes damping and friction simulation much easier".

**Active/passive coupling (O'Brien, Zordan & Hodgins 2000) [PR-abstract]** — "Combining active and passive simulations for secondary motion", *IEEE CG&A* 20(4):86–96, DOI 10.1109/38.851756. Secondary motion is generated by coupling passive simulations to actively controlled characters. They compare **two-way, one-way and hybrid** coupling and summarise guidelines as a decision tree. — [CMU RI](https://ri.cmu.edu/publications/combining-active-and-passive-simulations-for-secondary-motion); [arXiv repost](https://www.arxiv.org/abs/2303.10551)

**Materials and follow-through (Lasseter 1987) [PR]** — light antennae drag slightly, a heavy stinger drags more, and heavy flexible feet drag far behind with squash & stretch. Secondary action is subordinate to the primary. — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)

**Tension and overshoot (Neff & Fiume 2002) [PR]** — lower stiffness gives start-lag plus end-overshoot ("often visually desirable"); damping about 0.1 × gain in their torque units. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)

### Inferences
These derivations use Holden's closed forms plus standard second-order-system results. They are not reported values from the literature.

- **Critically damped (r = 1) response from rest,** with y = 2·ln2/h (y equals the natural frequency ω_n because s = d²/4):
  - Remaining error = (1 + y·t)·e^(−y·t).
  - 90 % of the way at t ≈ 3.89/y ≈ **2.81·h**; 95 % at t ≈ 4.74/y ≈ **3.42·h**.
  - Steady lag while tracking a moving target: **h/ln2 ≈ 1.44·h**, matching Holden's lag formula.

  | half-life h | t90 | t95 | tracking lag |
  |---|---|---|---|
  | 10 ms | 28 ms | 34 ms | 14 ms |
  | 15 ms | 42 ms | 51 ms | 22 ms |
  | 20 ms | 56 ms | 68 ms | 29 ms |
  | 30 ms | 84 ms | 103 ms | 43 ms |
  | 35 ms | 98 ms | 120 ms | 50 ms |

  So the requested 50–120 ms "snappy" transitions correspond to core-body half-lives of about **15–35 ms** if the spring alone performs the transition. If the generator already produces the timing curve, a shorter half-life of about 5–15 ms should suffice to smooth discontinuities.
- **Under-damped overshoot,** from the standard closed-form solution Holden gives: peak overshoot fraction M = exp(−πζ/√(1−ζ²)).
  - ζ = 0.3 → ≈37 %; 0.4 → ≈25 %; 0.5 → ≈16 %; 0.6 → ≈9.5 %; 0.7 → ≈4.6 %; 0.8 → ≈1.5 %.
  - Damped period T_d = 2π/(ω_n·√(1−ζ²)).
  - Reading: ζ of about 0.6–0.8 gives a "natural" single small overshoot; ζ of about 0.3–0.5 gives a visibly cartoony wobble. **No paper found reports these ζ values for characters; they are a design starting point.**
- **Succession in a spring layer,** two equivalent implementations:
  - (a) Delay buffers: child joint i reads the target from i·Δ seconds ago, as in Neff's offset t per level.
  - (b) Half-life increasing with depth (pelvis < spine < chest < shoulder < elbow < wrist < prop). Each level then adds roughly 1.44·Δh of lag.

  Option (b) is cheaper and never delays the core. Scaled-down offsets of about 1 frame at 60 Hz (17 ms) per level fit Lasseter's "one or two frames apart".
- **Space matters for drag.** For loose parts to lag their parent's motion, their spring must act in a space where the parent's motion is a disturbance: world space or a heading-only frame. A spring on the local rotation relative to the parent inherits the parent's motion instantly and shows no drag. This is a known practical subtlety; no paper found states it explicitly.
- **Held props.** The bat and bottle are rigid, so they cannot bend. Lag and follow-through should come from an extra under-damped spring on the wrist (and optionally the forearm twist) of each hand, with mass-dependent half-life. Following Lasseter's heavier-drags-more example, the bat wrist gets a longer half-life and lower ζ than the bottle wrist. During the bat's committed swing the wrist should be "tense" (short half-life) so the contact pose is precise, then relaxed in recovery (Neff).
- **Ponytail.** A chain of about 4–8 Verlet/PBD particles in 3D, root pinned with invmass = 0 to a head anchor, distance constraints, 1–4 iterations, drag 1.99 (Jakobsen) or PBD k_damping, and a head/shoulder collision (sphere or capsule) as an inequality constraint. Project to 2D after simulation. One-way coupling per O'Brien et al.'s taxonomy, because the ponytail must never perturb gameplay. Keep its amplitude subordinate (Lasseter) by clamping the angular deviation from rest.

### Gaps
- No peer-reviewed source found reports concrete damping ratios, natural frequencies or half-lives for "natural" vs "cartoony" character secondary motion. The values in Inferences are derived, not reported.
- The details of O'Brien et al.'s decision-tree guidelines were not read (abstract only).
- Hahn 1988 and Kenwright (exact paper unspecified in the brief) were not verified in this session.
- No peer-reviewed paper specifically on simplified real-time hair-chain models for game characters was retrieved.

---

## Q4. How do you keep transitions short (≈50–120 ms) without pops while animation never delays control (inertialization, blending, synchronisation)?

### Takeaway
Make physics/control authoritative and treat all smoothing as a visual post-process. Bollo's inertialization (GDC 2018, secondary) handles a transition after the switch: jump to the new target pose immediately, then decay the source–target offset (and its velocity) to zero. Only the new pose has to be evaluated. Holden's spring-based inertialization and dead blending give simple, verified formulas, with about 0.2 s as a "normal" blend. Crossfades are costlier, because both poses must be evaluated, and they delay arrival at the new pose. Synchronisation methods (Ménardais et al. 2004) matter when blending cyclic locomotion.

### Cited Findings
- **Bollo 2018, "Inertialization: High-performance animation transitions in Gears of War", GDC 2018 [SEC].** Motion transitions are handled as a post-process, which avoids evaluating both source and target animations and gives "a significant performance boost". It covers vector and quaternion values. — [GDC Vault](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions)
- **Bollo, "High Performance Animation in Gears of War 4", SIGGRAPH 2017 talk [SEC/lightly reviewed]** — [SIGGRAPH history](https://history.siggraph.org/?p=84136)
- **Spring-based inertialization (Holden 2021) [SEC]** — [blog](https://theorangeduck.com/page/spring-roll-call)
  - At transition: off_x = (src_x + off_x) − dst_x; off_v = (src_v + off_v) − dst_v.
  - Each frame: decay (off_x, off_v) with the exact zero-goal critically damped update (half-life h); output = input + offset.
  - Caveat in Holden's words: a spring "does not provide a fixed blend time and can easily overshoot".
- **Dead blending (Holden, 2023-02-25) [SEC]** — [blog](https://theorangeduck.com/page/dead-blending)
  - Extrapolates the source pose with its last velocity (ext_x += ext_v·dt), with velocity decayed by an exact damper, ext_v *= exp(−ln2·dt/halflife).
  - Cross-fades the extrapolation into the destination: α = smoothstep(t/blendtime); out = lerp(ext, in, α).
  - Only the current pose and its (finite-differenced) velocity are needed at transition.
  - Holden calls about 0.2 s "a normal blend time" and 1 s "unrealistically long".
  - Cons: damps destination detail, can cause foot sliding, and long extrapolations produce wild poses.
- **Unity inertial blending docs [SEC]:** the offset equals the last output minus the new input and is reduced to zero over the blend duration. — [Unity docs](https://docs.unity.com/en-us/engine/7000.0/script-reference/unity/animations/core/inertialblendingcoefficientsdata)
- **Ménardais, Kulpa, Multon & Arnaldi 2004, "Synchronization for dynamic blending of motions" [PR-abstract]** — SCA 2004, pp. 325–335. Real-time synchronisation of blended motions uses each motion's sequence of support phases and per-motion priorities. An algebraic test flags incompatible motions, and the resulting time-warp is smoothed with a cardinal spline. The module was used in the MKM engine. — [EG DL](https://diglib.eg.org/items/f1f05beb-9616-40aa-bbad-ecb69912405f)
- **Wang et al. 2006 [PR]:** their filter "is fast enough to be applied in real-time". This is the authors' claim; no causality discussion was seen. — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Lasseter 1987 [PR]:** an expected action "can be much faster without losing them" (the audience). — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)

### Inferences
- **Recommended layering for "animation never delays control":**
  1. Input → physics/collision state (authoritative, unaffected by animation).
  2. State → procedural target pose. Committed actions carry their own anticipation as start-up; reactive state changes switch targets instantly.
  3. Inertialization offset (spring-decayed or polynomial), applied on discrete target switches such as land, attack start, hit or turn-around.
  4. Per-joint springs for continuous follow-through, succession and secondary motion.
  5. Verlet/PBD chains for the ponytail.
  6. Squash/stretch scale.
  7. 3D→2D projection.

  Because steps 3–6 only change the displayed pose, they cannot delay control. They can only delay how readable the new state is. Keep core-body latency (the half-life of the pelvis/torso inertialization) at about 10–30 ms, so that 95 % of the new silhouette appears within about 35–100 ms (see the Q3 table).
- **Inertialization vs crossfade:** inertialization starts the new pose at full weight immediately and preserves velocity continuity, which suits snappy 50–120 ms transitions. A 0.2 s crossfade would visibly delay strong poses.
- **Overshoot from inertialization:** offset-decay springs can overshoot. For "expressive" transitions a little overshoot of the offset may be welcome, since it reads as follow-through. For foot contacts it must be suppressed (critically damped, or a clamped polynomial).
- **Synchronisation (Ménardais et al.)** is relevant only if run and walk cycles are blended. A purely procedural gait generator can share one phase variable and avoid the problem.

### Gaps
- Bollo's quintic-polynomial inertialization was not verified from the talk or any peer-reviewed source in this session: the offset fitted with a quintic that matches x0, v0 and a0 and reaches zero at t1, with t1 clamped to avoid overshoot. Treat it as commonly reported practice [WEAK in these notes].
- No peer-reviewed analysis of inertialization was found.
- Kovar & Gleicher's blending work (e.g., registration curves, SCA 2003) was not retrieved in this session; only a project-page link surfaced: [registration curves](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/RegistrationCurves).
- No user study was found that quantifies the visual-latency threshold for platformer character transitions.

---

## Q5. Which numeric parameters (damping ratio, frequency, per-level delays, filter strength) do sources report for natural vs cartoony motion?

### Takeaway
Few reported numbers exist:
- Wang et al. used A = 3 with σ adapted over a 32-frame window.
- Neff & Fiume used 0.2–0.3 s succession offsets per joint level (slow gestures) and damping of about 0.1 × gain.
- Lasseter staggered loose parts 1–2 frames apart at film rate and gave a timing chart in which 0–3 in-betweens read as violent or twitchy.
- Jakobsen used 1–10 relaxation iterations, typically 1 for cloth and 3–4 for rigid bodies, with a drag factor of 1.99.
- Holden calls a 0.2 s blend "normal".

No peer-reviewed source reports damping ratios or frequencies that separate "natural" from "cartoony"; those must be derived (Q3) and tuned.

### Cited Findings
- **Cartoon filter:** amplitude **A = 3** for all mocap examples; σ adaptive from the dominant frequency over a **32-frame window**. — [Wang et al. 2006](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Succession offset** per joint level of **0.2 s and 0.3 s** (bowing example); per-level offsets t, 2t, … from the spine outward. — [Neff & Fiume 2003](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf)
- **Antagonistic actuators:** damping ≈ **0.1 × gain** "work[s] well"; lower gain gives desirable overshoot. Gains were calibrated with a 45 N push test per DOF. — [Neff & Fiume 2002](https://www.cs.ucdavis.edu/~neff/papers/relax.pdf)
- **Overlap:** loose parts (feet) zip off "about one or two frames apart" at film frame rate. — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Timing chart:** 0 in-betweens = tremendous force; 1 = brick hit; 2 = twitch; 3 = dodge; 4 = crisp order; up to 10 = stretching a sore muscle. — [Lasseter 1987](https://www.ics.uci.edu/~fowlkes/class/ics162/exercises/lasseter.pdf)
- **Verlet relaxation:** 1 iteration for cloth; 3–4 for rigid particle bodies; 1–10 in *Hitman*; drag via 1.99 instead of 2. — [Jakobsen 2001](https://www.cs.cmu.edu/afs/cs/academic/class/15462-s13/www/lec_slides/Jakobsen.pdf)
- **PBD stiffness** k ∈ [0,1], corrected to k′ = 1 − (1−k)^(1/n_s); damping k_damping ∈ [0,1]. — [Müller et al. 2006/2007](https://alecjacobson.com/seminar/mueller-et-al-2007.pdf)
- **Blend time** ≈ 0.2 s "normal" for dead blending; half-life → damping d = 4·ln2/h; lag = h/ln2. — [Holden, dead blending](https://theorangeduck.com/page/dead-blending); [Holden, springs](https://theorangeduck.com/page/spring-roll-call)
- **Hit-stop:** about 20 ms pause per hit (Nijman 2013, reported second-hand) [SEC]; a 2–20-frame scale by hit weight [WEAK]. — [gamejuice blog](https://gamejuice.pages.dev/articles/hit-stop-frame-trick)

### Inferences
Starting values for the described character at 60 Hz, all to be tuned. Derived, not reported.

| Layer | Half-life h | ζ | Notes |
|---|---|---|---|
| Pelvis/torso target spring | 10–20 ms | 1.0 | 95 % in ≈35–70 ms |
| Head | 20–30 ms | 0.8 | — |
| Free arm (bottle side) | 30–50 ms | 0.6–0.7 | ≈5–10 % overshoot |
| Wrist + bat | 40–60 ms | 0.5–0.6 | — |
| Wrist + bottle | 30–45 ms | 0.6–0.7 | — |
| Inertialization offset | 15–30 ms | 1.0 (critical) | — |

- **Succession offset:** 0–1 frame (0–17 ms) per hierarchy level for snappy actions, up to 2–3 frames for relaxed idles and recoveries.
- **Ponytail:** 5–6 particles, 2–4 iterations, drag 1.99, with angular deviation from rest clamped so it stays secondary.
- **Exaggeration factor** a ≈ 1.1–1.3 on committed key poses.
- **Cartoony vs natural:** use lower ζ (0.3–0.5) and longer half-lives for a cartoony reading, and ζ ≥ 0.7 with shorter half-lives for a natural one. For an athletic human the "natural-but-snappy" end (ζ ≈ 0.6–1.0) is the safer default, with cartoony settings reserved for props, hair and impact moments (Lasseter's balanced-exaggeration rule).

### Gaps
- No peer-reviewed study was found that measures perceived "snappiness" or "expressiveness" as a function of spring half-life or damping ratio.
- No source was found giving per-joint stiffness tables for stylised human characters in real-time games.
- EMOTE's numeric Effort mappings were unavailable (see Q1 Gaps).
