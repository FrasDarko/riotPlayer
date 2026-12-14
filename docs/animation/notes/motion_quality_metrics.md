# Measuring motion quality, fluidity and expressiveness: metrics and automated checks

Scope: objective measures that can run as automated checks on the procedural player animation (175 cm female, 3D skeleton projected to a 2D side view; idle, walk, run, sprint, turns, jumps, landings, saltos, wall jumps, cartwheels, one-handed bat swing, throw). The user's success criteria are "quality of motion, fluidity and expressiveness".

Tags: **[V]** read in this session (full text, or the abstract where marked "abstract"); **[S]** secondary (search-engine summary, citing paper, thesis summary, or an earlier note in this folder); **[R]** recalled, not verified this session; **[D]** our own derivation or computation (formula, unit conversion, synthetic test), not a reported value.

Data conventions used below: sample the motion at a fixed step (the existing `motion.selfTest` uses 120 Hz; also check at the game's 60 Hz). Measure in **3D world space** from FK (`r.points` heel/ball/tip, `r.by.<bone>`, `r.comBody`) for physical consistency, and on the **projected 2D positions** for anything perceptual (what the player sees; sliding in depth is invisible in a side view). Derivatives by central differences; procedural output is noise-free, so no filtering is needed except where a reference value was computed on filtered data (noted).

---

## 1. Smoothness / fluidity

### 1.1 Minimum-jerk reference (Flash & Hogan 1985)
- Point-to-point hand paths minimise integrated squared jerk; normalised position x(τ) = x0 + (xf − x0)(10τ³ − 15τ⁴ + 6τ⁵), τ = t/T [R]. Speed profile is a symmetric bell; peak/mean speed = 15/8 = 1.875 [D] (a review quotes "about 1.87" [S]). — Flash & Hogan, *J Neurosci* 5(7):1688–1703, 1985 [S].
- Use: (a) a synthetic anchor for the metrics below; (b) a template for point-to-point limb moves (reach for wall, hand plant in a cartwheel, bat recovery). Not a model for ballistic strikes, which end at high speed (Neff & Fiume, see `expressiveness_secondary.md` [S]).

### 1.2 Dimensionless jerk and log dimensionless jerk (Hogan & Sternad 2009)
- Jerk measures with dimensions vary "counter-intuitively" with smoothness; a dimensionless measure fixes this [S]. Two normalisations [S]:
  - amplitude: DJ_A = (T⁵/A²)·∫ x‴(t)² dt
  - peak speed: DJ = (T³/v_peak²)·∫ (d²v/dt²)² dt, with v = speed and T = segment duration.
- LDLJ = −ln|DJ| (Balasubramanian et al. 2015 [V]); the authors' reference code uses the peak-speed form `scale = T^3 / v_peak^2` [V]. Higher (less negative) = smoother.
- Reference values:
  - Point-to-point reaching: LDLJ "around −6" (Balasubramanian 2015, citing their earlier work) [V].
  - Minimum-jerk profile: LDLJ = −ln(720/1.875²) = **−5.32** analytically; amplitude form ln 720 = 6.58 [D].
- Sensitivities found with a synthetic test (pure-Python script, min-jerk profiles) [D]:
  - Sampling bias: a 0.15 s min-jerk move gives LDLJ −5.04 at 120 Hz and −4.78 at 60 Hz (analytic −5.32). **Compute LDLJ at ≥ 120 Hz and only compare values computed at the same rate.**
  - Very sensitive to pops: one sample raised by 20 % of peak speed in a 1 s reach drops LDLJ from −5.28 to −12.9 (120 Hz). That makes LDLJ a good **pop detector** and a poor overall fluidity score.
- Noise: LDLJ "can be severely distort[ed]" even at SNR = 100 (Balasubramanian 2015 [V]). Irrelevant for deterministic procedural output, relevant if comparing against mocap.

### 1.3 Spectral arc length, SPARC (Balasubramanian et al. 2012, 2015)
- Definition [V]: V̂(ω) = |V(ω)|/|V(0)| (Fourier magnitude of the speed profile, normalised); SPARC = −∫₀^ωc √((1/ωc)² + (dV̂/dω)²) dω, with ωc = min(ωc_max, the frequency beyond which V̂ stays below the threshold V̄).
- Parameters: reference code defaults `padlevel=4, fc=10.0 Hz, amp_th=0.05` [V]; the 2015 paper's example figure uses V̄ = 0.05 and ωc_max = 20 Hz [V].
- Reference values:
  - Reaching: SPARC "around −1.6" [V].
  - Minimum-jerk profile: **−1.40** [D]. This agrees with the monalysa documentation example output of −1.406 [V].
  - Two overlapping min-jerk submovements of duration T, by onset separation [D]:

    | Onset separation | SPARC | LDLJ | Speed peaks |
    |---|---|---|---|
    | 0.3 T | −1.41 | −5.51 | 1 |
    | 0.5 T | −1.62 | −6.41 | 1 |
    | 0.7 T | −1.89 | −7.52 | 2 |

    Healthy reaching (−1.6 / −6) therefore sits at roughly "two half-overlapping submovements" [D].
- Properties that matter for us:
  - SPARC is robust to noise ("relatively immune up to SNR = 10" [V]) and the authors recommend it over LDLJ [V].
  - The other side of that robustness: **SPARC did not change at all (−1.40 → −1.40) for the single-sample 20 % spike above** [D]. It measures fluidity (intermittency, submovements); it does not detect pops.
  - For moves shorter than about 0.2 s, fc = 10 Hz truncates the spectrum: a 0.15 s min-jerk move gives −1.35 instead of −1.40 [D]. **Use fc = 20 Hz for fast segments** (bat forward swing, throw acceleration, take-off push).
- Rhythmic motion (gait, idle sway) [V]: smoothness over a whole rhythmic signal "is not valid", because the value depends on the number of cycles. Segment at meaningful events, score each segment, then combine with a weighted average. The combined value must equal λ when all segments score λ, must not depend on segment order, and must lie between the worst and best segment.
- Signal choice:
  - Position data: use speed for SPARC and jerk for LDLJ [V].
  - Never apply SPARC or LDLJ-V to acceleration (Melendez-Calderon, Shirota & Balasubramanian 2021) [S].
  - SPARC works unchanged on angular-velocity (gyroscope) signals [S], so it can be applied to joint angular speed as well as to end-effector speed.

### 1.4 Number of speed peaks
- Hogan & Sternad vary the number of speed peaks n as their test of intermittency [S]. A raw local-maximum count is fragile: noise and sampling add peaks. If used, count only peaks with prominence above a set fraction of v_peak (e.g. 10 %) [D], and use it as a readable secondary indicator next to SPARC.

### 1.5 Reference values for walking
- Trunk-acceleration SPARC in a 50 m walk with a turn: controls −5.17 ± 0.79, Parkinson's −6.11 ± 0.74 (Beck et al. 2018, *J NeuroEng Rehabil*) [S]. These values used acceleration and a grid-searched cutoff, so they are **not transferable** to joint or end-effector speed.
- No normative SPARC or LDLJ values for joint or end-effector trajectories in walking or running were found (see Gaps).

### 1.6 What separates "natural" from "jerky"
No published cutoff exists for whole-body or character animation. Defensible thresholds come from three sources:
1. **Synthetic anchors** [D]: min-jerk = −1.40 / −5.32; reaching ≈ −1.6 / −6 [V]; two clearly separated submovements ≈ −1.9 / −7.5.
2. **Mocap baselines** of the same action, processed by the identical pipeline (same segmentation, rate and fc).
3. **Regression** against the last accepted build.

---

## 2. Artefact metrics

### 2.1 Foot skating / sliding (and hand skating in cartwheels and wall contacts)
- **Definition.** Footskate is a foot that moves while it should be planted. Kovar et al. 2002 remove it with root adjustment, analytic leg IK and slight limb stretch [S: `kinematics_ik.md`].
- **Metrics used in learning papers:**
  - GMD (Karunratanakul et al., ICCV 2023): "Foot skating ratio … proportion of frames in which either foot skids more than a certain distance (2.5 cm)" while foot height < 5 cm [V].
  - NVIDIA Kimodo benchmark docs (not peer-reviewed): contact when the toe is < 0.05 m on the current and next frame; skating when toe speed > 0.2 m/s [V].
  - PhysDiff (Yuan et al., ICCV 2023): mean horizontal displacement of foot joints that contact the ground in two adjacent frames, in mm. No contact threshold is given [V].
- **Perception.** Viewers perceive "very low levels of footsliding (<21 mm in most conditions)" (Pražák, Hoyet & O'Sullivan, SCA 2011) [S, abstract via search]. That is about 1.2 % of body height [D]. Corrected animations were always preferred, and limb lengthening was preferred to IK plus smoothing [S].
- **Feature-distance metrics miss it.** Fréchet Motion Distance does not track foot-skating intensity (Maiorca, Yoon & Dutoit, IMX 2023) [V]. Measure foot skating explicitly.
- **Our case.** The procedural system knows its contacts, so measure the declared contact point's drift directly. The existing test already bounds it at 0.2 cm (`motion.selfTest`).

### 2.2 Ground penetration and floating
- PhysDiff measures the lowest vertex below the ground (penetration) or above it (floating), with a 5 mm tolerance "to account for geometry approximation" [V]. The existing test allows 0.3 cm sole penetration.
- Add a float check: a declared contact must be within 5 mm of the surface [D, using the PhysDiff tolerance].

### 2.3 Joint limits and joint-speed envelopes
- **Limits.** The rig already clamps to female ROM (Soucie et al. 2011; `SOURCES.md` [S]). The check is that no stage after clamping (IK, springs, inertialization, squash) pushes a joint past its limit. No perceptual threshold for limit violations was found.
- **Everyday-motion envelopes** (Ren 2006 PhD thesis, CMU-CS-06-175, Table 4.2 [V]):
  - Data: 4 h of CMU mocap (locomotion 42 %, of which 5 % jumping, 3 % running, 33 % walking), Euler XYZ components, central differences after a 5-frame low-pass at 120 Hz.
  - 1st/99th-percentile bounds per component, grouped by body region (the mapping of IDs to regions is our reading of the table [D]):

    | Region | Angular velocity (rad/s) | Angular acceleration (rad/s²) |
    |---|---|---|
    | Torso | ≈ ±1.0 | ≈ ±16 |
    | Head/neck | ≈ ±1.3 | ≈ ±14.5 |
    | Arms | ≈ ±4.5 | ≈ ±53 |
    | Legs | ≈ ±5.8 | ≈ ±81 |

  - Absolute maxima reach about 30 rad/s and 520 rad/s² in the limbs.
  - Use these for idle and walk only.
- **Athletic peaks** (already in this folder) serve as plausibility caps for the athletic actions [S]:
  - Batting: pelvis ≈ 700, trunk ≈ 850–940 deg/s.
  - Throwing: shoulder internal rotation 7000–9000, elbow extension ≈ 2250 deg/s.
  - Back-salto take-off: ankle 821, hip 715, trunk 931 deg/s.
  - Sources: `striking_throwing.md`, `aerial_landing.md`.

### 2.4 Segment-length changes (IK stretch, squash and stretch)
- "Length changes of 3% can be perceived when the relevant links are given full attention", but "changes of over 20% can go unnoticed when attention is not focused in this way" (Harrison, Rensink & van de Panne, TOG 23(3), 2004) [V, abstract].
- For the attended bat arm and the landing legs, keep any stretch ≤ 3 %. Larger stretch is only tolerable on unattended parts, and only briefly [D].

### 2.5 Discontinuities and pops at transitions
- **Bad transitions are hard to catch with local measures.** In Ren et al.'s naturalness study, "bad transitions" were the hardest class for the statistical models (except SLDS). During a bad transition "the velocities change due to blending in a way that is locally smooth, but is inconsistent with the dynamics of the initial and final motion" (Ren 2006 thesis, same experiments as Ren et al. TOG 2005) [V].
  - So pops need two detectors: (a) a local spike detector, using LDLJ or a jerk outlier test, which catches hard pops; (b) dynamic-consistency checks (2.6, 2.7), which catch smooth-but-wrong blends.
- **Blend length:**
  - The just-noticeable difference for motion-blend length is "between 7 and 8 frames" (Wang & Bodenheimer, SCA 2004, as summarised in Jörg 2011) [S]; the frame rate was not seen.
  - Earlier systems used 1–2 s (Lee et al. 2002) and 2 s (Arikan & Forsyth 2002), as cited by Wang & Bodenheimer [S].
  - Holden calls about 0.2 s a normal blend [S: `expressiveness_secondary.md`].

### 2.6 Ballistic consistency in flight (jumps, saltos, wall jumps, airborne cartwheel phases)
- **Reitsma & Pollard 2003** (TOG 22(3):537–542) [V]:
  - Setup: mocap jumps with errors added over 0.1 s; 12 participants in study 1.
  - Added accelerations were easier to detect than decelerations (mean ratings 2.6 vs 4.1).
  - Low gravity was easier to detect than high gravity (2.7 vs 4.7).
  - Horizontal errors were easier to detect than vertical ones (2.8 vs 3.9).
  - Thresholds for sensitivity d′ ≤ 0.25 (example: 10 % false-alarm rate, 15 % hit rate):

    | Error | Threshold |
    |---|---|
    | Horizontal Δv over 0.1 s | [−0.13, +0.10] m/s |
    | Vertical Δv over 0.1 s (after removing gravity) | [−0.32, +0.22] m/s |
    | Effective gravity | −12.7 < g_eff < −9.0 m/s² |

  - The original jumps started at about 2 m/s vertical and 1.5 m/s horizontal.
  - Proposed metric: v_h,err(t) = v_h(t+0.1 s) − v_h(t) and v_v,err(t) = v_v(t+0.1 s) − v_v(t) + g·0.1 s, checked against the thresholds (combined form: Σ(err/threshold)² < 1). Effective gravity g_eff = (v_v(t_f) − v_v(t_i))/(t_f − t_i).
- **Reitsma, Andrews & Pollard 2008** (CGF 27(2)) [V]:
  - Gravity changes were easier to detect on a human figure than on a ball.
  - Velocity errors were not.
  - Showing preparatory motion before the flight mattered.
- **Our case [D].** Game gravity is not 9.8 m/s² (`aerial_landing.md`: 2200 u/s²), so absolute values do not transfer. Use relative bands, assuming Weber-like scaling (unvalidated):
  - horizontal CoM Δv over 0.1 s within [−8.7 %, +6.7 %] of take-off horizontal speed;
  - vertical residual within [−16 %, +11 %] of take-off vertical speed;
  - g_eff / g_game within [0.92, 1.30].
- **What to measure.** Measure the whole-body CoM (`r.comBody`, de Leva masses), not the root. The root follows physics exactly; errors come from pose changes that move the CoM relative to the root (tuck, leg swing).

### 2.7 Angular momentum in flight
- In free flight, whole-body angular momentum about the CoM is constant, so a tuck must speed up rotation and opening must slow it. This is physics; no perceptual threshold for humans was found.
- Check that L = Σ(Iᵢωᵢ + mᵢ rᵢ × vᵢ), computed with de Leva inertias, stays constant within a tolerance tuned from baseline [D].

### 2.8 Contact events: bat hits, throw release, landings
- **Object collisions** [V]:
  - O'Sullivan et al. 2003 (TOG 22(3):527–536): a collision-response delay of about "60msec" was accepted on average. Viewers preferred increases in post-collision velocity over decreases, and expansion of the post-collision angle over contraction.
  - O'Sullivan & Dingliana 2001: 0 / 100 / 300 ms delays had a highly significant effect, and longer delays were less believable.
- **Character interactions.** Pushing reactions "off by more than 150 ms were accepted less than half the time"; over-reactions were more acceptable than under-reactions (Hoyet, McDonnell & O'Sullivan, SIGGRAPH 2012) [V, abstract paraphrase].
- **Throw release** (Vicovaro, Hoyet, Burigana & O'Sullivan, ACM TAP 2014) [V]:
  - Ball release speed edited with the thrower's motion unchanged; 50 % acceptance thresholds:

    | Throw | Speed decrease | Speed increase | JND |
    |---|---|---|---|
    | Overarm | −25.8 % | +47.9 % | ≈ 9–12 % |
    | Underarm | −14.0 % | +48.0 % | ≈ 6–10 % |

  - Shortened underarm throws looked least natural.
  - Editing the thrower as well (time-warping) did not significantly help.
  - **[D]:** with the projectile speed fixed by gameplay, the ratio of projectile speed to hand speed at release should stay in [0.74, 1.48] (overarm) or [0.86, 1.48] (underarm).

---

## 3. General findings on perceiving errors in human motion
- **Rendering matters.** Viewers saw motion variations better on a polygonal model than on a stick figure (Hodgins, O'Brien & Tumblin, IEEE TVCG 4(4), 1998) [S]. Our rendered body is the sensitive case.
- **Pose update rate.** 16–40 poses per second were needed for perceived smoothness, depending on speed, cycle rate, motion complexity and group size (McDonnell, Newell & O'Sullivan, SCA 2007, via Jörg 2011) [S]. Any subsystem updated below 40 Hz (IK, springs, ponytail) is a risk.
- **Timing between parts.** Desynchronising fingers from body by "as little as 0.1s can be detected", depending on the motion (Jörg 2011 thesis; Jörg, Hodgins & O'Sullivan 2010) [V]. This is a bound for offsets between parts and between action and effect.
- **Automatic naturalness score** (Ren et al., TOG 24(3), 2005; Ren 2006 thesis) [V]:
  - Model: an ensemble of 26 likelihood models (MoG/HMM/SLDS) over joint, limb and whole-body groups of joint angles and velocities, trained on natural mocap only.
  - Score: s = min_i (s_i − μ_i)/σ_i, with s_i = log P(D|θ_i)/T.
  - Accuracy (ROC AUC): ensemble HMM 0.91, ensemble SLDS 0.90, ensemble MoG 0.88, single full-body models 0.78–0.87; humans 0.97.
  - It also localises unnatural joints.
  - It needs a large mocap corpus and would flag deliberately stylised platformer moves. It is an optional offline diagnostic, not a gate [D].

---

## 4. Expressiveness

### 4.1 Exaggeration evidence
- **Spatial exaggeration.** Exaggerating tennis serves away from the grand average made style categorisation more accurate as exaggeration grew (Pollick, Fidopiastis & Braden, *Perception* 30(3), 2001) [S, abstract].
- **Temporal exaggeration.** Exaggerating segment-timing differences (space unchanged) improved recognition of individuals from point-light arm movements (Hill & Pollick, *Psych Sci* 11(3), 2000) [S, abstract]. The exaggeration levels used were not obtained.
- **Facial motion, a proxy only.**
  - Damping by 20 % and exaggerating by 25 %: magnitude was "positively related to ratings of emotional intensity but negatively related to ratings of naturalness" (Hyde, Carter, Kiesler & Hodgins, SAP 2014) [V].
  - ±20 % changed likeability; realistic characters benefited from more motion, cartoon characters from less (Hyde et al., FG 2013) [S].
- **Balance.** Exaggerating one element in an otherwise lifelike scene "will stick out" (Lasseter 1987) [S: `expressiveness_secondary.md`].
- **Implication [D].** Exaggeration trades expressiveness against naturalness, and no full-body threshold is published. Treat amplitude gain as a tuned style parameter. Test that (a) expressive measures rise monotonically with the gain and (b) the artefact checks of section 2 stay green.

### 4.2 Laban Effort as measurable descriptors
- **EMOTE.** Effort (Space, Weight, Time, Flow) and Shape applied to underlying movements (Chi, Costa, Zhao & Badler, SIGGRAPH 2000) [S].
- **Common computational mappings** [S]:
  - Weight: (max) weighted segment kinetic energy.
  - Time: acceleration (suddenness).
  - Space: path directness, or head/trunk orientation.
  - Flow: jerk.
  - Sources: Kim, Neff & Lee 2021, citing prior work; eNTERFACE 2015 proceedings; review by Larboulette & Gibet, MOCO 2015, not read.
  - Samadani et al. report agreement with a certified movement analyst for Weight (81 %) and Time (77 %) [S].
- **Perception.** Perceptual consistency of intended Effort qualities (Kim, Neff & Lee, ACM TAP 2021, DOI 10.1145/3473041) [V]: sudden 82 %, sustained 69 %, bound 66 %, indirect 64 %, strong 62 %, free 61 %, direct 52 %, light 41 %.
  - Timing contrast is the most reliably read expressive channel; lightness is the least.
- **Fluidity as a quality.** Piana et al. (Univ. Genoa) derive a jerk-based fluidity index validated against observer ratings of dancers [V]; the venue was not confirmed.

### 4.3 Anticipation, follow-through, sequencing: operational definitions [D unless tagged]
- **Anticipation (counter-movement).**
  - Definition: displacement opposite to the main action before its onset. Examples: CoM dip before take-off, bat backswing angle, arm cock before a throw.
  - Measures: its amplitude relative to the main action and its duration.
  - Support: preparatory motion changes how ballistic motion is judged (Reitsma 2008) [V]; anticipation lets an action "be much faster without losing" the audience (Lasseter) [S].
- **Follow-through and overshoot.** Angular travel of distal parts after the goal event (contact, release, landing), and the peak overshoot fraction of spring-driven parts. Natural single overshoot ≈ 2–10 % (ζ 0.6–0.8) and cartoony ≥ 16 % (ζ ≤ 0.5) are derived values [S: `expressiveness_secondary.md`, itself D].
- **Proximal-to-distal sequence** (swing, throw, take-off). Segment peak angular speeds occur in proximal-to-distal order with distally increasing magnitude (Putnam, *J Biomech* 26 Suppl 1, 1993) [S, abstract]. Not all skills fit the pattern, notably upper-arm internal rotation [S].
- **Succession and overlap.** Child joints lag parents. Measure the cross-correlation lag of angular velocity per hierarchy level. Lasseter's loose parts sit 1–2 frames apart at film rate [S]; Neff & Fiume use 0.2–0.3 s per level for slow gestures [S].

---

## 5. Responsiveness

- **Motor-visual delay detection** (Raaen, Eg & Griwodz, "Can gamers detect cloud delay?", NetGames 2014) [V]:
  - Task: a button press, then a simple visual response.
  - Median threshold: delays "more likely than not to go undetected below 51-90 ms".
  - Most sensitive participants: 26–40 ms.
  - A follow-up reports a median of 39 ms [S].
- **Online-game latency tolerance** (Claypool & Claypool 2006, WPI-TR-06-13 / CACM) [V]:
  - Thresholds: first-person avatar 100 ms; third-person avatar 500 ms; omnipresent 1000 ms.
  - Higher precision and tighter deadlines shift tolerance lower.
  - These figures are about network latency and performance, not the onset of animation.
- **Platformer character delays** [S, abstracts]:
  - In a 3D platformer, constant delays up to 300 ms did not affect five gameplay measures, but adding jitter to 200 ms was noticed more often, hurt improvement and success, and lowered perceived motion quality (Normoyle, Guerrero & Jörg, SAP 2014).
  - Slow responsiveness lowers enjoyment even when players are unaware of it (Jörg, Normoyle & Safonova, SAP 2012).
  - Full texts were not accessible.
- **Transition speed.** Core-body inertialization half-lives of 10–30 ms put 95 % of the new silhouette in place within about 35–100 ms [S: `expressiveness_secondary.md`, D].
- **What to measure [D]:**
  - Input-to-motion latency: from the input frame to the first frame where the projected pose responds in the commanded direction (CoM or any end effector moves ≥ 0.5 % of body height, a tunable criterion).
  - Its spread across all gait phases and states.
  - Time until 95 % of the target pose is reached.

---

## 6. Proposed automated checks

Kinds:
- **H** = hard fail.
- **W** = warning; threshold is a starting point to tune.
- **R** = regression against a stored baseline of the last accepted build.

All checks run at 120 Hz, with selected ones repeated at 60 Hz, over scripted scenarios: constant speeds, accelerate and stop, walk→run→sprint, 180° turns, jump at each gait phase, landings from several heights, salto, wall jump, cartwheel, bat swing standing and running, throw.

| # | Metric | Where / when | Threshold | Kind | Source |
|---|---|---|---|---|---|
| F1 | SPARC of speed (fc 10 Hz; 20 Hz if segment < 0.3 s; amp_th 0.05; pad 4) | Hand + bat tip per swing phase (backswing, forward swing, follow-through); throwing hand per phase; reaching or planting hand (wall, cartwheel) | ≥ −1.8 (W); no drop > 0.1 vs baseline (R) | W/R | Balasubramanian 2012/2015 [V]; anchors [D] |
| F2 | SPARC per stride, weighted average | Swing-foot speed and CoM speed per stride; joint angular speed of hip/knee per stride | No drop > 0.1 vs baseline | R | Balasubramanian 2015 segmentation rule [V] |
| F3 | Pop detector: LDLJ per segment and max jerk | All joints, end effectors, bat tip; 0.25 s windows centred on every state switch vs steady-state windows | Window LDLJ not more than 1.0 below the median steady-state LDLJ of that joint; max \|jerk\| at a switch ≤ 2× steady-state 99th percentile | W | LDLJ spike sensitivity [D]; Ren (bad transitions) [V] |
| F4 | Speed-peak count (prominence ≥ 10 % v_peak) | Same segments as F1 | 1 per discrete phase | W | Hogan & Sternad [S]; [D] |
| F5 | Pose update rate | Every visible subsystem (IK, springs, ponytail, props) | Updated every rendered frame; never < 40 Hz | H | McDonnell 2007 [S] |
| A1 | Contact-point drift (3D and projected 2D) | Declared foot contacts (heel/ball/tip pivots); hand contacts in cartwheel and wall jump | ≤ 0.2 cm per contact (existing); report GMD-style skate ratio (skid > 2.5 cm while < 5 cm) for comparability | H | Pražák 2011 < 21 mm [S]; GMD [V] |
| A2 | Penetration / float | Soles, hands, bat vs ground and walls | Penetration ≤ 0.3 cm (existing); declared contact ≤ 0.5 cm above surface | H | PhysDiff 5 mm [V] |
| A3 | Joint limits after full pipeline | All DOFs, after IK + springs + inertialization | 0 frames > limit + 1° | H | Soucie 2011 limits [S]; [D] |
| A4 | Joint speed and acceleration envelopes | Idle, walk: per Euler component, 99th percentile | Within Ren's everyday 99th percentiles (torso ±1.0 rad/s / ±16 rad/s², arms ±4.5 / ±53, legs ±5.8 / ±81) | W | Ren 2006 Table 4.2 [V] |
| A5 | Peak angular velocity caps | Pelvis, trunk, shoulder, elbow, hip, knee, ankle in swing, throw, take-off | ≤ documented athletic peaks (e.g. pelvis ≈ 700, trunk ≈ 940, shoulder IR ≤ 9000 deg/s) | W | `striking_throwing.md`, `aerial_landing.md` [S] |
| A6 | Segment length | All rendered segments, 3D | ≤ 1 % change (rigid rig should be 0); IK stretch on attended limbs ≤ 3 % | H/W | Harrison 2004 [V] |
| A7 | Ballistic CoM | Whole-body CoM over each airborne interval | Horizontal Δv over 0.1 s ∈ [−8.7 %, +6.7 %] of take-off v_x; vertical residual ∈ [−16 %, +11 %] of take-off v_y; g_eff/g_game ∈ [0.92, 1.30] | W | Reitsma & Pollard 2003 [V], scaled [D] |
| A8 | Angular momentum about CoM | Airborne intervals (salto, wall jump, cartwheel flight) | Constant within a baseline-tuned tolerance | W/R | Physics [D] |
| A9 | Release-speed consistency | Throw: projectile speed / hand speed at release | Overarm [0.74, 1.48]; underarm [0.86, 1.48] | W | Vicovaro 2014 [V], ratio [D] |
| A10 | Contact-to-effect delay | Bat contact → hit response / projectile launch; landing → landing reaction | ≤ 1 frame target; never > 60 ms (60 ms = average 50 % acceptance, used as a hard cap [D]) | H | O'Sullivan 2003 [V]; Hoyet 2012 150 ms [V] |
| A11 | Part desynchronisation | Offset between a commanded event and the related part (hand release vs projectile, foot strike vs dust/sound, head vs body) | < 0.1 s | W | Jörg 2011 [V] |
| R1 | Input-to-motion latency | Every input in every state and gait phase; projected pose | Root/physics same frame; first visible pose response ≤ 2 frames (33 ms), always < 40 ms | H | Raaen 2014 [V]; [D] |
| R2 | Latency spread | Same input across all phases | max − min ≤ 1 frame | W | Normoyle 2014 (jitter) [S] |
| R3 | Transition time | State switches: land, attack start, turn, stop | 95 % of new pelvis/trunk pose ≤ 100 ms; blend windows ≤ 0.2 s | W | `expressiveness_secondary.md` [S]; Holden [S] |
| E1 | Anticipation present | Bat swing (backswing), throw (arm cock), non-reactive jumps (CoM dip), landings (pre-extension) | Counter-movement amplitude > 0 and ≥ baseline | R | Reitsma 2008 [V]; Lasseter [S] |
| E2 | Follow-through / overshoot | After contact, release, landing: distal travel; spring-part peak overshoot | Travel > 0; overshoot within design band (≈ 2–10 % natural) | R/W | `expressiveness_secondary.md` [S/D] |
| E3 | Proximal-to-distal sequence | Swing, throw, take-off: times and sizes of peak angular speeds | Peaks ordered pelvis → trunk → arm → hand/bat; magnitudes increase distally | W | Putnam 1993 [S]; notes [S] |
| E4 | Succession lag | Spine → shoulder → elbow → wrist → prop; ponytail chain | Cross-correlation lag ≥ 0 per level (child lags) | W | Neff & Fiume [S]; Lasseter [S] |
| E5 | Timing contrast | Strike phases vs wind-up and recovery | Ratio of peak to mean speed (strike) and phase-duration ratios stay ≥ baseline; forward swing ≈ 0.18–0.22 s | R | Kim, Neff & Lee 2021 (Time read best) [V]; `striking_throwing.md` [S/D] |
| E6 | Expressive signature | Per motion: max kinetic energy (Weight), mean \|a\| (Time), path directness (Space), mean \|jerk\| (Flow) | Logged; distinct motions stay distinct; rises monotonically with the style gain | R | Laban mappings [S] |

---

## 7. Gaps
- **No natural-vs-jerky cutoff** for SPARC or LDLJ in character animation, gait, run, jump or striking was found. The reaching references (−1.6 / −6) and synthetic anchors are the only numbers; F1 and F2 thresholds are derived.
- **Not read in full (abstract or secondary only):**
  - Pražák 2011: exact per-condition footsliding thresholds.
  - McDonnell 2007: per-condition update rates.
  - Wang & Bodenheimer 2004/2008: blend JND frame rate and optimal lengths.
  - Jörg 2012 and Normoyle 2014: delay levels and noticing rates.
  - Normoyle & Jörg 2014 (MIG): responsiveness–naturalness trade-offs; content unknown.
  - Hodgins 1998: sensitivity values.
  - Larboulette & Gibet 2015: Laban formulas.
  - Kwon & Lee: exaggeration user studies.
  - Pollick 2001 and Hill & Pollick 2000: exaggeration levels.
  - McDonnell crowd papers: not retrieved; low relevance for one character.
- **Reitsma's thresholds** come from real-scale jumps (about 2 m/s vertical) seen from one fixed camera. Scaling them to platformer gravity and speeds is an assumption.
- **No perceptual thresholds** were found for: angular-momentum errors in human flight, joint-limit violations, body-part interpenetration, or pops at a given blend length.
- **No full-body exaggeration threshold** was found. The only numbers are facial (+25 % exaggeration lowers naturalness).
- **Latency evidence** comes from simple visual stimuli (Raaen) and network latency (Claypool). No study isolates animation-onset latency in a 2D side-view platformer.
- **Ren's everyday envelopes** come from Euler components of a mostly everyday corpus (3 % running, 5 % jumping). They do not apply to sprint, salto or strikes.

## Sources
- Balasubramanian, Melendez-Calderon, Roby-Brami & Burdet 2015, J NeuroEng Rehabil 12:112, doi 10.1186/s12984-015-0090-9 — [Europe PMC full text](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC4674971/fullTextXML) [V]
- Balasubramanian, Melendez-Calderon & Burdet 2012, IEEE TBME 59(8):2126–2136 [S]; reference code — [GitHub siva82kb/SPARC](https://github.com/siva82kb/SPARC/blob/master/scripts/smoothness.py) [V]; [monalysa docs](https://monalysa.readthedocs.io/en/latest/smoothness.html) [V]
- Hogan & Sternad 2009, J Motor Behavior 41(6):529–534, doi 10.3200/35-09-004-RC — [PMC3470860](https://pmc.ncbi.nlm.nih.gov/articles/PMC3470860) [S]
- Melendez-Calderon, Shirota & Balasubramanian 2021, Front Bioeng Biotechnol, doi 10.3389/fbioe.2020.558771 [S]; Beck et al. 2018, J NeuroEng Rehabil, doi 10.1186/s12984-018-0398-3 [S]
- Flash & Hogan 1985, J Neurosci 5(7):1688–1703 [S]
- Reitsma & Pollard 2003, TOG 22(3):537–542 — [PDF](http://www.cs.cmu.edu/~psar/research/metrics/metricsS2003.pdf) [V]; Reitsma, Andrews & Pollard 2008, CGF 27(2) — [PDF](https://www.cs.cmu.edu/~psar/papers/eg08.pdf) [V]
- Harrison, Rensink & van de Panne 2004, TOG 23(3):569–573 — [SIGGRAPH archive](https://history.siggraph.org/?p=116137) [V, abstract]
- O'Sullivan, Dingliana, Giang & Kaiser 2003, TOG 22(3):527–536 — [PDF](https://gv2.scss.tcd.ie/cosulliv/Pubs/fidelity.pdf) [V]; O'Sullivan & Dingliana 2001, TOG 20(2):151–168 — [PDF](https://gv2.scss.tcd.ie/cosulliv/Pubs/acmcollisions.pdf) [V]
- Hodgins, O'Brien & Tumblin 1998, IEEE TVCG 4(4):307–316 [S]
- Ren, Patrick, Efros, Hodgins & Rehg 2005, TOG 24(3):1090–1097 [S]; Ren 2006 PhD thesis CMU-CS-06-175 — [PDF](https://www.csd.cmu.edu/sites/default/files/phd-thesis/CMU-CS-06-175.pdf) [V]
- Pražák, Hoyet & O'Sullivan 2011, SCA, doi 10.2312/SCA/SCA11/287-294 — [EG DL](https://diglib.eg.org/handle/10.2312/SCA.SCA11.287-294) [S]
- Karunratanakul et al. 2023 (GMD), ICCV — [ar5iv](https://ar5iv.labs.arxiv.org/html/2305.12577) [V]; Yuan et al. 2023 (PhysDiff), ICCV — [ar5iv](https://ar5iv.labs.arxiv.org/html/2212.02500) [V]; NVIDIA Kimodo metrics — [docs](https://research.nvidia.com/labs/sil/projects/kimodo/docs/benchmark/metrics.html) [V]; Maiorca, Yoon & Dutoit 2023, IMX — [PDF](https://orbi.umons.ac.be/bitstream/20.500.12907/46735/1/imx23-56_access.pdf) [V]
- Vicovaro, Hoyet, Burigana & O'Sullivan 2014, ACM TAP — [PDF](https://studios.disneyresearch.com/wp-content/uploads/2019/03/Perceptual-Evaluation-of-Motion-Editing-for-Realistic-Throwing-Animations-Paper.pdf) [V]
- Hoyet, McDonnell & O'Sullivan 2012, "Push it real", TOG 31(4) — [SIGGRAPH archive](https://history.siggraph.org/?p=110569) [V, abstract]
- McDonnell, Newell & O'Sullivan 2007, SCA 259–270 [S]; Wang & Bodenheimer 2004, SCA 337–346 [S]; Jörg 2011 PhD thesis (TCD) — [PDF](https://www.cs.cmu.edu/~joergs/docs/Joerg11_Dissertation.pdf) [V]
- Raaen, Eg & Griwodz 2014, NetGames — [PDF](https://cms.simula.no/sites/default/files/publications/files/paper_5.pdf) [V]; Claypool & Claypool 2006 — [WPI-TR-06-13](https://ftp.cs.wpi.edu/pub/techreports/pdf/06-13.pdf) [V]
- Normoyle, Guerrero & Jörg 2014, SAP 117–124, doi 10.1145/2628257.2628263 [S]; Jörg, Normoyle & Safonova 2012, SAP 33–38, doi 10.1145/2338676.2338683 [S]
- Hyde, Carter, Kiesler & Hodgins 2014, SAP — [PDF](https://www.cs.cmu.edu/~jdtam/Documents/Hyde-SAP2014-AssessingNaturalnessAndEmotionalIntensity.pdf) [V]; Hyde et al. 2013, IEEE FG [S]
- Pollick, Fidopiastis & Braden 2001, Perception 30(3):323–338 (PMID 11374203) [S]; Hill & Pollick 2000, Psych Sci 11(3):223–228 (PMID 11273407) [S]
- Kim, Neff & Lee 2021, ACM TAP, doi 10.1145/3473041 — [PDF](https://www.cs.ucdavis.edu/~neff/papers/TAP__The_perceptual_consistency_and_association_of_the_LMA_Effort_Elements.pdf) [V]; Chi, Costa, Zhao & Badler 2000, SIGGRAPH [S]; Larboulette & Gibet 2015, MOCO, doi 10.1145/2790994.2790998 [S]; Piana et al., fluidity — [PDF](https://zenodo.org/records/1245686/files/Movement%20Fluidity%20Analysis%20Based%20on%20Performance%20and%20Perception.pdf) [V]
- Putnam 1993, J Biomech 26 Suppl 1:125–135 (PMID 8505347) [S]
