# Biomechanics of striking (bat swing, one-handed implements) and throwing, for procedural swing and throw generators

Scope note: written for a procedurally animated 175 cm athletic female character, bat (~84 cm, ~0.9 kg) in the RIGHT hand (one-handed swings), ~1 kg glass bottle thrown with the LEFT hand; 3D skeleton projected to a 2D side view; swings standing, running and airborne.
Evidence status: the two-handed baseball data and the overhand pitching data are solid and peer-reviewed. Evidence on **one-handed bat swings is essentially absent**. Proxies used: the one-handed tennis backhand, choke-up batting, and the long-axis rotation literature. Throwing evidence for **~1 kg objects, bottles or grenades was not found**. Proxies used: handball throws (female data available) and baseball pitching (male and female). Values marked "UNVERIFIED (recall)" in the Gaps sections come from memory and were not confirmed by a source in this session.

---

## 1. Two-handed batting biomechanics (baseball and softball): phases, peak segment velocities, timing, stride and weight shift

### Takeaway
The adult baseball swing begins with a load (weight shifted to the rear foot plus trunk coil) and a stride. After front-foot contact the front leg braces (front-foot force ≈123% of body weight). The pelvis peaks first (≈700 deg/s), then the upper torso (≈850–940 deg/s), and the bat last (≈30–31 m/s linear; ~2000 deg/s angular in one small study). In female collegiate softball, the bat's angular velocity grows most in the window from ~135° to ~30° of bat rotation before impact. Wrist roll runs from ~60–75° to ~20° before impact. Bat angular velocity peaks just before impact.

### Cited Findings
- **Welch, Banks, Cook & Draovitch 1995** (J Orthop Sports Phys Ther 22(5):193–201, DOI 10.2519/jospt.1995.22.5.193, PMID 8580946):
  - 3D kinematic and kinetic description of the adult swing.
  - The swing starts with a weight shift to the rear foot and a build-up of trunk coil; the front foot then produces ≈123% of body weight.
  - Peak hip (pelvis) angular velocity ≈714 deg/s, followed by peak shoulder (upper trunk) angular velocity ≈937 deg/s.
  - Maximum bat linear velocity ≈31 m/s.
  - Sources: [Europe PMC abstract](https://doi.org/10.2519/jospt.1995.22.5.193); [PubMed](https://pubmed.ncbi.nlm.nih.gov/8580946/)
- **Escamilla et al. 2009a, "A comparison of age level on baseball hitting kinematics"** (J Appl Biomech 25(3):210–218, DOI 10.1123/jab.25.3.210). Twelve skilled youth hitters (12–17 y) vs 12 adult hitters (college/pro, 20–26 y):
  - Adults had a higher peak upper-torso angular velocity (857 vs 717 deg/s) and higher bat linear velocity at contact (30 vs 25 m/s).
  - Adults took significantly longer in both the stride phase and the swing phase.
  - Adults kept the pelvis more open at lead-foot-off. Their upper torso was more open when the hands started forward but more closed at bat–ball contact.
  - Adults also had greater lead-knee flexion and extension ranges.
  - The pelvis value was not given in the abstract.
  - Sources: [DOI](https://doi.org/10.1123/jab.25.3.210); [Sacramento State record](https://scholars.csus.edu/esploro/outputs/journalArticle/A-Comparison-of-Age-Level-on/99257847088101671)
- **Escamilla et al. 2009b, "Effects of bat grip on baseball hitting kinematics"** (J Appl Biomech 25(3):203–209, DOI 10.1123/jab.25.3.203), 14 adult hitters:
  - The choke-up grip shortened stride time and swing time and reduced pelvis and torso rotation.
  - It also reduced bat linear velocity at contact, so a choke-up does not give a faster bat.
  - Source: [DOI](https://doi.org/10.1123/jab.25.3.203)
- **Small-sample ISBS conference study** of university baseball hitters (n = 3): peak angular velocities followed a systematic pelvis → trunk → bat order, at about 389, 601 and 1953 deg/s. *Secondary: seen only as a search-engine summary; the page was not fetched. Treat as indicative.* — [ISBS Proceedings (Konstanz OJS)](https://ojs.ub.uni-konstanz.de/cpa/article/view/6368/5737)
- **Milanovich & Nesbit 2014, "A three-dimensional kinematic and kinetic study of the college-level female softball swing"** (J Sports Sci Med 13(1):180–191; PMC3918556). Subjects: 14 female collegiate players, height 1.65 ± 0.06 m, mass 62.4 ± 7.8 kg, 12.3 ± 4.4 years of experience. Source for all items below: [JSSM full text](https://jssm.org/jssm-13-180.xml>Fulltext)
  - **Phase 1:** swing initiation to ~135° of bat rotation before impact. The hand-path radius increases and angular velocity grows least.
  - **Phase 2:** ~135° to ~30° before impact. The hand-path radius decreases (hands pulled inward) and angular velocity grows most.
  - **Phase 3:** ~30° before impact to impact. Angular velocity growth tapers off.
  - **Wrist roll** starts ~60–75° before impact and reaches its maximum ~20° before impact, "when the wrists line up".
  - Bat swing angular velocity peaks just before impact for most subjects.
  - **Work and power:**
    - Linear-to-angular work ratio ≈3:1; power ratio ≈2:1.
    - Peak bat kinetic energy ≈85–90% of the work done by the batter.
    - Total work is similar across subjects until ~60° before impact, then rises steeply.
    - Total power peaks ~30° before impact; linear power peaks ~45° and angular power ~20° before impact.
  - **Arms vs wrists:** the arms mainly apply the interaction *force* (linear work); the wrists mainly apply the interaction *torque* (angular work).
  - The swing is "a highly coordinated and individual three-dimensional motion", with large differences between subjects.
- **Softball tee vs front-toss hitting** (collegiate softball): front-side knee flexion, trunk lateral flexion, and pelvis and trunk rotation differ between conditions. Qualitative only in the snippet retrieved. — [PMC7857448](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7857448/)
- **Batter's time budget:** a pitched ball takes about half a second to reach home plate (Escamilla 1998, cited in Seroyer et al. 2010). — [Seroyer et al. 2010, Sports Health, PMC3445080](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080/)

### Inferences
- **Sequencing template (two-handed, adult):**
  - Load: weight back, trunk coil (pelvis and shoulders rotated away from the target).
  - Stride: front foot steps; the pelvis stays relatively closed but starts opening around front-foot contact.
  - Brace: the front leg extends and takes >100% body weight.
  - Rotation: pelvis peak (~700 deg/s) → upper torso peak (~850–940 deg/s) → arms → wrist roll → bat peak just before contact.
  - The ratio of upper-torso to pelvis peak ≈1.3 (937/714). Use this as a speed-gain factor per proximal-to-distal stage.
- **Bat-tip path parameterised by bat angle remaining to impact, θ** (from Milanovich & Nesbit), well suited to a hitbox generator:
  - θ ≥ 135°: hands move outward on a growing radius; the bat barely accelerates. This reads as the "lag / bat behind the head" pose.
  - 135° → 30°: hands are pulled in on a shrinking radius while the bat whips around. This is the main acceleration window and the critical hitbox-sweep window.
  - Wrist roll (forearm rotation / wrist "line-up") from 60–75° to ~20°.
  - Contact at θ = 0, with bat angular velocity at or near its peak.
  - Follow-through: the bat decelerates over the following ~90–180° (no source for the follow-through extent; tuning value).
- **Duration estimate** (inference): about 180–220° of bat rotation at an average of about half the peak angular velocity (~1000 deg/s) gives a forward-swing time of ~0.18–0.22 s from swing start to contact. This is consistent with the user's prior of ~0.15–0.2 s from stride-foot contact to contact. Treat it as a derived estimate, not a measurement.
- **Character scaling:** the female collegiate softball sample (1.65 m, 62 kg) is the best-matched population with data. Bat speeds for female softball were not retrieved, but adult female values are likely lower than the adult male baseball 30–31 m/s (no number verified).

### Gaps
- Millisecond phase durations (stride phase, time from stride-foot contact to ball contact) were not retrieved from Welch 1995 or Escamilla 2009. Only the direction "adults take longer" is verified.
  - UNVERIFIED (recall): commonly cited values are ~0.15–0.20 s from front-foot contact to contact and ~0.5 s for the whole stride + swing. Verify before citing.
- Peak pelvis velocity in Escamilla 2009a, and arm/elbow/wrist peak angular velocities in batting: not retrieved.
- Fleisig et al. 2002 "Kinematics of baseball hitting" (ISBS), Shaffer et al. 1993 batting EMG, Szymanski et al., and Flyger et al. 2006 softball batting were **not found or not fetched**. No female softball peak pelvis/trunk angular velocities were retrieved. The Milanovich & Nesbit tables (bat speed, bat inertia) were not in the fetched text.
- Lead- vs trail-arm roles in the two-handed swing were not quantified in any retrieved source.

---

## 2. Kinetic chain / summation of speed: sequencing rules and timing offsets

### Takeaway
In striking and throwing, segment angular velocities typically peak proximal to distal: pelvis → trunk → upper arm → forearm → hand/implement. A proximal segment decelerates while the next distal segment accelerates (motion-dependent interaction). Long-axis rotations (humeral internal rotation, forearm pronation) peak **last**, at or even just after impact or release. In team-handball throwing, a strict proximal-to-distal order holds for **movement onsets** but not for the timing of all peak velocities. A generator should therefore stagger **onsets** robustly and let distal peaks cluster close to impact or release.

### Cited Findings
- **Putnam 1993** (J Biomech 26 Suppl 1:125–135, DOI 10.1016/0021-9290(93)90084-r):
  - Review of striking and throwing. Segment angular velocities are the most useful description of proximal-to-distal sequencing.
  - Motion-dependent interactions between segments (not only joint moments) explain the timing.
  - The proximal segment's deceleration accompanies the distal segment's acceleration.
  - Source: [DOI](https://doi.org/10.1016/0021-9290(93)90084-r)
- As summarised by Seroyer et al. 2010, citing Putnam 1993: "Each segment starts as the adjacent proximal segment reaches top speed", ending with the most distal segment at top speed. — [Seroyer et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080/)
- **Marshall & Elliott 2000** (J Sports Sci 18(4):247–254, DOI 10.1080/026404100364983):
  - In the tennis serve and squash forehand, upper-limb long-axis rotations (humeral internal/external rotation, forearm pronation/supination) peak late in the stroke.
  - Classic planar proximal-to-distal models therefore miss a major source of racquet speed.
  - Source: [DOI](https://doi.org/10.1080/026404100364983)
- **van den Tillaar & Ettema 2009** (J Sports Sci 27(9):949–955, DOI 10.1080/02640410902960502), handball penalty throw, 11 experienced players:
  - A proximal-to-distal sequence appeared **only in the onset of joint movements**.
  - It did **not** appear in the timing of peak joint angular velocities (11 joints) or peak endpoint velocities (6 segments).
  - Source: [DOI](https://doi.org/10.1080/02640410902960502)
- **van den Tillaar & Ettema 2003** (Percept Mot Skills 97:731–742): when instructions stressed velocity, accuracy or both, players changed peak velocities and their timing before release but **kept the same relative order of movement initiation**. — [DOI](https://doi.org/10.2466/pms.2003.97.3.731)
- **Hirashima et al. 2002** (J Sports Sci 20(4):301–310, DOI 10.1080/026404102753576071; *note: this paper, not a 2008 one, carries the title "Sequential muscle activity and its functional role in the upper extremity and trunk during overarm throwing"*):
  - EMG of 17 muscles showed a consistent activation sequence: scapular protractors → shoulder horizontal flexors → elbow extensor.
  - The contralateral external oblique activates before the ipsilateral one, consistent with trunk rotation leading the arm.
  - Source: [DOI](https://doi.org/10.1080/026404102753576071)
- **Energy transfer from legs and trunk:** Kibler & Chandler calculated that a 20% loss of kinetic energy from the hip and trunk requires a 34% increase in shoulder rotational velocity to deliver the same force at the hand (cited in Seroyer 2010; *secondary*). — [Seroyer et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080/)
- **Pelvis-to-trunk peak separation:**
  - In elite adolescent pitchers (n = 11), the time between peak pelvis and peak trunk angular velocity was 32.7 ms (95% CI 21.1–44.4).
  - Peak pelvis angular velocity was 675 deg/s (unimpeded); ball speed ≈34 m/s.
  - Source: [Leenen et al. 2022, Front Sports Act Living, DOI 10.3389/fspor.2022.1044616](https://doi.org/10.3389/fspor.2022.1044616)

### Inferences
- **Generator rule set:**
  1. Stagger **onsets** strictly proximal → distal: legs/pelvis → trunk → clavicle/scapula protraction → shoulder horizontal flexion/abduction → elbow → forearm long-axis rotation → wrist.
  2. Offset successive **peaks** by ~20–40 ms for the large segments (pelvis → trunk ≈33 ms, Leenen 2022). Compress the distal offsets (elbow → humeral rotation → wrist) to ~5–15 ms, clustering them in the last ~10% before impact or release.
  3. When a distal segment accelerates, let the proximal segment decelerate rather than keep driving at full speed. This "whip" look is what Putnam describes.
  4. Put the long-axis rotations (humeral internal rotation, forearm pronation) **last**, peaking at or just after impact or release (see the throwing table in section 4).
- **Speed gain per stage:** use pelvis:trunk ≈ 1 : 1.3 (batting, Welch) and pelvis:trunk:arm/bat increasing several-fold distally (≈389 : 601 : 1953 deg/s in the small ISBS batting sample).
- **Succession is an expressive axis.** A wider spread of onsets reads as more "wound-up" and powerful; a compressed spread reads as snappy or arm-only. Neff & Fiume's succession edit (section 5) is the animation-research analogue.

### Gaps
- Batting-specific ms offsets between pelvis, trunk, arm and bat peaks were not retrieved. Only the pitching offsets (section 4) and the 32.7 ms pelvis–trunk separation are verified.
- Kibler & Sciascia's kinetic-chain reviews were not retrieved.
- Golf and cricket sequencing data were not retrieved.

---

## 3. One-handed swings: how they differ from two-handed ones (proxy-based)

### Takeaway
No peer-reviewed study of a **one-handed baseball-bat swing** was found, so the evidence here is weak. The closest proxy, the one-handed vs two-handed tennis backhand, shows three differences:
- **The trunk contributes less** to handle speed: 0.94 vs 2.09 m/s of handle velocity comes from trunk rotation.
- **The trunk stays more closed at impact**: separation angle +9.3° vs −6.5°.
- **The arm segments, wrist and long-axis rotations do more of the work**: higher elbow and wrist endpoint speeds, with peaks occurring slightly earlier in the forward swing.

Shortening the effective lever (choke-up) shortens stride and swing times but lowers bat speed. That makes it a plausible model for a one-handed grip on a heavy bat.

### Cited Findings
- **Stępień, Bober & Zawadzki 2011, "The kinematics of trunk and upper extremities in one-handed and two-handed backhand stroke"** (J Hum Kinet 30:37–47, DOI 10.2478/v10078-011-0071-4, PMC3588639). Subjects: 10 tennis coaches, mean 1.79 m, 77.8 kg; sex not stated. Source: [J Hum Kinet / PMC3588639](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3588639/)
  - **Peak linear velocities of body points in the forward (acceleration) phase**, with timing as % of that phase:

    | Stroke | Hip | Shoulder | Elbow | Wrist |
    |---|---|---|---|---|
    | One-handed | 0.45 m/s at 8% | 0.90 m/s at 50% | 3.77 m/s at 70% | 7.52 m/s at 82% |
    | Two-handed, dominant side | 0.37 m/s at 24% | 1.08 m/s at 55% | 3.30 m/s at 76% | 6.31 m/s at 87% |

  - Trunk-rotation contribution to racket-handle translational velocity at contact: one-handed 0.94 ± 0.61 m/s vs two-handed 2.09 ± 0.50 m/s.
  - Separation angle at impact: one-handed +9.26 ± 7.26° vs two-handed −6.47 ± 4.31°.
  - The one-handed stroke follows the sequential-coordination principle, with peak velocities rising hip → shoulder → elbow → wrist. In the two-handed stroke the sequence holds only for one limb.
  - The paper's handedness labelling is inconsistent, so treat its left/right role statements with caution.
  - The authors describe the one-handed backhand as an open kinetic chain with 7 degrees of freedom, vs a closed chain with 8 for the two-handed version.
- **Long-axis rotation in one-handed racquet strokes** (squash forehand, tennis serve) is a major, late-peaking speed source (Marshall & Elliott 2000). — [DOI](https://doi.org/10.1080/026404100364983)
- **Shortened lever / choke-up** (two-handed batting): shorter stride and swing times, less pelvis and torso rotation, lower bat velocity at contact. — [Escamilla et al. 2009b](https://doi.org/10.1123/jab.25.3.203)
- **Arms vs wrists** (two-handed softball): the arms supply mainly linear force and work; the wrists supply mainly torque, i.e. angular work about the bat. Linear work ≈3× angular work. — [Milanovich & Nesbit 2014](https://jssm.org/jssm-13-180.xml>Fulltext)

### Inferences
- **Which proxy fits our case.** A right-hand-only swing with the bat on the character's right side is mechanically a **forehand-type** stroke, palm-side leading (like a tennis forehand or a one-handed horizontal sword cut). It is not a backhand.
  - The one-handed backhand data are used here only for "how one-handed differs from two-handed", since a one-handed vs two-handed forehand comparison was not found.
  - For a forehand-type swing, the key long-axis rotations are humeral **internal rotation** and forearm **pronation** near impact, with the wrist releasing from extension/radial deviation toward neutral or flexion.
- **Recommended one-handed modifications relative to a two-handed template:**
  - Reduce the trunk's share of bat speed: a smaller pelvis/trunk rotation range, or rotation that is not "finished" at impact (≈10–15° more closed than two-handed).
  - Give the upper arm (horizontal adduction plus internal rotation), the elbow (extension from ~90° toward near-straight) and the wrist more of the velocity budget.
  - Peak the elbow and wrist slightly earlier in the forward swing (≈70% and ≈82% of the forward phase vs ≈76% and ≈87% for two-handed).
  - Lower peak bat speed and/or let the hand "choke up" a few cm on the 0.9 kg bat. The choke-up proxy suggests shorter stride and swing times but a slower bat.
- **Mass check** (physics inference): a 0.9 kg, 0.84 m bat held at the knob has a moment of inertia of ≳0.21 kg·m² (uniform-rod lower bound mL²/3; real bats are barrel-heavy, so it is higher). One arm and wrist cannot whip this the way two hands can, so expect a longer wind-up and a heavier, more "carried" follow-through.
- **Occupied left arm (bottle).** In throwing and forehand-type strikes the contralateral arm is normally extended toward the target and then pulled in to the trunk. With a bottle in hand, a plausible substitute is to:
  - keep the left arm flexed near the chest, or extended low and back, as a counter-mass;
  - pull it in toward the body during the forward swing to help trunk rotation (angular momentum).

  No study of an occupied contralateral arm during one-handed striking was found; this is inference.
- **Running swings:** keep the lower-body run cycle and layer pelvis yaw plus trunk rotation on top. Time the forward swing to start near a stance-foot contact (front-foot brace analogue) so the stance leg can serve as the "brace" (inference from the batting brace phase, Welch 1995: front foot ≈123% body weight).
- **Airborne swings:** there are no ground reaction forces, so angular momentum is conserved. A fast trunk/arm rotation must be balanced by a counter-rotation of the pelvis and legs, and the swing will be weaker (physics inference; no study retrieved).

### Gaps
- **No peer-reviewed kinematics of one-handed bat swings, police baton strikes, kendo/fencing cuts, axe chopping or hockey one-handed swings were retrieved.** A Europe PMC title search for "baton" + "strike" returned nothing relevant.
- One-handed vs two-handed **forehand** comparisons and Reid & Elliott 2002 (one- vs two-handed backhand racquet velocities) were not retrieved.
- No source gives numbers for how the free (or occupied) arm counterbalances in one-handed strikes.

---

## 4. Throwing: overhand (and sidearm) phases, timings, peak velocities; female throwers; heavier objects; non-dominant arm

### Takeaway
Overhand throwing runs through six phases: wind-up → stride (early cocking) → late cocking (front-foot contact to maximal shoulder external rotation, ~165–175°) → acceleration (to release) → deceleration → follow-through. In male baseball pitchers, front-foot contact to release takes ≈145 ms. Within that window the peaks fall in a fixed order:

| Event | % of foot contact → release |
|---|---|
| Pelvis angular velocity peak | 25–39% |
| Upper torso angular velocity peak | 51–52% |
| Maximal shoulder external rotation | 81% |
| Elbow extension velocity peak | 90–95% |
| Forward trunk tilt velocity peak | 93–96% |
| Shoulder internal rotation velocity peak (7000–9000 deg/s) | 102–104% |

Elite women use the same technique but with a shorter, more open stride, less pelvis–trunk separation, a longer foot-contact-to-release time, and lower velocities. A non-dominant-arm throw is slower, with an altered onset pattern and a higher, more abducted release.

### Cited Findings
- **Phase definitions** (Seroyer et al. 2010, Sports Health 2(2):135–146, citing Meister 2000, Fleisig, Escamilla). Source for this group: [PMC3445080](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080/)
  - Wind-up: from the first movement to the lead leg's highest point and hand separation.
  - Stride / early cocking: to lead-foot contact.
  - Late cocking: foot contact to maximal shoulder external rotation (MER).
  - Acceleration: MER to release.
  - Deceleration: release to maximal humeral internal rotation and elbow extension.
  - Follow-through: until motion stops; horizontal adduction increases to ~60°.
- **Timing and peak values** (Seroyer 2010 Table 1 and text, citing Stodden 2008, Pappas 1985, Fleisig and others). Source for this group: [Seroyer et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445080/)
  - Front-foot contact → release: **0.145 s** (Stodden 2008).
  - Event times as % of foot contact → release: as tabulated in the Takeaway.
  - Max ER **165–175°**. The arm travels from up to 175° ER to ~100° IR in **42–58 ms** (Pappas 1985).
  - Shoulder IR velocity **7000–9000 deg/s** (7500–7700 in the introduction).
  - Elbow extension velocity mean max **2251 deg/s**.
  - Pelvis angular velocity **400–700 deg/s**.
  - Forward trunk tilt at release 32–55°, at a maximal tilt velocity of 300–450 deg/s.
  - Wrist flexes to neutral in the last 20 ms before release; the forearm pronates to ~90° in the last 10 ms.
  - Deceleration distraction force ≈81% body weight (Werner 2007).
- **Fleisig et al. 1999** (J Biomech 32(12):1371–1375, DOI 10.1016/s0021-9290(99)00127-x), 231 pitchers from youth to professional: most position and timing parameters did **not** differ by level. Velocities and kinetics increased with level. Timing ratios are therefore fairly invariant and can be scaled. — [DOI](https://doi.org/10.1016/s0021-9290(99)00127-x)
- **Fleisig et al. 1996** (J Appl Biomech 12(2):207–224), pitching vs football passing. Source: [SDSU Coaching Science Abstracts](https://coachsci.sdsu.edu/csa/vol133/fleisig.htm) (*secondary summary*)
  - Pitchers had higher pelvis, upper-torso, elbow-extension and IR velocities and reached their peaks sooner.
  - Quarterbacks (heavier ball, ~0.4 kg) had more ER at foot contact, reached max ER earlier, and "led with the elbow" (more elbow flexion and horizontal adduction).
  - Quarterbacks also took shorter strides and stood more erect.
- **Chu, Fleisig, Simpson & Andrews 2009, "Biomechanical comparison between elite female and male baseball pitchers"** (J Appl Biomech 25(1):22–31, DOI 10.1123/jab.25.1.22), 11 women vs 11 men:
  - At foot contact, women had a shorter, more open stride and less pelvis–upper-torso separation.
  - Women had lower peak elbow extension and stride-knee extension velocities.
  - Women took **longer from foot contact to release** and threw slower.
  - Most other kinematics were similar.
  - Source: [DOI](https://doi.org/10.1123/jab.25.1.22)
- **van den Tillaar & Cabri 2012, "Gender differences in the kinematics and ball velocity of overarm throwing in elite team handball players"** (J Sports Sci 30(8):807–813, DOI 10.1080/02640414.2012.671529). The female sample closely matches our character: 11 women, 1.75 ± 0.05 m, 69.9 kg, 20.3 y; men 1.85 m, 87 kg.
  - Release velocity on a 7-m throw: women 19.2 m/s, men 21.1 m/s.
  - Kinematic differences were minor apart from the hand and wrist endpoint velocities. Both sexes use the **same technique**.
  - Source: [DOI](https://doi.org/10.1080/02640414.2012.671529)
- **van den Tillaar & Ettema 2007** (J Appl Biomech 23(1):12–19), handball:
  - Only elbow extension range and shoulder IR velocity at release correlated with ball velocity.
  - **Earlier forward pelvis rotation** correlated with higher ball velocity.
  - Trunk and lower-limb contributions were judged minor in that sample.
  - Source: [DOI](https://doi.org/10.1123/jab.23.1.12)
- **van den Tillaar & Ettema 2009, dominant vs non-dominant arm** (Percept Mot Skills 109(1):315–326):
  - Non-dominant throws had lower accuracy and ball velocity and lower peak joint velocities, especially shoulder IR.
  - Onset timing changed for some joints.
  - Release was from a **greater height**, with more shoulder abduction and more sideways trunk tilt.
  - Source: [DOI](https://doi.org/10.2466/pms.109.1.315-326)

### Inferences
- **Throw timeline template** with T = front-foot contact → release. Use T ≈ 145 ms for elite male pitchers. For our female character throwing a ~1 kg bottle, lengthen T: Chu 2009 shows women take longer, and the quarterback data show heavier objects shift the pattern toward a slower, elbow-led throw. A starting tuning value of **T ≈ 180–250 ms** is an inference, not a measurement.

  | Event (fraction of T after front-foot contact) | Source fraction | at T = 145 ms |
  |---|---|---|
  | Pelvis ω peak | 0.25–0.39 | 36–57 ms |
  | Upper-torso ω peak | 0.51–0.52 | ~74–75 ms |
  | Max shoulder ER ("lay-back", 165–175° in pitchers) | 0.81 | ~117 ms |
  | Elbow extension ω peak | 0.90–0.95 | 130–138 ms |
  | Trunk forward-tilt ω peak | 0.93–0.96 | 135–139 ms |
  | Wrist flexion to neutral | last 20 ms | 125–145 ms |
  | Forearm pronation | last 10 ms | 135–145 ms |
  | Release | 1.00 | 145 ms |
  | Shoulder IR ω peak | 1.02–1.04 | 148–151 ms |

  - Note the internal inconsistency: Seroyer's table puts MER → release at ~19% of 145 ms ≈ 28 ms, while Pappas 1985 gives 42–58 ms for the ER → IR sweep. The samples and definitions differ, so use ~30–50 ms for the acceleration phase.
  - Pre-foot-contact phases (wind-up, stride) and the post-release phases have no verified ms values in this session (see Gaps).
- **Bottle (~1 kg) specifics** (inference):
  - The bottle is ~7× a baseball's mass and ~2–3× a handball's. Expect much lower IR and elbow-extension velocities and less lay-back, and possibly a more "pushed", elbow-led or sidearm/three-quarter delivery like the heavier-ball quarterback pattern.
  - Release speeds well below the 19 m/s female handball value are plausible for a lobbed incendiary.
  - Keep the trunk-led sequencing, because heavier objects make proximal energy more important.
- **Handedness:** if the character is right-handed (bat in the right hand), the left-arm throw is a **non-dominant throw**. To look believable it could show:
  - lower peak velocities;
  - a higher, more abducted release with more sideways trunk tilt;
  - a slightly less clean onset sequence.

  This follows van den Tillaar & Ettema 2009. If the design intends her to be a left-handed thrower, use the dominant template mirrored instead.
- **Footwork for a left-arm throw:** stride with the **right** foot toward the target; the right leg is the brace. Pelvis rotation peaks early (25–39% of T) and the trunk tilts forward through release, 32–55° at release in pitchers.
- **Sidearm variant:** use the same timing, with the trunk side-bending away from the throwing arm less and the arm abduction near 90° kept through release. No sidearm numbers were retrieved; this is inference.

### Gaps
- **UNVERIFIED (recall), phase durations from Fleisig/Meister reviews:** wind-up ≈0.5–1.0 s, stride (early cocking) ≈0.5–0.75 s, late cocking ≈0.1–0.15 s, acceleration ≈0.03–0.05 s, deceleration + follow-through ≈0.3–0.35 s. Verify before citing.
- **UNVERIFIED (recall), Fleisig 1999 adult peak values:** upper torso ≈1100–1200 deg/s, elbow extension ≈2300–2500 deg/s, shoulder IR ≈6900–7600 deg/s, stride length ≈75–85% of body height. Verify before citing.
- Hirashima et al. 2008 J Biomech (induced-acceleration analysis of the throwing kinetic chain) was not retrieved. The 2002 J Sports Sci EMG paper was retrieved instead.
- No grenade-throw, shot-put-as-throw or bottle-throw kinematics were found in this session.
- A van den Tillaar & Ettema 2011 study on ±20% handball mass in female players was seen only as a search snippet saying that ball mass affected max velocity; the numbers were not verified.
- Lorson & Goodway (developmental gender differences) was not retrieved.
- Glove-arm (contralateral arm) behaviour numbers were not retrieved.

---

## 5. Animation research on synthesizing striking and throwing motions

### Takeaway
Two families are relevant to a procedural generator.
- **Physics-in-the-loop hit/react** (Zordan & Hodgins 2002): track motion capture with a simulated character and lower controller gains at impact so the body is pushed off its trajectory.
- **Timing-based expressive editing** (Neff & Fiume 2003/2005): "succession" varies joint activation times, plus amplitude and extent edits. This maps directly onto proximal-to-distal onset offsets.

No retrieved paper gives a procedural sword or bat-strike generator with validated numbers.

### Cited Findings
- **Zordan & Hodgins 2002, "Motion capture-driven simulations that hit and react"** (ACM SIGGRAPH/Eurographics Symposium on Computer Animation, pp. 89–96, DOI 10.1145/545261.545276):
  - Combines dynamic simulation with human motion capture to make controllable, reactive characters for games and training.
  - The simulation tracks mocap, and controller gains are lowered during a perturbation so interaction forces can push the body off the desired trajectory.
  - Sources: [CMU Robotics Institute](https://www.ri.cmu.edu/publications/motion-capture-driven-simulations-that-hit-and-react); [Springer/ACM DOI record](https://www.springerprofessional.de/doi/10.1145/545261.545276)
- **Neff & Fiume 2003, "Aesthetic edits for character animation"** (SCA 2003, pp. 239–244, DOI 10.2312/SCA03/239-244):
  - Introduces aesthetic edits as a higher-level control than keyframe editing.
  - **Succession** varies the activation times of the joints in a motion; **amplitude** and **extent** vary the motion's shape.
  - Sources: [PDF](https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf); [Unpaywall/DOI](https://unpaywall.org/10.2312%2FSCA03%2F239-244)
- **Neff & Fiume 2005, "AER: Aesthetic Exploration and Refinement for Expressive Character Animation"** (SCA 2005) extends this framework. — [PDF](https://www.cs.ucdavis.edu/~neff/papers/aerElectronic.pdf)

### Inferences
- **Generator architecture suggested by the evidence:**
  1. Drive each joint with a phase-parameterised curve (wind-up → strike → follow-through → recovery).
  2. Use a per-joint onset offset (succession) ordered proximal → distal, with the biomechanical offsets from sections 2 and 4.
  3. Use per-joint amplitude scaling to set expressiveness and the one-handed vs two-handed weighting from section 3.
  4. Sample the bat tip from forward kinematics each frame to build a swept hitbox, which is densest in the 135°→30° pre-impact window.
  5. Optionally add a Zordan-style compliant reaction on contact: briefly lower the "stiffness" (blend toward a physically perturbed pose) to sell impact.
- Hit-stop and freeze-frame conventions from games are a design convention, not a research finding (no source retrieved).

### Gaps
- Kwon et al. 2008 "Two-character motion analysis and synthesis" (martial arts), Ha & Liu's work, and procedural sword/strike generators were **not retrieved**.
- No peer-reviewed source on hit-stop/impact freeze timing was retrieved.
- The exact mathematical formulation of Neff & Fiume's succession (e.g. offset magnitudes) was not extracted; only the concept is verified.
