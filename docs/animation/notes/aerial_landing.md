# Aerial motion, acrobatics and landing for a procedurally animated platformer character (jump, salto, cartwheel/aerial, wall jump, landing)

Scope: what animation research and biomechanics say about (a) how ballistic and acrobatic motion is synthesised, (b) how to fit a jump or flip to a given trajectory or airtime, (c) take-off and landing biomechanics, (d) gymnastics and parkour data, and (e) anticipation without input latency. The target is a 175 cm athletic female holding a bat (right hand) and a bottle (left hand), with a 3D skeleton shown in 2D side view. The game physics are 720 u/s take-off, 2200 u/s² gravity and 1 u ≈ 4 cm.

Evidence labels used below:
- **[fetched]**: full text or the full abstract and tables were read in this session.
- **[search-verified]**: the bibliographic facts and claims were confirmed from search result abstracts or snippets, but the full text was not read.
- **[bibliographic, not fetched]**: well-known paper cited from prior knowledge. The DOI or venue is given so it can be checked. Details are not verified this session; treat specifics as unverified.

---

## 1. How animation research synthesises ballistic and acrobatic motion (momentum conservation, rotation about the CoM, tuck to change inertia, timing a rotation to land)

### Takeaway
The robust, real-time-friendly recipe in the literature is the one from Majkowska & Faloutsos (2007):
- In flight, the whole-body CoM follows an exact parabola (a straight line horizontally).
- Angular momentum about the CoM is constant.
- Any edit that rotates the body about the CoM around the L axis, repositions the CoM, or uniformly retimes the motion has a known, closed-form effect on momentum.
- Changing body shape (tuck/pike/layout) changes the rotation rate through I·ω = L. A tuck has about 0.34–0.46 of the layout moment of inertia, so a tucked body spins about 2.2–2.9× faster.

Physics-based controllers (Hodgins et al. 1995; Wooten & Hodgins 2000; Ha, Ye & Liu 2012) control the landing orientation by changing inertia in flight. Optimisation methods (Liu & Popović 2002; Fang & Pollard 2003; Sulejmanpašić & Popović 2005; Al Borno et al. 2013) use the same momentum constraints, but they are offline.

### Cited Findings

**Majkowska & Faloutsos 2007, "Flipping with Physics: Motion Editing for Acrobatics", SCA 2007, pp. 35–44, DOI 10.2312/SCA/SCA07/035-044 [fetched, full text]** — [PDF](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf); [EG DL](https://diglib.eg.org/items/947ff935-ef28-468b-ae1a-06427386572d/full)
- During a flight phase the CoM "follows a line in the x and z dimensions and a parabola in the y (vertical) dimension". They fit COM(t) = [a_x t + b_x, a_y t² + b_y t + c_y, a_z t + b_z] by least squares, solving jointly for segment masses. Mocap skeletons are often scaled, so the effective gravity is estimated: scale s = 2a_y/g. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- Whole-body angular momentum about the CoM: L(t) = Σ [R_i I_i R_iᵀ ω_i + m_i (pos_i − COM) × v_i]. Segment inertias come from constant-density ellipsoids with densities from Dempster (1967). — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- They list three editing operations whose effect on momentum is exact:
  - **Repositioning the CoM** does not change L, because L is computed about the CoM.
  - **Rotating a motion fragment about the axis through the CoM along L** leaves L unchanged.
  - **Uniform retiming by a factor n** scales both p and L by n.
  — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Multi-flip synthesis.** They find a "self-looping" fragment F_B whose first frame, rotated by α about L, matches its last frame. They repeat it r = (2π·num_flips − θ_S − θ_E)/α times, then search again for a frame that joins the landing fragment. Joints are slerp-smoothed over small windows at the seams. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Tuck/layout edit.** When an animator straightens the legs, "their distance from the center of mass increases… the jump rotation must slow down". They restore constant L with non-uniform retiming: next_frame = last_frame + 1/ratio(last_frame), where ratio = |L_modified|/|L_original|. This cut the angular-momentum error from over 50% to 20% or less. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Speed.** Pre-processing takes about 3 s. Run-time generation takes 3.69 ms for a 2-flip jump, 4.60 ms for 3 flips and 5.09 ms for 4 flips (2007 hardware). — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Combining motions.** They joined an aerial cartwheel and a forward flip in one flight by retiming both so that their flight-phase angular momenta matched. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)

**Moment of inertia by body shape: Mikl, "Do some athletes' inertial properties give them a natural advantage when performing pure somersaults?", ISBS Proceedings (pp. 717–720; year probably 2014, inferred from the paper citing Mikl 2013 — verify) [fetched, full text]** — [ISBS / Konstanz OJS](https://ojs.ub.uni-konstanz.de/cpa/article/view/6056/5536)
- Defines relative difficulty r = I_yy(posture)/I_yy(layout). "While holding a posture the athlete is quasi-rigid, so H ≈ I_yy ω." Since H is constant, a lower r gives a proportionally faster spin. — [Mikl, ISBS](https://ojs.ub.uni-konstanz.de/cpa/article/view/6056/5536)
- Median r across 34 current gymnasts/divers and literature datasets:

  | Posture | Median r |
  |---|---|
  | Layout with arms up | 1.16 |
  | Layout, arms lateral | 1.07 |
  | Layout | 1.00 |
  | Arch | 0.96 |
  | "Just layout" | 0.88 |
  | Open pike | 0.70 |
  | Pike | 0.49 |
  | Tuck | 0.46 |
  | Back tuck | 0.41 |
  | Tight pike | 0.41 |
  | Front tuck | 0.41 |
  | Cowboy tuck | 0.35 |
  | Tight tuck | 0.34 |

  — [Mikl, ISBS](https://ojs.ub.uni-konstanz.de/cpa/article/view/6056/5536)
- Between-athlete variation matters. The inter-quartile spread is "~40°" short versus 20° over-rotation in a single pike somersault at the same relative difficulty. Females had a larger r_range than males, i.e. they gain more speed by changing shape. — [Mikl, ISBS](https://ojs.ub.uni-konstanz.de/cpa/article/view/6056/5536)
- A secondary study-aid page gives rough adult-male whole-body values: layout ≈ 14, pike ≈ 7, tuck ≈ 4 kg·m². These are **not** Yeadon's published data and are illustrative only (weak). — [knowt study note](https://knowt.com/note/df2834e1-e080-4860-be69-eb062194c84b/Moment-of-Inertia)

**Physics-based falling and landing: Ha, Ye & Liu 2012, "Falling and Landing Motion Control for Character Animation", ACM TOG 31(6) (SIGGRAPH Asia 2012) [search-verified via project page]** — [project page](https://faculty.cc.gatech.edu/~sha9/projects/ha2012flm/index.html)
- **Airborne phase.** The character "optimizes its moment of inertia to meet the ideal relation between the landing velocity and the angle of attack, under the laws of conservation of momentum."
- **Landing phase.** It is split into impact, rolling and getting-up. Contact forces control linear and angular momentum, "resulting in a rolling motion which distributes impact over multiple body parts".
- **Validation.** Tested over different fall heights, orientations and linear/angular velocities, and compared with real freerunner footage.

— [Ha, Ye & Liu 2012](https://faculty.cc.gatech.edu/~sha9/projects/ha2012flm/index.html)

**Perceptual tolerance to momentum errors (key for games) [fetched, within Majkowska & Faloutsos 2007]**
- 19 naive viewers rated single-flip somersaults with injected errors (−50% to +50% of L; take-off angle changed by 0–40%):
  - A 25% increase in angular momentum, whether smooth or abrupt, "was imperceptible and as likely to be classified physically valid as the original motion".
  - Smooth decreases in L were often rated more correct than the original.
  - A 30% change in take-off angle "was perceived as physically valid as often as the original motion".
  - Abrupt increases of 37–50% were detected.

  — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- The same paper summarises prior perceptual work:
  - Reitsma & Pollard (2003) measured sensitivity to changes in vertical and horizontal acceleration and gravity.
  - O'Sullivan et al. (2003) found people have difficulty noticing angular-momentum errors in simple objects.
  - Safonova & Hodgins (2005) found that interpolation causes large angular-momentum fluctuations, "often unnoticed if the resulting changes in angular velocities are small".

  — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)

**Other animation sources [bibliographic, not fetched — details unverified this session]**
- **Hodgins, Wooten, Brogan & O'Brien 1995, "Animating Human Athletics", SIGGRAPH '95, DOI 10.1145/218380.218414.** Hand-designed state-machine controllers with PD servos for running, bicycling and a gymnastic vault (handspring plus somersault). The somersault is regulated by tucking and then opening. Majkowska & Faloutsos cite it as [HWBO95] for physically simulated somersaults. — [doi.org](https://doi.org/10.1145/218380.218414); citation confirmed in [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Wooten & Hodgins 2000, "Simulating leaping, tumbling, landing and balancing humans", ICRA 2000.** Majkowska & Faloutsos cite it as [WH00] for high dives. Controller details were not retrieved. — cited in [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Liu & Popović 2002, "Synthesis of complex dynamic character motion from simple animations", ACM TOG 21(3) (SIGGRAPH 2002), DOI 10.1145/566654.566596.** Replaces full dynamics with momentum constraints:
  - In flight, the CoM follows a parabola and angular momentum is constant.
  - In ground phases, momentum follows biomechanically motivated profiles.
  - Majkowska & Faloutsos reuse its constraint-based detection of ballistic phases ([LP02]).

  — [doi.org](https://doi.org/10.1145/566654.566596); usage confirmed in [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Fang & Pollard 2003, "Efficient synthesis of physically valid human motion", ACM TOG 22(3), DOI 10.1145/882262.882286.** Uses aggregate (whole-body force/momentum) constraints whose derivatives are cheap to compute, so physically valid optimisation runs much faster. — [doi.org](https://doi.org/10.1145/882262.882286)
- **Liu, Hertzmann & Popović 2005, "Learning physics-based motion style with nonlinear inverse optimization", ACM TOG 24(3), DOI 10.1145/1073204.1073314.** Majkowska & Faloutsos borrow its ellipsoid inertia model ([LHP05]). — [doi.org](https://doi.org/10.1145/1073204.1073314)
- **Al Borno, de Lasa & Hertzmann 2013, "Trajectory optimization for full-body movements with complex contacts", IEEE TVCG 19(8), DOI 10.1109/TVCG.2012.325.** Offline shooting-based optimisation of full-body skills with rich contacts. — [doi.org](https://doi.org/10.1109/TVCG.2012.325)
- **Peng, Abbeel, Levine & van de Panne 2018, "DeepMimic", ACM TOG 37(4), DOI 10.1145/3197517.3201311.** RL imitation of mocap clips, including backflips, front flips, side flips and cartwheels, on simulated humanoids. It shows these skills are dynamically feasible for a simulated human, but it is not a real-time procedural recipe. — [doi.org](https://doi.org/10.1145/3197517.3201311)
- **Liu & Hodgins 2017, "Learning to schedule control fragments for physics-based characters using deep Q-learning", ACM TOG 36(3), DOI 10.1145/3083723.** Schedules short control fragments. The exact skill list was not verified. — [doi.org](https://doi.org/10.1145/3083723)

### Inferences
- For a kinematic/procedural character, the Majkowska & Faloutsos operations are the right primitives:
  - (i) The physics controller owns the CoM, so the CoM parabola comes for free.
  - (ii) Body orientation is a rotation about the whole-body CoM.
  - (iii) Rotation speed comes from L/I(t), where I(t) is driven by a tuck parameter.
  - (iv) Retiming absorbs mismatches.

  No optimisation is needed at run time.
- Because a ±25% error in angular momentum is not perceived, the controller can "cheat" the rotation to finish exactly at the predicted landing, provided the change is spread smoothly. Smooth decreases (a slowing rotation) look even better than exact physics. This is the main licence for "saltos must finish exactly at landing" under variable airtime.
- Use Mikl's r values directly as the I(t) multipliers: layout 1.0, open pike 0.70, pike 0.49, tuck 0.41–0.46, tight tuck 0.34.
  - In layout with arms raised (r = 1.16) the arms add about 16%.
  - Holding a bat increases I further. A baseball bat is roughly 0.8–0.9 kg and about 0.85 m long (common knowledge, not sourced here). With the bat held out it could add on the order of 0.5–1 kg·m² about the CoM, which is significant relative to a tucked body.
  - Procedurally, tuck the bat along the forearm/torso during flips. This also reads visually as "tight".

### Gaps
- **Yeadon 1990, "The simulation of aerial movement" I–IV (J Biomech 23(1)).** No absolute whole-body inertia values (kg·m²) for layout/pike/tuck, and no somersault-axis versus cartwheel-axis values, were retrieved. The Loughborough "aerial00.pdf" review returned 404. Mikl's ratios are the verified substitute.
- **Hodgins 1995 and Wooten & Hodgins 2000.** The concrete control laws (e.g. how the tuck is opened according to the predicted touchdown angle) were not verified this session.
- **Ha et al. 2012.** The exact "ideal landing velocity vs angle of attack" relation and its numbers were not retrieved; only the abstract was.

---

## 2. How to adapt or retarget a jump or flip to a given trajectory or airtime, and how to compute landing time, rotation schedule and CoM-preserving rotation

### Takeaway
Treat a jump as three phases: take-off contact, flight and landing contact.
- **Flight.** The CoM is fixed by the physics controller's parabola. Whole-body orientation θ(t) is integrated from a constant angular momentum L chosen at take-off: ω = L/I(t). L is solved so that the total rotation equals the target at the predicted touchdown time.
- **Contact phases.** Majkowska & Faloutsos show that in high-effort acrobatics the take-off and landing *poses* barely change with performance level; only the *timing* changes. So adapt by retiming, not by new poses.
- **Off-line.** Sulejmanpašić & Popović (2005) adapt ballistic mocap through minimal, dynamically consistent edits with optimal-trajectory optimisation. That is useful as a reference, but too slow for this use.

### Cited Findings
- **Phase adaptation by retiming.** "In the multi-flip motions the rotation is faster and the flight phase longer. This results in the need for a more rapid build-up of momentum in the take-off phase and its quicker release during landing." They "retime the take-off, flight and landing phases by the same factor k". They also report: "we typically chose k ≈ 0.7k [optimal]… as we found higher jumps with slower rotations to be more aesthetically pleasing." The exact symbol is garbled in the PDF text extraction. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **CoM repositioning after retiming.** COM_x,new(t) = k·a_x t + b_x and COM_y,new(t) = a_y t² + k·b_y t + c_y. Changing c_y lets the take-off height differ from the landing height (they demonstrated taking off from a raised level). — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Retiming error bounds.** For 1/2 ≤ n ≤ 2, the numerical momentum errors from retiming mocap stayed "within 20% range" and were imperceptible. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Take-off poses barely depend on the number of flips** (King & Yeadon data, as tabulated by Majkowska & Faloutsos). Take-off joint angles for a single vs double backward somersault from a round-off:

  | Joint | Single flip | Double flip | Angular velocity at take-off |
  |---|---|---|---|
  | Ankle | 125° | 125° | 821 °/s |
  | Knee | 174° | 168° | 278 °/s |
  | Hip | 175° | 202° | 715 °/s |
  | Trunk | 78° | 99° | 931 °/s |
  | Shoulder | 154° | 153° | 157 °/s |

  At these joint speeds it would take "less than 0.02 second to transition between these two take-offs". — [Majkowska & Faloutsos 2007, Table 1, citing King & Yeadon 2003/2004](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Landing.** Coaches told the authors that "a perfectly executed double flip will have a very similar landing to a correctly carried out single flip, but will be performed faster". This is anecdotal (coach interview), not measured. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Low-effort jumps behave differently.** The same paper notes that "for low-effort jumps, changes in momentum build-up are associated with significant changes in take-off poses (e.g. a character might bend the knees more to achieve a longer or higher jump)". — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Sulejmanpašić & Popović 2005, "Adaptation of performed ballistic motion", ACM TOG 24(1):165–179, DOI 10.1145/1037957.1037966 [search-verified].** Adapts a performed, physically consistent ballistic motion to new kinematic and dynamic constraints. It uses an optimal-trajectory formulation with full dynamics derived from first principles, and makes "a sequence of minimal adjustments" that favour similarity to the original. A reduced-order dynamics option shortens solve times. — [MIT DSpace](https://dspace.mit.edu/handle/1721.1/28340); [dblp](https://dblp.uni-trier.de/rec/journals/tog/SulejmanpasicP05.html)
- **Changing take-off velocity changes take-off angle slightly**, and a ≤30% take-off-angle change was rated as physically valid as the original. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)

### Inferences (derived physics and engineering recipe; not from a single source)

**Game numbers.** v₀ = 720 u/s and g = 2200 u/s², with 1 u = 0.04 m:
- t_apex = v₀/g = 0.327 s
- h_apex = v₀²/(2g) = 117.8 u = 4.71 m
- Flat-ground airtime T = 2v₀/g = 0.655 s

**Key observation (time-matched mapping).** A real jump with the same 0.655 s airtime has h = gT²/8 = 9.81 × 0.655²/8 ≈ 0.53 m. That is a strong but realistic counter-movement jump.
- The game jump is therefore spatially about 9× exaggerated (4.71 / 0.53 ≈ 8.9) but temporally realistic.
- All time-domain biomechanics carry over 1:1 to the standard jump: rotation rates, phase durations, landing absorption times.
- Scale only distances (CoM drop depth is better expressed as joint angles anyway).
- **Recommended mapping for any fall:** use fall time t_f = v_impact/g_game and set the equivalent real drop height h_eq = ½·9.81·t_f².
  - In game units: h_eq [m] = 4.905·(v_impact[u/s]/2200)².
  - A full jump landing (v = 720 u/s) gives h_eq ≈ 0.53 m. This is close to the 59–60 cm drops of DeVita & Skelly and Decker et al. (section 4), so their soft-landing data apply directly.
  - v = 1200 u/s gives h_eq ≈ 1.46 m, and v = 1500 u/s gives ≈ 2.28 m (parkour-roll territory, section 4).

**Predicted landing time.** With CoM height y, vertical velocity v_y (up positive) and gravity g, the touchdown time for a surface at height y_g is t* = (v_y + √(v_y² + 2g(y − y_g)))/g.
- In a platformer, y_g depends on where the character lands. Raycast or sweep the predicted parabola every frame (or on every velocity change: double jump, wall jump, bonk) against level geometry to get (t*, x*, y_g, surface normal).
- Use the feet-to-CoM offset of the *planned landing pose*, not the current pose, when testing contact.

**Rotation schedule ("finish exactly at landing").**
1. Choose the target total rotation Δθ. For a back salto this is 2π minus the rotation already present at take-off and minus the residual allowed at touchdown.
2. Choose a shape profile r(s), with s = flight progress in [0, 1]:
   - take-off: layout/open (r ≈ 0.9–1.0)
   - fast close to tuck (r ≈ 0.41–0.46)
   - hold
   - open to about 0.7–1.0 before touchdown, so the rotation visibly slows ("kick-out")
3. With I(t) = I_layout·r(t), set L = Δθ / ∫₀^T dt/I(t), and integrate θ(t) = ∫ L/I dt.
4. **Re-plan in flight.** If t* changes (double jump, landing on a higher or lower ledge), recompute the required L for the remaining angle and time.
   - If it is within ±25% of the current L, absorb the change by changing the tuck depth or kick-out time first (physically plausible), then by changing L (imperceptible per Majkowska & Faloutsos).
   - If it is larger, change the plan (e.g. add or drop a half rotation, or land into a roll).

**Rotation about the whole-body CoM.**
- Compute the whole-body CoM c_local of the current pose in the root frame from segment masses. Use female segment parameters, e.g. de Leva 1996 (not fetched), plus the bat and bottle as point masses in the hands.
- Then set the world root = p_phys + R(θ)·(root_local − c_local).
- This keeps the physics CoM on its parabola while the body spins around it. Majkowska & Faloutsos's repositioning step does the same, and their least-squares mass fit shows the CoM must be computed from segment masses, not from the pelvis.

**Double jump.** The second impulse is a ground-free "take-off". The physics cannot justify a new L, but perceptually it is acceptable. Re-plan L for the new t*, preferably as an *addition* of rotation (a second flip) rather than a reversal.

### Gaps
- No peer-reviewed paper was found that specifically does *real-time, kinematic* flip timing to a *predicted* platformer landing. The recipe above is assembled from Majkowska & Faloutsos plus basic mechanics.
- Sulejmanpašić & Popović 2005 numbers (solve times, constraint types) were not read in full.
- Real gymnasts' residual rotation at touchdown (how far "short" of 360° a back tuck lands, with the remainder absorbed through the feet) was not found.

---

## 3. Take-off biomechanics (counter-movement depth, joint extension sequencing, timing)

### Takeaway
- **Depth.** Self-selected counter-movement depth is near-optimal. Shallower depth lowers jump height and raises peak force; deeper depth does not hurt much. Self-selected squat-jump knee angle is about 99°.
- **Sequencing.** Joint extension runs proximal to distal (hip/trunk → knee → ankle). At take-off, trunk, hip and ankle angular velocities are very high (≈700–930 °/s in gymnastic back-somersault take-offs).
- **Gymnastic take-offs.** Poses are nearly invariant with the number of flips.

### Cited Findings
- **Squat jump depth.** Maximal height (35.4 ± 4.6 cm) came from a self-selected knee angle of 98.7 ± 11.2°. Imposed angles of 90–130° gave lower jumps. — [Edith Cowan Univ., "The effect of initial knee angle on concentric-only squat jump performance"](https://ro.ecu.edu.au/ecuworkspost2013/2950) [search-verified]
- **Counter-movement depth vs self-selected.** Going shallower than self-selected reduced jump height and increased peak vertical force; going deeper did not impair jump height. — reported in search results from [PMC11208864](https://pmc.ncbi.nlm.nih.gov/articles/PMC11208864) / [PMC6316300](https://pmc.ncbi.nlm.nih.gov/articles/PMC6316300) [search snippet; which of these two papers made the claim was not confirmed]
- **Optimal depth (weak).** A 6-participant study reported an optimal squat depth of 0.45 m, matching a knee angle of 88.4 ± 10.9°; jump height plateaued at 0.60 m. The sample is very small (weak; exact source among the ISBS search results not confirmed). — [ISBS/Konstanz search result](https://ojs.ub.uni-konstanz.de/cpa/article/view/5276/4850)
- **Peak knee flexion range (weak).** Peak knee flexion of about 100–130° was associated with the best counter-movement jump heights, with height falling beyond 130°; the authors attributed this to poorer coordination. Attribution was not confirmed (weak). — [search result set incl. PMC4355311](https://pmc.ncbi.nlm.nih.gov/articles/PMC4355311)
- **Bobbert, Gerritsen, Litjens & van Soest 1996, "Why is countermovement jump height greater than squat jump height?", Med Sci Sports Exerc 28(11):1402–1412 [search-verified title].** The counter-movement advantage is attributed mainly to the longer push-off, which allows greater muscle force to build before shortening. — [VU research portal](https://research.vu.nl/en/publications/why-is-countermovement-jump-height-greater-than-squat-jump-height/fingerprints/)
- **Bobbert & van Ingen Schenau 1988, "Coordination in vertical jumping", J Biomech 21(3):249–262 [bibliographic, not fetched].** The classic description of the proximal-to-distal extension sequence in maximal jumps (hip, then knee, then ankle plantarflexion last). — [doi.org](https://doi.org/10.1016/0021-9290(88)90175-3) (unverified this session)
- **Linthorne 2001, "Analysis of standing vertical jumps using a force platform", Am J Phys 69(11):1198–1204 [bibliographic, not fetched].** Defines counter-movement-jump phases from force-platform data (unweighting, braking/eccentric, propulsion, flight, landing) and computes take-off velocity by integrating force. — [doi.org](https://doi.org/10.1119/1.1397460) (unverified this session)
- **Gymnastic back-somersault take-off.** For single and double backward somersaults from a round-off, take-off angles were nearly identical: knee 174° vs 168°, hip 175° vs 202°. Joint angular velocities at take-off were ankle 821, knee 278, hip 715, trunk 931 and shoulder 157 °/s. — [Majkowska & Faloutsos 2007, citing King & Yeadon](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Where somersault momentum comes from.** Arm swing, leg impulse and backward displacement velocity at take-off set the flight's angular momentum, CoM trajectory and flight time. In one 2002 conference study of backward somersaults, take-off angular momentum was larger with smaller vertical and larger horizontal CoG velocity. Angular momentum correlated negatively with flight time (r = −0.86). This is a multi-skill conference study; exact attribution is among the ISBS results (weak). — [ISBS/Konstanz search results](https://ojs.ub.uni-konstanz.de/cpa/article/view/670/592)
- **Acrobatic gymnasts, back tuck (Bradley, Harrington & Tiffin 2020, Univ. Sunderland repository; n = 4, ages 8–17, take-off from a partner's shoulders; IMU) [fetched].**
  - Knees flex in preparation, then extend for take-off.
  - Peak tuck knee flexion was 121° (experienced) vs 131° (novice).
  - The experienced gymnast landed with flexed knees; the novice landed with knees almost fully extended.
  - Shoulders flexed to about 150° (arms up) at landing in the experienced gymnast.

  This is a very weak, case-study level source. — [Bradley et al. 2020](https://sure.sunderland.ac.uk/id/eprint/12558/1/A%20COMPARISON%20OF%20A%20TUCKED%20BACK%20SOMERSAULT%20BETWEEN%20NOVICE%20AND%20EXPER.pdf)

### Inferences
- **Take-off extension.** Drive it as a proximal-to-distal wave: trunk/hip extension first, then knee, then ankle plantarflexion. Ankle extension peaks at the instant the root leaves the ground, and the arms swing up. Time it to real values: a push-off of roughly 0.2–0.3 s is typical of counter-movement jumps (general knowledge; Linthorne/Bobbert not fetched).
- **Back salto take-off.** Add trunk extension or backward lean plus arm swing up and back. King & Yeadon's high trunk angular velocity (931 °/s) indicates that the rotation is started largely by the trunk/arm action at take-off.
- **Depth vs jump strength.** For a game with fixed jump strength, use a near self-selected depth: knee about 90–110°, hip flexed to match. For a variable-height (hold-to-jump) game, use a shallower crouch for short hops. This follows Majkowska & Faloutsos's remark that low-effort jumps change take-off pose more than high-effort ones.

### Gaps
- Not verified this session: counter-movement depth in metres and phase durations from Linthorne 2001, and Bobbert 1996 numbers (CMJ vs SJ heights, durations).
- No standing back-tuck force-platform study with take-off angular momentum, flight time and peak ω together was found.
- No female-specific take-off kinematics were retrieved.

---

## 4. Landing biomechanics (knee/hip flexion vs impact velocity, landing duration, stiffness, sex differences, parkour landings and rolls)

### Takeaway
- **Soft vs stiff landing** is defined by peak knee flexion after contact. From a 59 cm drop, soft ≈ 117° and stiff ≈ 77°, with a threshold around 90°.
  - Soft landings shift energy absorption to the hip and knee and lower peak ground reaction force.
  - Stiff landings load the ankle/knee and raise peak force.
- **Females** land more erect, with the knee as the main absorber and the ankle second.
- **Parkour techniques** from 0.75 m roughly halve peak force and loading rate compared with a "traditional" landing.
  - Precision landing: 3.2 BW.
  - Roll: 2.9 BW.
  - Traditional: 5.2 BW.
  - Time to peak force rises from 44 ms (traditional) to 77–80 ms (parkour techniques).
- **Rolls** distribute impact (Ha et al. 2012).

### Cited Findings
- **DeVita & Skelly 1992, "Effect of landing stiffness on joint kinetics and energetics in the lower extremity", Med Sci Sports Exerc 24(1):108–115 [search-verified abstract].**
  - Drop height 59 cm. Soft and stiff landings averaged 117° and 77° of knee flexion, split at 90° of knee flexion after floor contact.
  - Hip and knee absorbed more energy in soft landings (hip −0.60 vs −0.39; knee −0.89 vs −0.61, units "W/kg" as given in the snippet). The ankle absorbed more in stiff landings.
  - Soft landings had lower peak vertical GRF.
  - The muscles absorbed about 19 [% presumably] more kinetic energy in soft landings (truncated snippet).

  — [bisp-surf record](https://www.bisp-surf.de/Record/PU199305054938); [QxMD](https://read.qxmd.com/read/1548984/effect-of-landing-stiffness-on-joint-kinetics-and-energetics-in-the-lower-extremity)
- **Fluoroscopy study (attribution from search snippet; full text not opened; weak).** Peak vGRF was 2.60 ± 1.32 BW in stiff landings vs 1.63 ± 0.73 BW in soft landings (P < .001). — [PMC3867085 (likely source)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3867085)
- **Zhang, Bates & Dufek 2000.**
  - Secondary citations [search-verified]: stiffer landing strategy → higher peak vGRF. Stiff landings show high ankle and knee energy absorption with less at the hip. Joint configuration at initial contact largely determines how energy is absorbed. — [PeerJ 19490 (citing Zhang et al. 2000)](https://peerj.com/articles/19490)
  - Design [bibliographic, not fetched]: "Contributions of lower extremity joints to energy dissipation during landings", Med Sci Sports Exerc 32(4):812–819. From memory it used three drop heights (≈32, 62, 103 cm) and three styles (soft/normal/stiff). **Not verified this session.**
- **Decker, Torry, Wyland, Sterett & Steadman 2003, "Gender differences in lower extremity kinematics, kinetics and energy absorption during landing", Clin Biomech 18(7):662–669, DOI 10.1016/S0268-0033(03)00090-1 [search-verified abstract].**
  - 60 cm drop landing; 12 males, 9 females.
  - Females showed greater knee-extensor and ankle-plantarflexor energy absorption and peak powers.
  - The knee was the primary shock absorber in both sexes. The ankle plantarflexors ranked second in females; the hip extensors ranked second in males.
  - Females "may choose to land in a more erect posture".

  — [QxMD](https://read.qxmd.com/read/12880714/gender-differences-in-lower-extremity-kinematics-kinetics-and-energy-absorption-during-landing)
- **Lephart et al. 2002 (Clin Orthop) [search-verified abstract].** Females had significantly less maximum knee flexion and less time to maximum knee flexion than males during landing tasks. — [PubMed 12151893](https://pubmed.ncbi.nlm.nih.gov/12151893/)
- **Puddle & Maulder 2013, "Ground reaction forces and loading rates associated with parkour and traditional drop landing techniques", J Sports Sci Med 12(1):122–129 [fetched].**
  - Setup: 0.75 m platform; 10 male traceurs (1.80 ± 0.07 m, 74.5 ± 11.3 kg); force plate at 500 Hz.
  - Techniques:
    - **Precision:** forefoot contact with no rear-foot contact.
    - **Roll:** forefoot landing followed by a shoulder roll in the direction of travel.
    - **Traditional:** forefoot, then lowering to the rear-foot.
  - Results:

    | Technique | Peak vertical force | Time to peak | Loading rate |
    |---|---|---|---|
    | Precision | 3.2 ± 0.5 BW | 0.077 ± 0.053 s | 83 ± 80 BW/s |
    | Roll | 2.9 ± 0.2 BW | 0.080 ± 0.031 s | 64 ± 60 BW/s |
    | Traditional | 5.2 ± 1.2 BW | 0.044 ± 0.015 s | 154 ± 96 BW/s |

  - Precision vs roll was not significantly different.
  - No joint angles or total landing durations were recorded.

  — [PMC3761764](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761764/)
- **Standing & Maulder (habitual traceur vs recreational landings) [search-verified snippet; details not read].** Traceurs' habitual landings had lower maximal vertical force, slower time to maximal force and lower loading rates. — [PMC4657414](https://pmc.ncbi.nlm.nih.gov/articles/PMC4657414/)
- **Rolling.** In Ha, Ye & Liu 2012 the landing is split into impact → rolling → getting up, and the roll "distributes impact over multiple body parts". — [Ha et al. 2012 project page](https://faculty.cc.gatech.edu/~sha9/projects/ha2012flm/index.html)

### Inferences
- **Scaling landing absorption with impact velocity.** Map v_impact to h_eq = 4.905·(v_impact/2200)² metres (section 2) and interpolate:
  - **h_eq ≲ 0.3 m** (short hops): light, fairly stiff landing. Peak knee flexion about 40–60°, mostly ankle (inferred by extrapolation; not sourced).
  - **h_eq ≈ 0.5–0.6 m** (full jump): soft landing. Peak knee flexion about 90–117° (DeVita & Skelly soft = 117°), hip flexion and trunk lean forward. Because the character is female, keep the trunk more upright and use more ankle dorsiflexion (Decker 2003).
  - **h_eq ≈ 0.75 m and up** (long falls): forefoot "precision" style for small targets, and a roll in the direction of travel when horizontal speed is significant (Puddle & Maulder 2013; Ha et al. 2012).
- **Landing timing.** Keep it in real milliseconds (the time-matched mapping). Time to peak force is about 45 ms for stiff/traditional landings and about 80 ms for parkour-style landings. The full absorption (to peak knee flexion) is longer.
  - Simple physics check (inference): stopping a CoM moving at v over distance d at constant deceleration takes t = 2d/v.
  - For a 0.53 m drop, v = 3.2 m/s. With d ≈ 0.25–0.35 m of CoM lowering, t ≈ 0.16–0.22 s.
  - Use a critically damped spring on CoM height and knee angle with this settle time, scaled by v_impact. Real CoM-displacement data for these drop heights was not retrieved.
- **Pre-landing posture.** Reach for the predicted landing point with the legs. Joint configuration at contact determines how energy is distributed (Zhang et al. 2000 via secondary citation). So set the contact pose a few frames before t*: forefoot first, knees slightly flexed, legs slightly ahead of the CoM in the direction of travel.

### Gaps
- Not verified: knee and hip angles at initial contact and at peak for Decker 2003 and Zhang 2000, and landing duration as a function of drop height.
- No study tying CoM lowering distance or total landing duration to drop height was retrieved.
- Parkour roll kinematics (body angles, roll duration) were not found. Puddle & Maulder recorded no kinematics.
- Landings holding objects in both hands (no hand support possible) were not studied in any source found.

---

## 5. Gymnastics and parkour data: saltos, cartwheels/aerials/round-offs, wall runs and wall jumps

### Takeaway
- **Saltos.** Verified quantitative data is limited to:
  - inertia ratios by posture (tuck ≈ 0.41–0.46 × layout)
  - King & Yeadon take-off angles and angular velocities
  - tuck knee flexion of about 120–130° (weak)

  Tucked rotations are faster than piked ones.
- **Cartwheels/round-offs.** Studies focus on upper-limb loading (elbow/wrist), not whole-body rotation rates. The round-off's longitudinal half-turn starts before the handstand and finishes after the hands leave the floor.
- **Wall runs.** These are studied as wall *climbs* with force plates in the ground and wall. An intermediate run-up speed minimises leg work.
- No peer-reviewed kinematics of a horizontal-push "wall jump" (as in platformers) was found.

### Cited Findings
- **Inertia ratios.** Tuck 0.46, back tuck 0.41, pike 0.49, open pike 0.70, layout 1.00. Arms up adds about 16% (1.16). — [Mikl, ISBS](https://ojs.ub.uni-konstanz.de/cpa/article/view/6056/5536)
- **Tuck vs pike speed (attribution among search results not confirmed; weak).** Angular speed was higher in tuck than in pike somersaults. Shorter flight time correlated with faster angular speed in gymnastics events. — [Frontiers in Education 2022, 10.3389/feduc.2022.885853](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2022.885853/pdf)
- **Diving reference (not a gymnastic back tuck; attribution among ISBS results not confirmed; weak).** In a twisting back dive, whole-body angular velocity peaks were 697 ± 33 °/s and 900 ± 11 °/s (900 °/s ≈ 15.7 rad/s ≈ 2.5 rev/s). — [ISBS search results](https://ojs.ub.uni-konstanz.de/cpa/article/view/6503/5870)
- **Back-somersault take-off** (round-off entry): see the section 3 table (King & Yeadon via Majkowska & Faloutsos). — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Round-off whole-body description (secondary, e-learning page).** "The rotation about the longitudinal axis of the body begins before the body passes through the handstand and is completed after the hands leave the floor." — [Masaryk Univ. "Safe gymnastics" Floor 17 – Roundoff](https://is.muni.cz/do/fsps/e-learning/safe_gymnastics_4all/pages_en/floor_17_roundoff.html)
- **Round-off upper limb.**
  - Farana et al.: 6 international gymnasts; the T-shaped hand position showed higher variability in elbow abduction angle and adduction moment. — [PubMed 25461436](https://pubmed.ncbi.nlm.nih.gov/25461436/)
  - Brtva et al. 2023 (J Sports Sci, DOI 10.1080/02640414.2023.2194140): wrist/elbow angles, velocities, moments and powers for three hand techniques; the T-shape showed negative wrist power. Numbers were not retrieved.

  — [Cardiff Met record](https://pure.cardiffmet.ac.uk/en/publications/upper-limb-biomechanics-and-dynamics-of-a-core-skill-on-floor-exe/) [search-verified]
- **Aerial cartwheel in animation.** Majkowska & Faloutsos edited an aerial cartwheel from mocap and joined it with a forward flip by matching angular momentum magnitudes. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)
- **Parkour wall climb (horizontal-to-vertical transition): J Exp Biol 222, jeb190983 (Bertram lab, Univ. Calgary; authors believed to be Croft, Schroeder & Bertram 2019 — verify) [search-verified].**
  - Force plates were placed in the ground and in the wall.
  - A work-based model and experienced athletes both favoured an intermediate run-up speed that balances positive and negative leg work.
  - A fast approach forces the take-off leg to absorb energy.

  — [JEB article](https://cob.silverchair.com/jeb/article-split/222/1/jeb190983/33884/Determinants-of-optimal-leg-use-strategy); [UCalgary news](https://arts.ucalgary.ca/news/parkour-wall-climb-abnormal-snapshot-normal-locomotion)
- **UCalgary news coverage.** The study used a 3 m wall with embedded force plates and 60 trials. Simulation showed that both faster and slower run-ups increased the work needed to reach the top. — [UCalgary news](https://mccaig.ucalgary.ca/news/parkour-wall-climb-abnormal-snapshot-normal-locomotion)
- **Vertical wall-run (University of Colorado undergraduate honours thesis; not peer-reviewed).** 10 advanced vs 10 novice runners, 6–10 maximal-height trials each. Measured CoM height and vertical velocity, and compared height gained from the ground jump with height gained from the wall impulse. Numbers were not retrieved. — [CU Scholar](https://scholar.colorado.edu/concern/undergraduate_honors_theses/f4752h26q)
- **Parkour fluency (Feletti et al. 2023, J Hum Kinet 89:5–18, DOI 10.5114/jhk/166581) [fetched].**
  - Pelvis IMU on 17 male traceurs in a routine with a step vault, monkey vault and a 3 m wall run.
  - In the wall run, advanced athletes had smoother pelvis acceleration than beginners: median jerk inflexions 122 vs 190 (p = 0.02).
  - Execution time differed strongly (p = 1.17 × 10⁻⁶).

  — [PMC10694727](https://pmc.ncbi.nlm.nih.gov/articles/PMC10694727/)

### Inferences
- **Axes in 2D side view.** Both saltos and cartwheels are *screen-plane* rotations.
  - A salto rotates about the mediolateral axis, which points at the camera in side view.
  - A cartwheel/aerial rotates about the antero-posterior axis, which points at the camera only when the body faces the camera.
  - So the cartwheel needs a quarter turn about the vertical axis into a camera-facing pose before or at take-off, and a quarter turn back (or a round-off half-twist) at landing. This matches the round-off description: longitudinal rotation begins before the handstand and finishes after hand release.
- **Hands are occupied (bat and bottle).** A hand-supported cartwheel or round-off is implausible, so the natural choice is an *aerial* (no-hands cartwheel). It needs all its angular momentum from the take-off leg swing and trunk.
  - A star-shaped (spread-eagle) body has a high moment of inertia about the AP axis.
  - Expect slower rotation than a tucked salto unless the legs close in. Apply the same L = Δθ/∫dt/I(t) planning with an AP-axis I(t) (values not retrieved).
- **Salto rate check against the game.** One full rotation in ≈0.65 s of flight needs a mean ω ≈ 2π/0.65 ≈ 9.7 rad/s (≈1.5 rev/s, ≈555 °/s).
  - With tucking (r ≈ 0.41–0.46) for the middle half of flight, the peak tuck ω is roughly 2× the layout ω, i.e. about 12–15 rad/s peak.
  - This is consistent with the 700–930 °/s orders of magnitude above. It is a derived estimate, not measured data.
  - It also implies a double salto in one standard jump is superhuman-fast (≈ 2.9 rev/s mean) but within what Majkowska & Faloutsos synthesised.
- **Wall jump.** Model it as a short contact (wall-plant) in which one foot (or both) loads the wall with knee flexion, then a proximal-to-distal extension directed away from the wall.
  - The JEB wall-climb result suggests that a too-fast approach should show more knee "give" (negative work) at wall contact.
  - Duration and angles are unverified. Reuse the take-off and landing joint-angle schemes from sections 3–4, rotated 90° (the wall normal acts as "up").

### Gaps
- Not verified: rev/s or rad/s for a standing back tuck and its flight time (the Science of Gymnastics Journal 2021 back-tuck paper and the Bradley et al. timing tables were not usable).
- No cartwheel/aerial whole-body angular velocity, phase duration or AP-axis inertia was found.
- No study of horizontal "wall jump" or "tic-tac" kinematics was found. Wall-run and wall-climb papers give force and work results, not joint angles. The Colorado thesis is not peer-reviewed.

---

## 6. Anticipation without input latency (responsive interactive animation)

### Takeaway
Classic anticipation (a crouch *before* take-off) conflicts with zero-latency platformer control. The literature offers:
- **Signal-processing anticipation and follow-through** (Cartoon Animation Filter). It is non-causal, but it can be applied to the *predicted* future trajectory.
- **"Physics first, animation layered on top"** (Rosen, GDC 2014; secondary).
- **Retiming instead of re-posing** (Majkowska & Faloutsos): you may compress the take-off build-up into very few frames without perceptual penalty.

No peer-reviewed study specifically on "post-anticipation" for jump inputs was found.

### Cited Findings
- **Wang, Drucker, Agrawala & Cohen 2006, "The Cartoon Animation Filter", ACM TOG 25(3):1169–1173 (SIGGRAPH 2006), DOI 10.1145/1141911.1142010 [search-verified].**
  - The filter subtracts a smoothed second derivative of a motion signal from the signal.
  - It adds "anticipation/follow-through, and squash and stretch" to arbitrary motion signals, including mocap degree-of-freedom curves.
  - The user mainly sets the filter strength.

  — [Microsoft Research](https://www.microsoft.com/en-us/research/?p=157386); [SIGGRAPH history](https://history.siggraph.org/?p=113610); [PDF](https://grail.cs.washington.edu/wp-content/uploads/2015/08/wang-2006-tca.pdf)
- **Rosen 2014, "Animation Bootcamp: An Indie Approach to Procedural Animation", GDC (secondary, talk).**
  - Simple procedural techniques for interactive, fluid animation from very few keyframes (Overgrowth, Receiver, Black Shades).
  - A forum summary says he built responsiveness into the physics first and layered animation on top.
  - Reportedly about 13 keyframes total, with spring-based interpolation (forum hearsay; weak).

  — [GDC Vault listing](https://gdcvault.com/play/1020049/contactUs); [Unity discussion of the talk](https://discussions.unity.com/t/an-indie-approach-to-procedural-animation-gdc-video-talk/538228)
- **Retiming take-off.** In high-effort jumps, take-off poses hardly change with performance and transitions between take-off variants take under 0.02 s at measured joint speeds. Momentum build-up can be retimed faster without perceptual penalty. — [Majkowska & Faloutsos 2007](https://www.eecs.yorku.ca/~pfal/Petros_Faloutsos/Publications_files/SCA-07-flipping.pdf)

### Inferences
- **Zero-latency jump.** Apply the physics impulse on the press frame. Show the take-off *extension* (proximal-to-distal, ankle last) over the first ~3–6 frames of ascent while the root already rises. Legs trail, and the feet leave the ground a few frames after the root starts moving.
  - Real counter-movement anticipation is about 0.3–0.5 s (general knowledge, not sourced) and cannot be shown without latency.
  - Instead, show "anticipation" in the frames before input only when it can be predicted: running into a ledge, holding jump, or a wall-slide preparing a wall jump.
- **Cartoon Animation Filter in real time.** Because the flight trajectory is fully known at take-off (parabola plus planned θ(t)), it can be filtered over the *future* planned curve. That gives follow-through at take-off, overshoot at apex, and anticipatory "reach" before landing without latency.
- **Landing anticipation is free.** The touchdown time t* is predicted (section 2), so pre-landing leg reach and arm counter-motion can start about 100–200 ms before contact. This window is a design value, not sourced.

### Gaps
- No peer-reviewed paper was found that quantifies acceptable input-to-motion latency for jumps or evaluates "post-anticipation" in platformers.
- Motion-matching responsiveness literature was not researched in this session: Clavet 2016 GDC (secondary); Holden et al. 2017, "Phase-functioned neural networks", ACM TOG 36(4).
