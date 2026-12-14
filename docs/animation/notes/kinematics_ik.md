# Rotation representations, joint limits and inverse kinematics for a real-time procedural character (~22 bones, 3D solved, 2D projected)

Verification legend used throughout:
- **[read]** = I read the passage in the paper's own full text (PDF text extracted locally).
- **[abstract]** = verified only from the abstract or a bibliographic record, not the full paper.
- **[via survey]** / **[via thesis]** = claim about paper X taken from another peer-reviewed or academic source that discusses X; X itself was not read.
- **[unverified]** = from my background knowledge; I could not confirm it from the source in this session. Treat with care.

---

## Q1. Which rotation representation should be used for joint storage, blending and interpolation?

### Takeaway
The papers agree on a split. Store and interpolate joint rotations as **unit quaternions**: slerp for two keys, a normalised weighted sum ("nlerp") after a hemisphere check for blending many poses, and an iterative spherical mean only when exactness matters. Use the **exponential map (log space, 3 numbers)** wherever rotations are *parameters*: IK and optimisation variables, angular velocities and springs, additive offsets and swing limits. Keep **Euler angles** only for true 1-DOF hinges (knee, elbow) and for authoring. Dual quaternions are a skinning tool and are not needed for skeleton storage.

### Cited Findings
**Shoemake 1985 (quaternions, slerp, spline curves)**: K. Shoemake, "Animating rotation with quaternion curves", SIGGRAPH '85, Computer Graphics 19(3), DOI 10.1145/325165.325242. [read] PDF: [Shoemake 1985](https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf)
- Euler angles can hit "gimbal lock", the loss of one rotational degree of freedom, which "results from trying to ignore the cross product interaction of rotations, which can align two of the three axes". Quaternions are "safe from gimbal lock". — [Shoemake 1985](https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf)
- Slerp (great-arc interpolation on S³) is given in two equivalent forms: `Slerp(q1,q2;u) = q1 (q1⁻¹ q2)^u` (group form) and `Slerp(q1,q2;u) = sin((1−u)Ω)/sin Ω · q1 + sin(uΩ)/sin Ω · q2`, where `cos Ω = q1·q2` (4-D geometric form). — [Shoemake 1985](https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf)
- Smooth multi-key curves are built as spherical Bézier curves, evaluated by **repeated slerp (de Casteljau construction)** with control points chosen at each key ("Choosing joint segments"). The 1985 text I read builds Bézier curves from slerp. The "squad" (spherical quadrangle) form usually attributed to Shoemake appears to come from his later 1987 course notes, not the 1985 paper. **[unverified]** — [Shoemake 1985](https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf)

**Grassia 1998 (exponential map)**: F. S. Grassia, "Practical parameterization of rotations using the exponential map", Journal of Graphics Tools 3(3), 1998, DOI 10.1080/10867651.1998.10487493. [read] PDF: [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- "Widely used parameterizations such as Euler angles and quaternions are well suited to only a few of these operations" (computing, differentiating, integrating, optimising, interpolating). — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Any parameterisation of rotations by an open subset of R³ (Euler angles, exponential map) must have singularities. Euler angles lock "when two of the three rotation axes align". — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Quaternions in optimisation and IK: there are four directions of change for three DOF, so an optimiser "is free to move the quaternion off the unit quaternion sphere, leading to non-rotations". The fixes are explicit unit-length constraints, which enlarge the system, or auto-normalising formulas, which make the Jacobian rank-deficient. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- On interpolation: "S³ is an excellent place to interpolate rotations because it possesses the same local geometry and topology as SO(3)", and quaternions "may be the best choice for interpolation of three DOF rotations". — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Exponential map: vector v gives rotation by θ = |v| about v̂, computed as the quaternion `q = [sin(θ/2)·v̂, cos(θ/2)]`. Grassia recommends mapping R³ to S³ (quaternion), not straight to a matrix, partly because the log map from S³ is simpler. Near θ = 0, compute `sin(θ/2)/θ` from the Taylor expansion of sine. Its correct series is `1/2 − θ²/48 + θ⁴/3840`. Note the **minus** sign: the "+θ²/48" form in the research brief is wrong. I derived the series myself because the PDF formula was garbled in extraction. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Singularities sit on the spheres |v| = 2πn. Fix by **dynamic reparameterisation**: when |v| nears π, replace `v ← (1 − 2π/|v|)·v`, which is the same rotation with better derivatives. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Conclusion: the exponential map is "ideally suited to control and simulation" (IK, dynamics) because it needs no unit-norm constraint in Jacobians, no renormalisation after integration, and only 3 parameters per rotation. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Exponential map vs interpolation: a straight line in exponential-map space is not the geodesic, and "the approximation can be quite far from optimal". The log map is multi-valued (2πn copies), so log-space interpolation must choose the copy nearest the previous key. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)
- Hemisphere rule: q and −q are the same rotation, so slerp gives the shortest path only if `q1·q2 ≥ 0`; otherwise negate one input. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)

**Blending many rotations**
- Buss & Fillmore 2001, "Spherical averages and applications to spherical splines and interpolation", ACM TOG 20(2):95–126, DOI 10.1145/502122.502124. They prove existence and uniqueness of weighted spherical averages and give iterative algorithms with linear and quadratic convergence. A direct application is smooth weighted averaging of quaternions, which generalises slerp to n inputs. [abstract] — [Buss & Fillmore project page](https://math.ucsd.edu/~sbuss/ResearchWeb/spheremean/index.html)
- Markley, Cheng, Crassidis & Oshman 2007, "Averaging quaternions", J. Guidance, Control, and Dynamics 30(4):1193–1197. [read] The weighted average is the eigenvector for the largest eigenvalue of `M = Σ wᵢ qᵢ qᵢᵀ` (4×4). The result is sign-invariant: flipping any qᵢ does not change M, so no hemisphere alignment is needed. A closed form exists for two quaternions. "By the small-angle approximation of the sine, the difference between these minimizations is negligible for small errors." — [Markley et al. 2007](https://oshman.net.technion.ac.il/files/2016/04/Markley_Cheng_Crassidis_Oshman_JGCD_V30_N4_July_Aug_2007.pdf)
- Kavan, Collins, Žára & O'Sullivan 2008, "Geometric skinning with approximate dual quaternion blending", ACM TOG 27(4). [read]
  - Exact spherical averages are "iterative and thus prohibitively slow for most real-time applications" (their context is per-vertex skinning).
  - They use linear blending followed by normalisation (the "standard normal blending trick") as an approximation that "is sufficiently accurate".
  - "With quaternions, we always obtain shortest path interpolation of rotations — even if the quaternions are blended linearly", by contrast with interpolating scaled rotation axes (exponential map), which "is not a shortest path interpolation".
  - Antipodality is "crucial for robust implementation". For n > 2 inputs, require "a non-negative dot product for all pairs".
  - Source: [Kavan et al. 2008](https://users.cs.utah.edu/~ladislav/kavan08geometric/kavan08geometric.pdf)
- Dual quaternions (Kavan et al. 2008) target **skinning**, that is blending rigid transforms per vertex. Their shown benchmark gives 197.4 FPS for dual quaternions vs 84.9 FPS for log-matrix blending and 55.1 FPS for spherical blend skinning (figure in the paper). — [Kavan et al. 2008](https://users.cs.utah.edu/~ladislav/kavan08geometric/kavan08geometric.pdf)

**Survey view**: Aristidou et al. 2018 summarise Grassia as concluding "the performance of each parameterization depends on the application or the joint model". Directly limiting Euler angles is possible, "however, the results will not be realistic for modelling complex joints". [read] — [Aristidou et al. 2018 survey](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)

### Inferences
- **Storage**: one unit quaternion per 3-DOF joint in parent space, plus pelvis translation. For the knee and elbow, store a scalar hinge angle in addition to, or instead of, a quaternion. This makes hinge limits and "knee never bends backwards" trivial and prevents knee flips coming from quaternion blending.
- **Two-pose transitions**: slerp with the hemisphere check. For small angular differences, nlerp gives nearly the same rotation, but its angular speed is not constant (Kavan et al. accept this trade-off for speed).
- **N-pose blends** (gait cycles, lean layers, aim offsets): `q = normalize(Σ wᵢ·sᵢ·qᵢ)`, where sᵢ = ±1 aligns each qᵢ to a reference (for example the bind or rest pose, or the highest-weight pose). This is order-independent, unlike chained slerps, and deterministic. Use Markley's eigenvector method or Buss-Fillmore only if poses are far apart (more than about 90°, as can happen mid-flip). Even then, for a 22-bone rig it is cheap enough to run in fixed iterations.
- **Additive layers, procedural noise, springs and damping, IK steps**: work in log space (exponential-map vectors relative to a reference pose), then map back with `exp`. Keep |v| < π via Grassia's reparameterisation.
- **Flips and cartwheels**: root orientation passes through every orientation over 360°. Integrate the root as a quaternion or angular-velocity state, never as Euler angles, and never interpolate the root through exponential-map space (the 2π wraparound).
- Dual quaternions are irrelevant for the skeleton itself. They would matter only if a 3D skinned mesh is rendered before projection.

### Gaps
- I could not confirm which Shoemake publication introduces "squad" (believed to be the 1987 SIGGRAPH course notes "Quaternion calculus and fast animation"). **[unverified]**
- I found no peer-reviewed paper that directly benchmarks nlerp vs slerp vs eigenvector averaging **for skeletal pose blending** (as opposed to skinning or attitude estimation). The recommendation above extrapolates from Kavan et al. (skinning) and Markley et al. (attitude estimation).
- Grassia's ellipse-limit inequality and the exact Taylor formula text were garbled in PDF extraction. The forms given here are reconstructed and checked against standard math, not copied verbatim.

---

## Q2. How should joint limits be modelled and enforced, including swing-twist?

### Takeaway
For ball-and-socket joints (hip, shoulder, and optionally neck, spine and wrist), decompose the local rotation into **swing** (moving the bone axis, 2 DOF) and **twist** (spin about the bone axis, 1 DOF). Limit swing with a cone: an ellipse in exponential-map swing coordinates (Grassia) or a spherical-polygon "reach cone" (Wilhelms & Van Gelder; Korein; Baerlocher & Boulic). Limit twist with an interval, optionally as a function of swing (Herda et al. show swing and twist are coupled in real shoulders). Use scalar angle clamps for hinges. Box limits on Euler angles are explicitly criticised in the literature.

### Cited Findings
- **Grassia 1998**: a crude but reasonable humanoid model uses three joint types. Hinges such as the knee are "1 DOF … readily modeled using an Euler angle". The wrist is a pivot of "two DOFs … modeled by two sequenced Euler angles". Ball-and-socket joints break into "a twist about the limb axis, and a swing of the limb itself", and "it is important that we be able to limit the twist component independently of the swing". — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf) [read]
- **Grassia 1998, swing parameterisation**: a rotation has no spin about an axis exactly when its rotation axis is orthogonal to that axis. So swing = exponential-map vector `v = α·ŝ + β·t̂`, with ŝ and t̂ orthonormal and perpendicular to the limb's rest axis. A circular swing limit is `|(α,β)| ≤ max swing`. An elliptical limit uses ŝ and t̂ aligned with the ellipse axes (limits a, b), roughly `(α/a)² + (β/b)² ≤ 1`; the inequality is reconstructed because the PDF formula was garbled. Twist limits "are generally small (within ±π/2)", while human-arm swing "can reach well beyond π/2". No single 3-DOF Euler sequence avoids gimbal lock at both 0 and π/2 for the middle angle. — [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf) [read]
- **Swing-twist decomposition formula** (Dobrowolski 2015, "Swing-twist decomposition in Clifford algebra", arXiv:1506.05481, a **preprint, not peer-reviewed**). For q = [w, v] and unit twist axis û, the twist quaternion is the normalised projection `q_twist = normalize([w, (v·û)û])`. Swing is the remaining factor, `q_swing = q · q_twist⁻¹` (for the order q = q_swing·q_twist; the side depends on your multiplication convention). The decomposition is "unique up to the sign". The paper notes "it is impossible to define a normalized zero vector". So when w = 0 and v ⟂ û (a swing of exactly 180°), the twist is undefined and must be special-cased. — [Dobrowolski 2015](https://arxiv.org/abs/1506.05481) [read, formula section]. The paper says the projection operator was introduced earlier in Huyghe's 2011 PhD dissertation [via Dobrowolski].
- **Baerlocher & Boulic 2001**, "Parametrization and range of motion of the ball-and-socket joint", in *Deformable Avatars*, Kluwer, pp. 180–190, DOI 10.1007/978-0-306-47002-8_16. They compare known methods and "advocate the use of the swing-and-twist parametrization, that partitions an arbitrary orientation into two meaningful components". They also review two joint-boundary representations "based on singularities". [abstract] — [Springer chapter page](https://link.springer.com/chapter/10.1007/978-0-306-47002-8_16)
- **Korein 1985 and Baerlocher & Boulic 2001** (survey's description): "parameterize realistic joint boundaries of the ball-and-socket joint by decomposing the arbitrary orientation into two components and control the rotational joint limits with spherical polygons". [via survey] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)
- **Wilhelms & Van Gelder 2001**, "Fast and easy reach-cone joint limits", J. Graphics Tools 6(2):27–41, DOI 10.1080/10867651.2001.10487539. This is a fast method for building joint-sinus reach cones on universal and ball-and-socket joints, either interactively or from biomechanics data. Each cone is a spherical polygon on a reach sphere and may be concave or convex and span more than one hemisphere. Twist limits can be set at points inside the cone, and containment is tested in the segment's local frame. [abstract] — [Utah JGT bibliography record](https://ftp.math.utah.edu/pub/tex/bib/idx/jgraphtools/6/2/27-41.html), [Crossref](https://api.crossref.org/works/10.1080%2F10867651.2001.10487539)
- Survey summary: Blow (2002) limits bones to "reach windows" (star polygons), and Wilhelms & Van Gelder use 3D reach cones built from planes. [via survey] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf). Blow 2002 is a Game Developer magazine article, so it is **secondary**.
- **Herda, Urtasun, Fua & Hanson 2003**, "Automatic determination of shoulder joint limits using quaternion field boundaries", Int. J. Robotics Research 22(6). [read]
  - Classic limits "tend to be expressed in terms of hard limits on individual rotation angles that do not account for dependencies between those angles".
  - "In all the cases discussed above, limits for swing and twist are handled independently, even though, in reality, they are correlated."
  - Their method samples valid poses from motion capture and fits "a closed, continuous implicit surface approximation for the quaternion orientation-space boundary", which allows projecting "invalid postures to the closest valid ones".
  - They pick quaternions because they "provide the most robust computational framework for enforcing joint-angle constraints by projection onto the nearest point".
  - Source: [Herda et al. 2003](https://www.cs.utoronto.ca/~urtasun/publications/HerdaUHF03.pdf)
- **Engell-Nørregård, Niebe & Erleben 2010**, "Local joint-limits using distance field cones in Euler angle space". [read, abstract and results]
  - "Joint-limits are often modeled too simple, causing redundancy and allowing unnatural poses."
  - They embed the feasible region as the zero level set of a signed distance field over **Z-Y-Z Euler angles**. This supports "highly nonconvex joint-limits", is editable by animators, and gives constant-time feasibility tests. "The worst case performance of the distance-cones are much better than the box-limits."
  - Source: [Engell-Nørregård et al. 2010](https://erleben.github.io/pubs/2010/engell.noerregaard.ea10/engell.noerregaard.ea10.pdf)
- **FABRIK constraint handling** (Aristidou & Lasenby 2011). A ball joint is split into a "rotational" part (an irregular cone defined by four angles θ1…θ4) and an "orientational" part (twist). The cone limit is enforced by **re-positioning the target point onto the nearest point of a conic section**: a circle if all angles are equal, otherwise an ellipse or parabola. — [FABRIK paper](http://www.andreasaristidou.com/publications/papers/FABRIK.pdf) [read]
- **Limits of local limits**: even with joint limits, "unnatural poses may still be obtained. Joint limits provide no information about the most likely pose." Heuristic solvers "treat each joint's constraint independently with no global constraints". — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]

### Inferences
- **A recommended model for this rig, cheapest first.**
  1. Knee and elbow: scalar hinge angle, clamped to roughly [0°, 150°]. This is what prevents knee reversal.
  2. Hip and shoulder: swing-twist about the bone axis. Swing goes into Grassia's 2D exponential-map plane `(α, β)` with an elliptical limit; clamp by scaling the vector onto the ellipse (a radial approximation of the nearest point is fine). Twist uses an angle interval. Optionally make the twist interval a piecewise-linear function of swing direction, as Wilhelms & Van Gelder allow per-point twist limits and Herda shows coupling.
  3. Spine segments, neck and wrist: small swing ellipses plus small twist intervals.
  4. Clavicle: small swing cone only.
- **Why swing-twist**: a 2D side-view platformer mostly exercises sagittal-plane swing (hip flexion and extension in flips and kicks), so swing limits matter most. Swing-twist keeps the limit test free of gimbal lock even at 90° hip flexion (a tuck salto), where an XYZ Euler box would fail.
- **Singular swing**: the swing-twist singularity sits at a 180° swing. For hips and shoulders, choose the bone's rest axis so that 180° swing lies in the anatomically impossible region (for the shoulder, the classic trick is a rest axis pointing down along the arm). Then the singular configuration is always outside the cone.
- Hierarchical implicit surfaces (Herda) and distance-field cones (Engell-Nørregård) are more accurate but need capture data or sculpting. They are overkill for a stylised 2D platformer.

### Gaps
- I did not read Herda, Urtasun & Fua 2005, "Hierarchical implicit surface joint limits for human body tracking" (Computer Vision and Image Understanding 99(2), 2005 **[unverified venue]**). I read only the 2003 IJRR precursor.
- I could not read the full Baerlocher & Boulic 2001 chapter: the EPFL copy is behind bot protection. Its specific boundary equations and singularity analysis are unverified.
- Engell-Nørregård 2010: the venue was not confirmed. I believe it is a 2010 IEEE robotics and vision conference **[unverified]**.
- Korein 1985 (thesis/book "A geometric investigation of reach", MIT Press) was not consulted directly.

---

## Q3. Which IK solver(s) should be used for legs, arms and spine/whole body, and how should pole-vector (knee/elbow direction) control work?

### Takeaway
Use **analytic two-bone IK** for every limb (legs: hip→knee→ankle; arms: shoulder→elbow→wrist). The bend direction is set by a **swivel angle or pole vector** around the root→effector axis (Tolani et al. 2000; Kallmann 2008; Molla & Boulic 2013). Analytic solvers are exact, constant-time and singularity-free inside the reach space. Add **leg-length softening near full extension** to prevent knee pop (Kovar et al. 2002). For the spine or a whole-body reach, use a **hybrid, sequential** scheme: pelvis/root first, then spine, then analytic limbs (Shin et al. 2001; Kulpa et al. 2005; Unzueta et al. 2008). Survey evidence puts these hybrid schemes among both the fastest and best-quality options. Iterative heuristics (FABRIK, CCD) fit the spine chain or tails. Jacobian DLS/SDLS or strict-priority IK fit only if you need a centre-of-mass task and many simultaneous goals.

### Cited Findings
**Analytic limb IK**
- Two-link closed form (survey eq. 3–4): `θ1 = acos((l1² + x² + y² − l2²) / (2 l1 √(x²+y²)))` and `θ2 = acos((l1² + l2² − (x² + y²)) / (2 l1 l2))`. There are two mirror solutions (elbow up or down) and one must be chosen. — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
- "Analytic solvers are best suited for simple case IK problems, such as isolated arm/legs, with maximum 7 DoF". "The analytical IK solutions usually do not suffer from singularity problems, they offer a global solution, and they are reliable." The downside is poor scalability: a model change needs a re-derivation. — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
- **Tolani, Goswami & Badler 2000**, "Real-time inverse kinematics techniques for anthropomorphic limbs", Graphical Models 62(5):353–388, DOI 10.1006/gmod.2000.0528. It combines analytic and numerical methods for position, orientation and aiming constraints, and the authors claim it is faster and more reliable than inverse-Jacobian and optimisation approaches. It "used the swivel representation to form an analytic solution of human limbs". [abstract + via survey] — [UPenn repository record](https://repository.upenn.edu/hms/112); [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)
- Swivel-angle construction as commonly attributed to Tolani et al. **[unverified: the PDF was unreachable, 404 or 403]**:
  - n̂ = unit(wrist − shoulder). The elbow lies on a circle whose centre c is on the shoulder–wrist axis, with radius R from the law of cosines.
  - Pick a reference vector â, project it into the plane perpendicular to n̂ to get û, and set v̂ = n̂ × û.
  - Then `elbow(φ) = c + R(cos φ·û + sin φ·v̂)`.
  - Joint limits of the shoulder and wrist map to feasible intervals of φ. The survey's citing source mentions Tolani's selection strategies, such as choosing the midpoint of the feasible range.
- **Kallmann 2008**, "Analytical inverse kinematics with body posture control", Computer Animation and Virtual Worlds 19(2):79–91, DOI 10.1002/cav.176. It revises Tolani's formulation "using quaternion algebra, extending the method to automatically determine swivel angles". Its contributions include automatic elbow and swivel determination that accounts for collisions and joint limits (spherical-ellipse limits). Whole-body control interpolates pre-designed key postures as a function of the direction to the goal. [via survey + abstract] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf); [DOI](https://doi.org/10.1002/cav.176)
- **Molla & Boulic 2013**, "Singularity free parametrization of human limbs", MIG '13, DOI 10.1145/2522628.2522649. Its Middle-Axis-Rotation (MAR) parameterisation avoids the ill-conditioned cases of the swivel representation. It is "singularity-free within the limbs' reach space" and "doesn't depend on projecting an extra fixed vector". Each limb joint's limits are expressed through the redundancy of the new decomposition. [abstract] — [EPFL record](https://infoscience.epfl.ch/record/190603). Survey wording: projecting onto a fixed vector "may result in large deviation in the swivel angle". [via survey] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)
- **Knee pop (Kovar, Schreiner & Gleicher 2002)**. From the law of cosines `l² = lt² + ls² − 2 lt ls cos θ`, we get `dl/dθ = lt ls sin θ / l`, which "drops to zero" as the leg straightens. So "small changes in leg length can require comparatively large changes in knee angle". The result is "an unnaturally fast extension/contraction of the knee, which we term a 'knee pop'". This "is fundamental to the geometry of the leg". Their fix is to let the leg **stretch slightly**: "sometimes a smooth change to limb length is the best way to avoid a sharp change in joint position or orientation". All footplant constraints are solved "using an analytic IK algorithm". — [Kovar et al. 2002](https://research.cs.wisc.edu/graphics/Papers/Gleicher/Mocap/cleanup.pdf) [read]

**Iterative heuristics**
- **FABRIK** (Aristidou & Lasenby 2011, "FABRIK: A fast, iterative solver for the Inverse Kinematics problem", Graphical Models 73:243–260, DOI 10.1016/j.gmod.2011.05.003). [read] Algorithm, with joints p1 (root) … pn (end), lengths dᵢ = |pᵢ₊₁ − pᵢ| and target t:
  0. If |t − p1| > Σdᵢ, the target is unreachable: stretch the chain toward t.
  1. Forward pass: set pₙ ← t. For i = n−1…1: rᵢ = |pᵢ₊₁ − pᵢ|, λᵢ = dᵢ/rᵢ, pᵢ ← (1−λᵢ)pᵢ₊₁ + λᵢpᵢ.
  2. Backward pass: set p1 ← base b (or the desired root position). For i = 1…n−1: λᵢ = dᵢ/|pᵢ₊₁ − pᵢ|, pᵢ₊₁ ← (1−λᵢ)pᵢ + λᵢpᵢ₊₁.
  3. Repeat until |pₙ − t| < tolerance.
  - Source: [FABRIK paper](http://www.andreasaristidou.com/publications/papers/FABRIK.pdf)
- FABRIK Table 1, averaged over 20 runs, single 10-joint chain, Matlab:

  | Method | Reachable target: iterations | Reachable target: time per iteration | Unreachable target: iterations |
  |---|---|---|---|
  | FABRIK | 15.5 | 0.86 ms | 67.6 |
  | CCD | 26.3 | 4.69 ms | 390 |
  | Jacobian transpose | 1311 | 9.90 ms | 6549 |
  | Jacobian DLS | 999 | 10.49 ms | 2882 |
  | Jacobian SVD-DLS | 809 | 11.50 ms | 2808 |
  | Triangulation | 1 | 57.47 ms | 1 |

  These are Matlab timings, so only the relative values are meaningful. — [FABRIK paper](http://www.andreasaristidou.com/publications/papers/FABRIK.pdf) [read]
- FABRIK limitations (survey):
  - "Solves the IK problem in position space … joint orientations are dealt with in a separate step", so it "demonstrates less continuity under orientation constraints".
  - The constrained version can **deadlock** when the chain is short and joints near the end effector have strict limits. The authors resolve this by random perturbation.
  - Like CCD, it cannot "integrate global model constraints".
  - Source: [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
  - Its convergence when the target is reachable is proven in Aristidou, Chrysanthou & Lasenby 2016 [via survey].
- **CCD** (Wang & Chen 1991; Kenwright 2012, "Inverse Kinematics – Cyclic Coordinate Descent (CCD)", J. Graphics Tools 16(4):177–217 [bibliographic record only]).
  - Strengths: "very simple … requiring only a dot and cross product", numerically stable, linear in the DOF count.
  - Weaknesses: "it tends to overemphasize the movements of the joints closer to the end effector", it "may generate large angle rotations … erratic discontinuities and oscillations", near-base targets can make the chain "form a loop, rolling and unrolling itself", and high-accuracy targets cause "slow zigzag motion".
  - Kenwright added biasing and damping factors.
  - Sources: [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]; [JGT record](https://ftp.math.utah.edu/pub/tex/bib/idx/jgraphtools/16/4/177-217.html)

**Jacobian family** (Buss, "Introduction to inverse kinematics with Jacobian transpose, pseudoinverse and damped least squares methods", unpublished technical notes, 2004, revised 7 Oct 2009; the author states "there are no plans to publish it", so it is **not peer-reviewed**). [read] — [Buss notes](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/iksurvey.pdf)
- Jacobian transpose: `Δθ = α Jᵀe`, with `α = ⟨e, JJᵀe⟩ / ⟨JJᵀe, JJᵀe⟩`. Theorem: ⟨JJᵀe, e⟩ ≥ 0, so a small enough α always reduces the error.
- Pseudoinverse: `Δθ = J†e`. It is "unstable near singularities" and "worked very poorly whenever the target positions were out of reach".
- DLS (Levenberg–Marquardt; Wampler 1986; Nakamura & Hanafusa 1986): it minimises `‖JΔθ − e‖² + λ²‖Δθ‖²`, giving `Δθ = Jᵀ(JJᵀ + λ²I)⁻¹e`. This needs only an m×m solve (m = 3 × number of effectors). In SVD form, `Δθ = Σ σᵢ/(σᵢ² + λ²) vᵢuᵢᵀe`, which behaves like the pseudoinverse when σᵢ ≫ λ and goes to 0 as σᵢ → 0.
- λ trade-off: when λ was tuned for minimum error "there was a lot of oscillation and shaking", so λ had to be raised "until unwanted oscillation became very rare (but at the cost of accuracy)".
- **Target clamping**: `eᵢ = ClampMag(tᵢ − sᵢ, Dmax)`. "Setting Dmax to be approximately half the length of a typical link works well". For targets that jump, use a per-effector `Dmax,i = dᵢ + Dmax`. Clamping lets DLS use a smaller λ and converge faster.
- Recommendations: Jacobian transpose for a single end effector (fast and simple); DLS for multiple effectors. "It is almost always a good idea to clamp the maximum angle change in a single update." Stretched, unreachable targets put the chain near a singularity and make it "shake or jitter".

**SDLS** (Buss & Kim, "Selectively damped least squares for inverse kinematics", preprint dated 25 Oct 2004; published in J. Graphics Tools 10(3), 2005 **[venue from memory, unverified]**). [read] — [Buss & Kim SDLS](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/SdlsPaper.pdf)
- Damping is applied per singular vector: `Nᵢ = Σⱼ‖uⱼ,ᵢ‖`, `Mᵢ` = the aggregate end-effector motion caused by that singular direction, and `γᵢ = min(1, Nᵢ/Mᵢ)·γmax`, with γmax typically π/4.
- Each component is clamped with ClampMaxAbs (the max-norm), and the sum is clamped again to γmax.
- With unreachable targets, "SDLS converged in fewer iterations than the DLS methods, but often to a configuration slightly more distant from the targets".

**Survey comparison for humanoids** (Aristidou et al. 2018). [read] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)
- Jacobian methods on humanoids "generally produce oscillating motion with discontinuities and jerky movements, especially when the clamping … allows large steps … or when the limbs are near singular postures". DLS and SDLS "perform well in terms of jerkiness and singularity issues, but are computationally expensive".
- Unzueta et al. 2008 (Sequential IK, Graphical Models) compared the Jacobian variants, CCD, Kulpa et al., Priority IK and Tolani et al. "CCD and the hybrid methods (SIK, Kulpa et al. and Tolani et al.) are computationally more efficient than other methods, while in terms of reconstruction quality, SIK, Priority IK, Kulpa et al. and Tolani et al. methods give the best results." [via survey]
- SIK order: "starts from the configuration of the spine … Then … the clavicles. Finally … an analytic IK method is incorporated to situate each of the limb positions". [via survey]
- Shin et al. 2001 split full-body IK into root position, then body posture (numerical), then limb posture (closed form). Kulpa et al. 2005 extended this with **centre-of-mass control**, applying solvers separately to head, arms, legs and trunk. [via survey]
- For cartoony or superhero motion, data-driven IK is unsuitable. "It is necessary to consult alternative methods by defining well-constrained hybrid solutions that operate in a hierarchical and sequential fashion." [read]

**Priorities and centre of mass**
- Baerlocher & Boulic 2004, "An inverse kinematics architecture enforcing an arbitrary number of strict priority levels", The Visual Computer 20(6):402–417, DOI 10.1007/s00371-004-0244-4. This is a recursive, local method for any number of strict priority levels among conflicting constraints, with "moderate cost" suitable for interactive posture control. [abstract] — [dblp record](https://dblp.uni-trier.de/rec/journals/vc/BaerlocherB04.html)
- Priority vs weighting: "The priority approach verifies the most important task first and tries to reach the others only if possible … while the weighted approach finds a compromise solution using a weighted sum." [read] — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)
- Boulic, Mas & Thalmann 1996, "A robust approach for the control of the center of mass with inverse kinetics", Computers & Graphics 20(5):693–701, DOI 10.1016/S0097-8493(96)00043-X. It extends IK with mass distribution so the centre of mass of a figure in single support can be position-controlled. Main and secondary tasks are combined, cascading balance with goal-directed behaviours. [abstract] — [EPFL record](https://infoscience.epfl.ch/record/98832)

### Inferences
- **Legs.** Two-bone analytic IK from the hip to the ankle target, with these details:
  - Knee direction comes from a pole vector defined in **pelvis space** (for example pelvis-forward rotated by a per-leg splay), not world space. Mid-salto or mid-cartwheel, "forward" in world space flips, and a world-space pole would flip the knee. This is my reasoning, not from a paper.
  - When the pole direction becomes nearly parallel to the hip→ankle axis, fall back to the previous frame's bend plane. This is the projection ill-conditioning that Molla & Boulic address.
  - Clamp the `acos` arguments to [−1, 1], and clamp the target distance to `(l1 + l2)·(1 − ε)` or soften it with a smooth curve. Alternatively allow ~1–3 % stretch as Kovar et al. do, which prevents knee pop.
  - Then rotate the foot (ankle, toe) by the terrain-alignment rule in Q4.
- **Arms.** The same two-bone solver for wall plants and bat swings. Elbow pole in chest space: for a forearm planted on a wall, point the elbow away from the wall; for the bat swing, keep the elbow down. Optionally rotate the clavicle first so the shoulder→target distance is within reach, as SIK solves the clavicles before the limbs.
- **Spine and neck** (3 segments + neck + head). The chain is short and mostly needs "lean toward the target / keep the head level", so it does not need a general solver. Distribute a desired chest rotation over the segments by fixed weights, in log space with clamping per segment by its swing-twist limits. If a positional spine goal is needed (chest to a wall point), FABRIK with fixed iteration count (for example 4–8) and a final orientation pass suffices for 4–5 joints.
- **Whole body / balance.** A sequential pipeline: (1) pelvis position and orientation from the locomotion model and the foot-height solution (Q4); (2) spine; (3) clavicles; (4) analytic limbs; (5) feet and toes. Add a CoM-correction step (shift the pelvis horizontally toward the support polygon) only if balance artefacts are visible. Full Baerlocher-Boulic priority IK or inverse kinetics is an option to keep in reserve, not a requirement.
- **Determinism.** Analytic solvers are fixed-cost and branch-light, and FABRIK/CCD with a fixed iteration count is deterministic. Avoid "iterate until tolerance" loops. Use the same float operation order on every platform, which is a C++ concern.

### Gaps
- I could not access the Tolani 2000 full text (UVic copy 404, Penn redirect, UPenn repository 403). The swivel-angle circle equations and the φ-selection strategies above are from background knowledge and secondary mention. **[unverified]**
- I could not access the full texts of Kallmann 2008, Molla & Boulic 2013 or Baerlocher & Boulic 2004; only abstracts and survey summaries.
- Kenwright 2012 CCD paper: only the bibliographic record was found. Its specific damping and biasing formulas are described only through the survey.
- I found no peer-reviewed study quantifying knee pop for **procedural** (non-mocap) locomotion. "Soft IK" (smooth extension remapping) is a known game-industry technique, but I found no peer-reviewed source for it in this session.

---

## Q4. How should feet be placed on uneven terrain in a procedural system (pelvis height, contact detection, heel/toe roll, no sliding or penetration)?

### Takeaway
The best-documented real-time recipe is Johansen 2009, building on Kovar et al. 2002 and Chung & Hahn 1999:
1. Predict the next footprint and raycast heel and toe onto the ground.
2. Represent the foot as a **footbase** (heel–toe segment kept parallel to the ground) with a heel/toe "balance" pivot.
3. Compute **pelvis height** from per-leg sphere–vertical-line intersections ("desired" vs "max" hip height), blended so no leg hyper-extends.
4. Align the foot to the ground in stance, keep its animated ankle rotation in flight, and interpolate during heel and toe roll.

Kovar et al. 2002 supply the root-adjust, analytic leg IK, slight stretch and C¹ blend-in/out procedure that guarantees no footskate.

### Cited Findings
**Johansen 2009**: R. S. Johansen, "Automated Semi-Procedural Animation for Character Locomotion", MSc thesis, Aarhus University (a thesis, not a journal paper). [read] — [Johansen 2009](http://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)
- **Footbase** is "a single combined heel and toe constraint". It is "a line segment that has the same length as the foot and which is always parallel to the ground below the foot. Depending on whether the heel or toe is closer to the ground, the foot touches the footbase with either the heel or toe" (Fig. 4.4).
- A per-sample **balance** value (≈0 when the heel is lower, ≈1 when the toe is lower) comes from an arctan of `(heelHeight − toeHeight)/footLength`, shifted by +0.5 (eq. 4.5; the exact scaling constant was garbled in extraction). The footbase position is then a balance-weighted mix of heel-based and toe-based positions (eq. 4.6).
- **Keytimes** are detected automatically from heel and toe height trajectories: stance time ("when the leg is standing most firmly and neutrally on the ground"), foot-lift, foot-off, foot-strike and foot-land. The foot-strike heuristic uses heights within 10 % of the global minimum, because "analysis based on gradient changes alone proved to be fragile".
- **Ground query**: "two raycasts are used for each foot … corresponding to the heel and toe positions", with checks for "valid degrees of steepness and that any ground is hit there at all". Footprints are predicted from the current position, velocity, orientation and rotational velocity of the character, in the spirit of Forsyth 2004 (a game-industry source, secondary).
- **Swing trajectory**: like Chung & Hahn 1999, it seeks a foot trajectory that "clears the terrain with minimal energy". For efficiency it uses only the previous and next footprint positions and their surface normals. A **supporting ground height** trajectory (the weighted average of footprint heights, weighted toward grounded feet) forces a swinging foot to lift at least to that height.
- **Hip/pelvis height** (Section 7.4.2):
  - For each leg, intersect a vertical line through the original hip with two spheres centred at the new ankle. A sphere with radius equal to the original hip–ankle distance gives `h_desired` (keeps the leg's bend). A sphere with radius equal to the full leg length gives `h_max` (fully stretched).
  - With `h_desiredmin`, `h_desiredavg` and `h_maxmin` taken over the legs: `mintoavg = h_desiredavg − h_desiredmin`, `mintomax = h_maxmin − h_desiredmin`, and `hipoffset = h_desiredmin + (mintoavg·mintomax)/(mintoavg + mintomax)` (eqs. 7.15–7.17).
  - Rationale: averaging alone can hyper-stretch a leg, and `min(h_desiredavg, h_maxmin)` "would produce second-order discontinuities". "Making a leg be more bended than in the original motion is less likely to produce undesirable artifacts than if it is made to be more stretched."
  - "No horizontal adjustments to the root bone position are made."
- **Foot alignment** (Section 7.4.3):
  - Stance phase: "ground surface based alignment". The foot rests flat on the ground "regardless of the slope".
  - Flight phase: "ankle joint rotation based alignment". Keep the local ankle rotation from the source motion, consistent with Chung & Hahn's observation that the ankle is near neutral at foot-strike and foot-off.
  - Foot-roll phases: interpolate between the two. Rolls are given a minimum duration, because zero-length rolls "produce bad looking results".
  - Procedure: move the foot to its footbase, solve leg IK, apply the original ankle local rotation, re-place the foot on the footbase, and solve IK again.
- Johansen used "only a simple inverse kinematics solver … which will not be described in details". Stated limitation: only cyclic walk and run example motions on flat ground are supported as input.
- Johansen's summary of related work [via thesis]:
  - Chung & Hahn 1999 is "a fully procedural method". Foot trajectories between footprints use Bézier curves "with control points raised just enough to clear the uneven terrain", and "the height of the hips was based on the current support leg".
  - Sun & Metaxas 2001 is a hybrid of example motions and biomechanics-based procedural methods "to generate uneven terrain locomotion with adjustable gait parameters".
  - Lee & Shin 1999 introduced per-frame IK plus filtering (PFIK+F), which Gleicher 2001 judged to have many benefits but whose quality is sensitive to filter parameters.

**Kovar, Schreiner & Gleicher 2002**, "Footskate cleanup for motion capture editing", Proc. ACM SIGGRAPH/Eurographics SCA 2002, DOI 10.1145/545261.545277. [read] — [Kovar et al. 2002](https://research.cs.wisc.edu/graphics/Papers/Gleicher/Mocap/cleanup.pdf)
- Algorithm:
  1. Determine a position for each plant constraint (the joint position averaged over the constrained frames, "projected onto the ground (which may or may not be flat)").
  2. For each constrained frame, compute ankle positions and orientations satisfying the constraints ("chopping off" the foot).
  3. Calculate the root position so the ankles are reachable by extending the legs, moving the root "by the smallest amount that makes the target ankle positions reachable". This is balanced against smoothness, so targets may be slightly out of reach.
  4. Adjust each leg so the ankle reaches its target, "as much … as possible" by joint rotation. The leg **length** is adjusted in some cases "to avoid sharp changes in orientation".
- A footplant constrains "either the heel or the ball". The foot (ankle + heel + ball) is rigid.
- Penetration fixes: "we adjust … by the smallest rotation about the constrained joint that places the unconstrained joint above the floor". The toe is fixed with "the smallest positive rotation that places the toe above the floor".
- Continuity: IK adjustments are blended off with α(t), where α(0) = 1, α(1) = 0 and α′(0) = α′(1) = 0, giving C¹ continuity when a constraint turns on or off.
- The method is "stable for near-singular joint configurations and degrades smoothly as the distance from a footplant constraint grows". It needs a short look-ahead window (L frames), and "larger neighborhoods provide smoother results at the expense of more computation and, for online applications, greater delay".
- Caveat: automatic plant detection "can be unreliable", and incorrectly labelled constraints cause feet to "slide into a plant or appear stuck to the ground too long". On non-flat terrain the algorithm "does not adapt other motion qualities like how the character's weight is loaded".
- Open-source C++ implementation (BSD-style), which also works for arms: [Footskate Solver page](https://research.cs.wisc.edu/graphics/Gallery/FootskateSolver)

**Contrast** (Johansen on Kovar): Kovar "moves the root bone only enough to ensure that the ankle positions can only just be reached by fully extending the legs, and even then it sometimes require a small amount of stretching". Johansen instead tries to preserve the original knee bend. [read] — [Johansen 2009](http://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf)

### Inferences
- **For this platformer** (steps up to ~56 cm, slopes), a minimal robust loop per frame, reasoned from the sources above:
  1. The locomotion model proposes the next footprint from velocity and phase. Raycast heel and toe there (in 2D side view, a downward ray at two x positions), and reject surfaces that are too steep.
  2. Stance foot: lock its world position at foot-land until foot-lift, so it cannot slide. Align the footbase to the ground normal (or the heel–toe hit line) and solve leg IK.
  3. Swing foot: a curve from the last to the next footprint, lifted above the supporting ground height and above any step edge in between. In 2D, a sampled max-height test along the path is cheap.
  4. Pelvis height: Johansen's formula. It is smooth, never hyper-extends a leg, and prefers bending over stretching. For a 56 cm step this automatically lowers the pelvis while the trailing leg is still low.
  5. Leg IK (Q3) with a small stretch allowance or soft clamp. Then the toe joint: rotate the toe to stay above ground (Kovar's smallest-rotation rule) and bend it during heel-off.
  6. Blend IK weight in and out with a C¹ ease (Kovar's α), driven by contact phase rather than per-frame contact detection, to avoid flicker.
- **Contact detection**: in a procedural system the gait phase already defines stance and flight, so heuristic detection (Johansen's height threshold) is needed only for blended or data-driven motion. For jumps and landings, define contact by "foot within ε of the ground and downward velocity ≤ 0", with hysteresis.
- **Wall jumps / forearm plants**: treat them like footplants (Kovar's solver handles arms the same way). Lock the contact point, set the root from the reachable spheres, solve the arm or leg analytically, and blend with C¹.

### Gaps
- I did not read Sun & Metaxas 2001 ("Automating gait generation", SIGGRAPH 2001) or Chung & Hahn 1999 ("Animation of human walking in virtual environments", Computer Animation '99) directly. Their content is reported only via Johansen's thesis.
- I found no peer-reviewed paper specifically on pelvis-height adaptation for **large steps** (around 50 cm or more) beyond Johansen. His examples cover stairs and terrain but not quantified step heights.
- Industry practice (GDC talks on foot IK and pelvis adjustment, such as Ubisoft "IK Rig" or "Overgrowth" procedural animation) was not researched here and would be secondary in any case.
- Ikemoto, Arikan & Forsyth 2006 ("Knowing when to put your foot down") and Le Callennec & Boulic 2006 (constraint detection) are known candidates for contact detection but were not verified in this session.

---

## Q5. Which method fits a ~22-bone, real-time, deterministic, portable C++ character? What are the costs, failure modes, and fixes?

### Takeaway
A **hybrid, sequential, mostly analytic** pipeline fits best. Quaternion storage with log-space parameters, swing-twist and hinge limits, analytic two-bone limbs with pose-space pole vectors, a light spine distributor or fixed-iteration FABRIK, and the Johansen/Kovar foot-and-pelvis logic. This is constant-time, has no matrix inversions, and avoids the documented failure modes of Jacobian methods (oscillation, jitter near singularities, tuning of λ) and of CCD (uneven motion distribution, chain rolling). The literature ranks hybrid analytic schemes as the most efficient and among the best in quality for humanoids.

### Cited Findings
- Hybrid and analytic methods are both efficient and high-quality on humanoids (Unzueta et al. 2008 comparison, via survey). Analytic methods suit isolated limbs of up to 7 DOF. "Heuristic methods are more attractive if the computational cost is of major significance", while "Jacobian methods can be a good choice in cases where biomechanical laws, priorities and weighted constraints are important". — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
- Jacobian methods are now "of less interest in the computer graphics community since modern real-time interactive environments require control of complex multi-chain characters in a fast and realistic way". — [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
- Relative cost per FABRIK Table 1: FABRIK 0.86 ms per iteration and 15 iterations, vs CCD 4.69 ms per iteration and 26 iterations, vs DLS 10.5 ms per iteration and about 1000 iterations, for a 10-joint chain in Matlab. FABRIK's "computational time changes little when the kinematic chain increases", unlike CCD. — [FABRIK paper](http://www.andreasaristidou.com/publications/papers/FABRIK.pdf); [Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf) [read]
- Buss's C++ timings (2.8 GHz Pentium): the Jacobian transpose and DLS ran in microseconds per update for 6×7 and 12×16 Jacobians. The table was garbled in extraction; the reported values were in the ~1–20 µs range. — [Buss notes](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/iksurvey.pdf) [read; exact per-method values uncertain]
- Failure modes and documented fixes:

  | Failure mode | Fix in the literature |
  |---|---|
  | Jacobian oscillation / jitter near singularities and with unreachable targets | Clamp the target (`ClampMag`, Dmax ≈ half a link length), use DLS or SDLS damping, and clamp the per-step angle change ([Buss notes](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/iksurvey.pdf); [Buss & Kim](https://mathweb.ucsd.edu/~sbuss/ResearchWeb/ikmethods/SdlsPaper.pdf)) |
  | Knee pop near full extension (geometric, dl/dθ → 0) | Allow slight smooth leg stretch and C¹ blending ([Kovar et al. 2002](https://research.cs.wisc.edu/graphics/Papers/Gleicher/Mocap/cleanup.pdf)) |
  | Swivel-angle ill-conditioning from projecting a fixed reference vector | MAR parameterisation ([Molla & Boulic 2013](https://infoscience.epfl.ch/record/190603), abstract) |
  | CCD rolling and unrolling, joints near the effector overused, zigzag | Prefer FABRIK, or add damping/biasing per Kenwright ([Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)) |
  | Constrained-FABRIK deadlock on short, strictly limited chains | Random perturbation ([Aristidou et al. 2018](http://www.andreasaristidou.com/publications/papers/IK_survey.pdf)) |
  | Gimbal lock (Euler) | Quaternions or exponential map. Exponential-map wrap at 2π: dynamic reparameterisation ([Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)) |
  | Quaternion antipodality in blends | Enforce non-negative dot products ([Kavan et al. 2008](https://users.cs.utah.edu/~ladislav/kavan08geometric/kavan08geometric.pdf); [Grassia 1998](https://www.cs.cmu.edu/~spiff/moedit99/expmap.pdf)) |

### Inferences
- **Proposed per-frame budget**, my estimate and not from a paper:
  - About 4 two-bone analytic solves (2 legs, plus up to 2 arms when planted or aiming), each a handful of sqrt, acos and quaternion operations.
  - One spine distribution over 4–5 joints.
  - About 22 swing-twist limit clamps.
  - 2–4 raycasts.
  - This is well under 0.1 ms on any modern CPU. Jacobian/SVD machinery is unnecessary.
- **Robustness checklist for the C++ port**, derived from the failure modes above:
  1. Clamp every `acos`/`asin` argument.
  2. Soft-clamp limb reach (or allow 1–3 % stretch) to avoid knee pop.
  3. Define pole vectors in a body frame (pelvis for legs, chest for arms). Fall back to the last valid bend plane when the pole is nearly collinear with the limb axis.
  4. Store knee and elbow as hinge angles with limits, so a backward bend cannot be represented.
  5. Hemisphere-align quaternions before any blend.
  6. Run iterative solvers with a fixed iteration count, never until a tolerance, for determinism.
  7. Blend IK weights with C¹ eases tied to gait phase.
  8. Keep root rotation through flips and cartwheels as an integrated quaternion. Apply foot and hand IK only while in contact.
- **When to escalate**: if later you need simultaneous strict goals, such as both feet planted plus a hand on the wall plus the CoM over support during a wall-jump wind-up, add a small DLS/priority solver on the pelvis and spine only (Baerlocher & Boulic 2004 strict priorities, Boulic et al. 1996 CoM). Keep analytic limbs as the final pass, mirroring the SIK, Shin et al. and Kulpa et al. structure.
- **2D projection**: because the view is a side view, out-of-plane errors (hip abduction, knee swivel) are mostly invisible, while in-plane errors (knee pop, foot penetration, sliding) are very visible. Prioritise the knee-pop softening, footbase alignment and stance locking over anatomical precision of the twist limits.

### Gaps
- I found no peer-reviewed benchmark of these methods in native C++ on modern hardware. The Matlab numbers (FABRIK) and 2004-era Pentium numbers (Buss) are only indicative.
- I found no paper evaluating cross-platform floating-point determinism of IK solvers. The determinism advice here is engineering reasoning, not literature.
- Full texts of Unzueta et al. 2008, Kulpa et al. 2005 and Shin et al. 2001 were not read. Their comparative claims come through the Aristidou et al. survey only.
- Survey bibliographic note: the PDF I read carries DOI 10.1111/cgf.13310 and the header "Volume 00 (2017)", which is the early-view version. The final issue (believed to be CGF 37(6):35–58, 2018) is **[unverified]**.
