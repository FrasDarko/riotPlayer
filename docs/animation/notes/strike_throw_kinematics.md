# One-handed strike and throw kinematics: forehand, overhead strike, ~1 kg throw, recovery

Scope: fills the gaps left by `striking_throwing.md`, which covers two-handed batting (Welch 1995, Escamilla 2009a/b, Milanovich & Nesbit 2014), the one- vs two-handed backhand (Stępień 2011), pitching event timing (Seroyer 2010, Fleisig 1996/1999, Chu 2009) and handball throws (van den Tillaar & Ettema 2003/2007/2009, van den Tillaar & Cabri 2012). None of those are repeated here.
Target: 175 cm athletic woman. She swings a 0.9 kg, 84 cm bat with the RIGHT hand only (horizontal and overhead), and later throws a ~1 kg bottle with the LEFT hand (her non-dominant hand if she is right-handed).

Tags:
- **[V]**: value read in the cited source (full text, a full-text table, or the abstract where marked "abs").
- **[S]**: value read in a secondary source (a review, a citing paper's table, or a search snippet). The primary source is named.
- **[R]**: recalled, not verified.
- **[D]**: derived in this note by arithmetic or inference. It is not a measurement.

Sign conventions are the source's own. Angles from different papers are **not** directly comparable (IMU vs marker models, included angle vs flexion).

---

## 1. Tennis forehand (one-handed): the closest proxy for a right-hand bat swing

### 1a. Event timing relative to impact (t = 0)
Source: Landlinger, Lindinger, Stöggl, Wagner & Müller 2010, "Key factors and timing patterns in the tennis forehand of different skill levels", J Sports Sci Med 9(4):643–651, [PMC3761808](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761808/).
Sample: 6 elite (ATP) men (188 cm, 78 kg) vs 7 high-performance (HP) youth men. Vicon at 400 Hz; machine-fed balls at 20 m/s; stance free. Elite cross-court/down-the-line pooled means.

| Event | Elite t (s) | HP t (s) | Tag |
|---|---|---|---|
| Max hip (pelvis) turn: end of pelvis coil | −0.243 | −0.236 | [V] |
| Max shoulder turn: end of unit turn | −0.231 | −0.214 | [V] |
| Max hip–shoulder separation | −0.168 | −0.148 | [V] |
| Max racket rotation angle ("lag") | −0.146 | −0.133 | [V] |
| Hip linear velocity peak | −0.097 | −0.113 | [V] |
| **Pelvis angular velocity peak** | **−0.075** | −0.093 | [V] |
| Rear-leg extension velocity peak | −0.069 | −0.091 | [V] |
| **Trunk angular velocity peak** | **−0.057** | −0.075 | [V] |
| Max wrist extension (wrist lag) | −0.055 | −0.056 | [V] |
| Shoulder → elbow → wrist linear velocity peaks | −0.045 → −0.039 → −0.037 | −0.061 → −0.040 → −0.040 | [V] |
| Racket head horizontal velocity peak | −0.002 | −0.003 | [V] |
| **Shoulder internal rotation (IR) velocity peak** | **+0.024** (after impact) | +0.024 | [V] |
| Elbow extension velocity peak | +0.035 | +0.012 | [V] |
| Racket head vertical velocity peak | +0.039 | +0.033 | [V] |
| Forward swing: first horizontal racket motion → impact | 0.259 s | 0.256 s | [V] |
| Forward swing: first horizontal motion → end of forward racket motion | 0.324 s (so it ends ≈ +0.065 s after impact [D]) | 0.326 s | [V] |

- Elite players differ from HP players mainly in timing: their pelvis and trunk peaks come ~18 ms later, i.e. closer to impact (p < 0.01) [V].
- A companion paper (Landlinger et al. 2010, Sports Biomech 9(4):280–295, same data) gives values **at impact**, elite vs HP: shoulder linear velocity 2.0 vs 1.2 m/s, pelvis 295 vs 168 deg/s, upper trunk 453 vs 292 deg/s [S] (abstract via search summary).
- Single elite woman (Sharapova, 2014 China Open, n = 1): end of backswing → contact = **0.18 s** [V]. Low quality: 50 fps, 2 cameras (Li, Wang, Guo & Zhou 2015, ISBS Poitiers pp. 1058–1061).

### 1b. Peak speeds (Landlinger 2010 JSSM, elite / HP, Table 1)

| Quantity | Elite | HP | Units | Tag |
|---|---|---|---|---|
| Pelvis rotation | 540 ± 41 | 505 ± 63 | deg/s | [V] |
| Trunk rotation | 745 ± 82 | 728 ± 72 | deg/s | [V] |
| Shoulder IR | 794 ± 83 | 791 ± 218 | deg/s | [V] |
| Elbow extension | 278 ± 96 | 313 ± 49 | deg/s | [V] |
| Rear-leg extension | 230 ± 62 | 270 ± 90 | deg/s | [V] |
| Hip / shoulder / elbow / wrist linear | 1.5 / 3.0 / 6.3 / 11.0 | 1.4 / 2.5 / 5.9 / 10.3 | m/s | [V] |
| Racket head, horizontal / vertical (max) | 33.1 / 18.7 | 31.1 / 19.2 | m/s | [V] |

Other racket-speed data:

| Condition | Racket speed | n, sex | Source | Tag |
|---|---|---|---|---|
| Professional teachers vs intermediate, at impact (resultant); open vs square stance | 21.2 vs 22.3 (pro); 15.8 vs 16.4 (intermediate) m/s | 7 pro + 8 intermediate, sex not stated | Bahamonde & Knudson 2003, J Sci Med Sport 6(1), [DOI 10.1016/s1440-2440(03)80012-9](https://doi.org/10.1016/s1440-2440(03)80012-9) | [V] abs |
| Elite rally forehand, racket centre (IMU) | 21.8 ± 2.2 (cross-court), 22.6 ± 1.8 (inside-out) m/s | 6 M | Pedro et al. 2022, Sensors 22(3):1283, [PMC8839899](https://pmc.ncbi.nlm.nih.gov/articles/PMC8839899/) | [V] |
| Club players | 21–24 m/s | — | Blackwell & Knudson 2005, via Reid et al. 2013 | [S] |
| Mixed national-level players, horizontal | 16.4–19.5 m/s | 15 M + 5 F | Brito et al. 2022, IJERPH 19:15857, [PMC9737849](https://pmc.ncbi.nlm.nih.gov/articles/PMC9737849/) | [V] |
| **Women**, two-handed backhand groundstroke (no female forehand found) | resultant 27.0 ± 2.4 m/s | 10 F, Taiwan top-32 | Tai et al. 2022, JSSM 21(4):586–594, [PMC9741720](https://pmc.ncbi.nlm.nih.gov/articles/PMC9741720/) | [V] |
| Post-impact **ball** speed (slow / medium / fast forehand) | 21.4 / 32.1 / 42.7 m/s | 12 "highly skilled", sex not stated | Seeley et al. 2011, Sports Biomech 10(4):415–426, [DOI 10.1080/14763141.2011.629305](https://doi.org/10.1080/14763141.2011.629305) | [V] abs |

### 1c. Joint angles at end of backswing (BS) and impact (IMP)

| Quantity | BS | IMP | Units / convention | n, sex | Source | Tag |
|---|---|---|---|---|---|---|
| Shoulder line vs baseline | −92 ± 9 | +19 ± 9 (cross-court), +9 (inside-out) | deg | 6 M | Pedro 2022 | [V] |
| Hip–shoulder separation | 22 ± 5 | −16.5 ± 5 (reversed) | deg | 6 M | Pedro 2022 | [V] |
| Hip ~90°, shoulders ~110° from baseline; separation 20–30° | at BS | — | deg | — | Takahashi et al. 1996, via Reid, Elliott & Crespo 2013 | [S] |
| Shoulder flexion (+) | 13 ± 8 | 55 ± 14 | deg (IMU) | 6 M | Pedro 2022 | [V] |
| Shoulder abduction | ~45 | ~48 | deg (IMU, sign −) | 6 M | Pedro 2022 | [V] |
| Shoulder rotation (IR +/ER −) | −55 ± 10 | −85 ± 19 | deg (IMU; sign as printed) | 6 M | Pedro 2022 | [V] |
| Elbow flexion | 60 ± 13 | 66 ± 19 | deg | 6 M | Pedro 2022 | [V] |
| Forearm pronation (+) | 73 ± 21 | 28 ± 23 | deg | 6 M | Pedro 2022 | [V] |
| Wrist extension (−) | −18 ± 14 | −30 ± 13 | deg | 6 M | Pedro 2022 | [V] |
| Max wrist extension angle | 88.7 ± 10 (at −0.055 s) | — | deg (source convention) | 6 M | Landlinger 2010 | [V] |
| Elbow (included) angle at impact | — | ~130 (Eastern grip), ~100 (Western grip) | deg | — | Elliott et al. 1989/1997, via Reid 2013 | [S] |
| **Woman, n = 1** (Sharapova): R shoulder / R elbow (included) / racket–arm / shoulder–hip | 106.6 / 127.8 / 116.9 / 62.5 | 38.9 / 142.1 / 132.3 / 16.1 | deg, 2D-like definitions | 1 F | Li et al. 2015 ISBS | [V] |
| Same player: knees L / R (included) | 149.8 / 135.7 | 155.4 / 161.5 | deg | 1 F | Li et al. 2015 | [V] |
| Same player: follow-through end, R shoulder / R elbow | — | 112.8 / 91.8 | deg | 1 F | Li et al. 2015 | [V] |
| Follow-through end-point "3 × 90°" (shoulder abduction ≈ 90°, elbow ≈ 90°) | — | finish | — | coaching model | Elliott & Reid 2011, via Reid 2013 | [S] |

Effect of hitting harder (Seeley et al. 2011, slow → fast ball speed, 12 skilled players) [V] abs:
- Peak angles before impact increase: wrist extension +16%, trunk rotation +28%, hip flexion +38%, knee flexion +27%.
- Peak angular velocities increase: wrist flexion +118%, elbow flexion +176%, trunk rotation +99%, hip extension +143%, knee extension +56%.
- The companion thesis (Funk 2010, BYU MSc, *not peer-reviewed*) reports, from 50% to 100% effort: humeral IR velocity 477 → 1128 deg/s, trunk rotation velocity 164 → 313 deg/s, trunk rotation angle 46 → 58° [V] abs. Its trunk definition evidently differs from Landlinger's (745 deg/s).

### 1d. Contributions to racket speed at impact (one-handed forehand)

| Segment rotation | Topspin forehand, Elliott 2006 Table 2 [V] | Pedro 2022 IMU, cross-court [V] |
|---|---|---|
| Shoulder linear (legs + trunk) | 15% | 10.4% |
| Upper-arm horizontal flexion (adduction) | 25% | 48.1% (flexion/abduction combined) |
| Upper-arm internal rotation | 40% | 15.6% |
| Elbow extension | negligible | 17.3% |
| Pronation | negligible | −2.0% |
| Hand flexion (palmar/radial) | 20% | 4.5% + 6.1% (deviation) |

- Elliott 2006 is "Biomechanics and tennis", Br J Sports Med 40(5):392–396, [DOI 10.1136/bjsm.2005.023150](https://doi.org/10.1136/bjsm.2005.023150). Its values are approximate and built from Elliott, Marshall & Noffal and Elliott, Takahashi & Noffal 1997.
- Reid 2013 quotes ~10% shoulder, ~25% horizontal flexion, ~35% IR and ~25% hand for slow feeds [S].
- Kinetics (Bahamonde & Knudson 2003) [V] abs: the largest torques are shoulder horizontal adduction > elbow varus > shoulder IR. A square stance gives higher shoulder IR and wrist flexion torques than an open stance.
- Stance prevalence: ~90% of advanced-player forehands are open stance (Schönborn 1999, via Reid 2013) [S].
- Women: no 3D group forehand kinematics for women were found. Males generate ~25% more post-impact ball spin than females (Choppin et al. 2011, via Reid 2013) [S].

### 1e. Heavier one-handed implements: swing speed vs moment of inertia
Source: Cross & Bower 2006, J Sports Sci 24(1):23–30, [DOI 10.1080/02640410500127876](https://doi.org/10.1080/02640410500127876). 4 men, six rods of 0.21–0.56 kg, MOI about the handle 0.009–0.099 kg·m², swung with ONE hand (upper arm + forearm + wrist, sagittal plane, trunk and legs excluded), 240 fps. Full-text values:

| Finding | Value | Tag |
|---|---|---|
| Swing speed law | V = C / I₀ⁿ (I₀ = MOI about the handle end, including the hand) | [V] |
| Exponent, standing, I₀ > 0.03 kg·m² | n = 0.27 ± 0.01 (n = 0.12 at low I₀) | [V] |
| Exponent, seated (forearm + wrist only) | n = 0.35 ± 0.02 (high I₀) | [V] |
| Swing speed vs mass at fixed MOI | ≈ constant: MOI, not mass, sets speed | [V] |
| Softball bats (two-handed, Smith, Broker & Nathan 2003) | n = 0.25. Bat speed fell only 10% for a 1.6× MOI increase (16 players, bats 0.695–0.879 kg) | [S] |
| Golf clubs (Daish) | n = 0.26 | [S] |
| Overarm throw (Cross 2004, masses 0.057–3.4 kg) | throw speed fell by only 2.4× for a 60× mass increase | [S] |

- No peer-reviewed kinematics were found for one-handed sledgehammer, axe, police-baton, escrima-stick or sword strikes. A French baton impact study (Gerais & Baudin) was found only as an unverifiable secondary mention and was not used.
- Hammering is the one heavy-implement one-handed task with lab data (Section 2b).

---

## 2. Overhead one-handed strikes (tennis serve, volleyball spike, hammering): proxy for an overhead bat smash

### 2a. Serve and spike: female data

| Quantity | Value | Condition | n, sex | Source | Tag |
|---|---|---|---|---|---|
| Racket velocity at impact | **43 ± 3** m/s (men 50; ratio 0.86) | flat first serve | 8 F WTA (169 cm, 62 kg) | Elliott, Whiteside, Lay & Reid 2013, ISBS, "The female tennis serve: an analogous version of the male serve?" ([ISBS 5590](https://ojs.ub.uni-konstanz.de/cpa/article/view/5590)) | [V] |
| Ball velocity | 44.4 m/s | same | 8 F | same | [V] |
| Peak front / back knee flexion | 69 ± 8 / 88 ± 8° (men 75 / 80) | leg loading | 8 F | same | [V] |
| Peak front / back hip vertical velocity | 1.7 / 2.3 m/s | leg drive | 8 F | same | [V] |
| Peak hip–shoulder separation | 17 ± 11° (men 25) | — | 8 F | same | [V] |
| Peak trunk twist / shoulder-over-shoulder velocity | 715 ± 145 / 700 ± 55 deg/s (men twist 870) | — | 8 F | same | [V] |
| Pelvis / trunk transverse rotation at impact | 75 ± 6 / 87 ± 7° | — | 8 F | same | [V] |
| Peak shoulder external rotation (ER) | **141 ± 7°** (men 135) | — | 8 F | same | [V] |
| Peak shoulder IR velocity | **2000 ± 297** deg/s (men 2420) | — | 8 F | same | [V] |
| Peak elbow extension / wrist flexion velocity | 1524 ± 144 / 1911 ± 264 deg/s | — | 8 F | same | [V] |
| Shoulder abduction / elbow flexion at impact | 104 ± 13 / 27 ± 8° | — | 8 F | same | [V] |
| Ball at impact | 254 cm high (≈150% of stature), 61 cm in front | — | 8 F | same | [V] |
| Olympic serve, order of peaks | trunk tilt 280 → upper torso 870 → **pelvis 440** → elbow ext 1510 → wrist flex 1950 → shoulder IR (deg/s) | 2000 Olympics, 200 Hz | 20 (M + F) | Fleisig, Nicholls, Elliott & Escamilla 2003, Sports Biomech 2(1):51–64, [DOI 10.1080/14763140308522807](https://doi.org/10.1080/14763140308522807) | [V] abs |
| IR velocity / ball speed by sex | F 1370 deg/s, 41.5 m/s; M 2420 deg/s, 50.8 m/s | same | same | same | [V] abs |
| Upper-torso velocity peak timing | **F 0.075 s**, M 0.058 s before impact | same | same | same | [V] abs |
| Cocked position | elbow flexion 104°, ER 172°, as the front knee extends | same | same | same | [V] abs |
| At impact | trunk 48° above horizontal, arm abducted 101°; elbow, wrist and lead knee slightly flexed | same | same | same | [V] abs |
| Max ER event time | 0.090 ± 0.014 s before contact | Olympic | — | Fleisig 2003, via Kovacs & Ellenbecker 2011, Sports Health, [PMC3445225](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445225/) | [S]* |
| Lead-knee extension velocity peak | 800 ± 400 deg/s at 0.180 ± 0.065 s before contact | Olympic | — | same | [S] |
| At max ER | abduction 101 ± 13°, horizontal adduction 7 ± 13°, wrist extension 66 ± 19° | Olympic | — | same | [S] |
| At contact | elbow flexion 20 ± 4°, wrist extension 15 ± 8°, front knee 24 ± 14° | Olympic | — | same | [S] |
| Angular momentum near impact | 75.1% in the racket arm (racket 35.9%, forearm 25.7%) | collegiate | 5, sex not stated | Bahamonde 2000, J Sports Sci 18:579–592, [DOI 10.1080/02640410050082297](https://doi.org/10.1080/02640410050082297) | [V] abs |
| Volleyball spike (cross-body / straight) | ER 160 / 163°; IR velocity 2444 / 2594 deg/s; elbow extension velocity 1579 / 1666 deg/s; abduction at contact 130 / 133°; elbow flexion at contact 34°; horizontal adduction 29 / 33°; ball 15.7 / 15.5 m/s | NCAA D1 | **14 F** (178 cm, 72 kg) | Reeser, Fleisig, Bolt & Ruan 2010, Sports Health 2(5):368–374, [PMC3445065](https://pmc.ncbi.nlm.nih.gov/articles/PMC3445065/) | [V] |
| Volleyball **roll shot** (sub-maximal, controlled) | ER 129 ± 32°; IR 1315 deg/s; elbow 1198 deg/s; abduction 122°; elbow flexion at contact 43°; ball 8.9 m/s | same | 14 F | same | [V] |
| Olympic female serve, cited in Reeser Table 3 | ball 42 m/s; ER 172 ± 12°; IR 1370 ± 730 deg/s; abduction 101 ± 11° | — | 12 F | Elliott et al. 2003 (Olympic data), via Reeser 2010 | [S] |

\*Kovacs & Ellenbecker also state "MER → contact < 0.01 s", which contradicts the 0.090 s figure. Treat the max-ER timing as unresolved; 0.09 s agrees better with the pitching acceleration phase (30–50 ms) only to within a factor of about 2.

- The handball throw, tennis serve and volleyball spike share the **same proximal-to-distal order** and similar acceleration-phase angles: "a general motor pattern in overarm movements" (Wagner et al. 2014, Scand J Med Sci Sports 24(2):345–354, [DOI 10.1111/j.1600-0838.2012.01503.x](https://doi.org/10.1111/j.1600-0838.2012.01503.x)) [V] abs. Numbers were not retrieved.
- Stretch-shortening cycle: upper-arm IR speed was ~20% higher with no pause than with a 1.5 s pause between backswing and forward swing (Elliott, Baxter & Besier, via Elliott 2006) [S].

### 2b. Hammering (one-handed, downward, heavy head): wrist "dart-thrower" path

| Quantity | Value | n, sex | Source | Tag |
|---|---|---|---|---|
| Swing composition | combined shoulder + elbow extension, forearm supination, then a wrist "snap" from radial-extension to ulnar-flexion | — | Schoenmarklin & Marras 1989, via Leventhal 2010 | [S] |
| Wrist range, wind-up → impact | **70 ± 10°** | 13 (6 M, 7 F), novices | Leventhal, Moore, Akelman, Wolfe & Crisco 2010, J Hand Surg Am 35(7):1097–1104, [PMC2901240](https://pmc.ncbi.nlm.nih.gov/articles/PMC2901240/) | [V] |
| Wrist path plane | 41 ± 3° from the sagittal plane (literature range 23–50°) | same | same | [V] |
| "Hammering neutral" offset from anatomical neutral | 36 ± 8° extension, 14 ± 10° ulnar deviation | same | same | [V] |
| Forearm pronation/supination during the task | 12 ± 8° | same | same | [V] |
| Bent handles (20–40°) | reduce ulnar deviation at impact but increase radial deviation at the start; performance unchanged | novices | Schoenmarklin & Marras 1989, Hum Factors 31(4):397–411, [DOI 10.1177/001872088903100404](https://doi.org/10.1177/001872088903100404) | [V] abs |
| Fatigue | elbow range, peak velocity and acceleration fall. Movement time and shoulder range are preserved | 30 healthy + 15 injured | Côté et al. 2005, Clin Biomech, [DOI 10.1016/j.clinbiomech.2005.02.012](https://doi.org/10.1016/j.clinbiomech.2005.02.012) | [V] abs (no numbers) |

### 2c. Arm speeds with ~0.9 kg in the hand (overhand motion)
Source: Fleisig, Diffendaffer, Aune, Ivey & Laughlin 2017, "Biomechanical analysis of weighted-ball exercises for baseball pitchers", Sports Health 9(3):210–215, [PMC5435148](https://pmc.ncbi.nlm.nih.gov/articles/PMC5435148/). 25 high-school and college pitchers (1.85 m, 85 kg; sex not stated). The 32 oz (0.91 kg) ball was used in a flat-ground "hold": a full throwing motion without releasing the ball.

| Peak | 5 oz (0.14 kg) mound pitch | **32 oz (0.91 kg) hold** | Ratio [D] | Tag |
|---|---|---|---|---|
| Pelvis angular velocity | 566 ± 83 deg/s | 389 ± 52 deg/s | 0.69 | [V] |
| Upper trunk angular velocity | 1101 ± 89 | 817 ± 78 | 0.74 | [V] |
| Shoulder IR velocity | 6594 ± 743 | **2055 ± 569** | 0.31 | [V] |
| Elbow extension velocity | 2305 ± 221 | **921 ± 257** | 0.40 | [V] |
| Elbow flexion torque | 37.7 N·m | 51.3 N·m (higher: decelerating the held mass) | 1.36 | [V] |
| Ball velocity, mound pitch, by mass (4 / 5 / 6 / 7 oz) | 35.4 / 34.2 / 33.1 / 31.9 m/s | — | — | [V] |

---

## 3. One-handed throwing of a ~0.5–1 kg object; women; non-dominant arm

| Quantity | Value | Condition | n, sex | Source | Tag |
|---|---|---|---|---|---|
| Ball masses tested | 0.206–0.818 kg (7 masses) | overarm throw, standing | 7 M handball players | van den Tillaar & Ettema 2004, "A force-velocity relationship and coordination patterns in overarm throwing", JSSM 3:211–219 ([jssm.org](https://www.jssm.org/jssm-03-211.xml%3EFulltext)) | [V] |
| Relative timing vs mass | **unchanged**: "no changes in coordination pattern (relative timing)" | same | same | same | [V] |
| Total movement time vs mass | increases with mass (values only in a figure) | same | same | same | [V] |
| Peak joint velocities vs mass | linear decrease | same | same | same | [V] |
| Release velocity, 0.409 kg ball | 21.5 m/s | same | same | same | [V] |
| Peak velocities around release (pooled) | shoulder IR 42.5 rad/s (2435 deg/s), elbow extension 22.7 rad/s, wrist 11.3 rad/s | same | same | same | [V] ([D] for the deg/s conversion) |
| Elbow maximal extension | 0.010 s before release | same | same | same | [V] |
| ±20% handball mass, **women** | mass changes ball velocity via elbow extension and shoulder IR kinematics | 24 F handball, 18 y | — | van den Tillaar & Ettema 2011, J Appl Biomech 27(3):252–257, [DOI 10.1123/jab.27.3.252](https://doi.org/10.1123/jab.27.3.252) | [V] abs (no numbers) |
| 0.45–5 kg overhead throws, **men and women** | velocity falls hyperbolically with mass; the male–female gap narrows as mass rises | 56 M + 24 F | — | Marques, Marinho & van den Tillaar 2010, JSSM 9(3):524–526 | [S] (journal site down; numbers not read) |
| **Women's javelin (0.6 kg)**, release velocity | **25.6 ± 1.2 m/s** | World Championships final, 3D at 300 fps | 8 F elite | Jung et al. 2012, ISBS Melbourne pp. 41–44, "Kinematic analysis of the women's javelin throw at the IAAF WC Daegu 2011" ([ISBS 5207](https://ojs.ub.uni-konstanz.de/cpa/article/view/5207)) | [V] |
| Javelin release angle / height | 38.0 ± 2.0° / 1.86 ± 0.05 m | same | same | same | [V] |
| Javelin phases: crossover / delivery (right-foot contact → left-foot contact) / **release (front-foot contact → release)** | 350 ± 66 / 198 ± 39 / **138 ± 13 ms** | same | same | same | [V] |
| Segment inclinations at release (from horizontal) | trunk 60.8°, upper arm 47.3°, forearm 62.6° | same | same | same | [V] |
| Delivery stride / crossover stride length | 1.53 ± 0.21 / 1.88 ± 0.31 m | same | same | same | [V] |
| **Non-dominant arm throws** (cricket) | lower lead-knee lift; lead knee does **not** extend during arm acceleration; less elbow flexion before extension; less ER at the start of acceleration; **no delay between pelvis and upper-torso rotation onset**; no speed–accuracy trade-off | 10 m target | 7 U17/U19 cricketers (sex not stated) | Sachlikidis & Salter 2007, Sports Biomech 6(3):334–344, [DOI 10.1080/14763140701491294](https://doi.org/10.1080/14763140701491294) | [V] abs |
| **Grenade (0.595–0.60 kg training M6), female officer** | release angle 42.6 ± 1.9°; throwing elbow 163°, throwing shoulder 168° (source definitions) at release | front cross-step, 3 best of 5 throws | **1 F** (158 cm, 52 kg) + 1 M | Huang Kuo-Yang (黃國揚), "手榴彈投擲動作之運動學分析" (kinematic analysis of grenade throwing), Natl Defense Univ. General Education J. no. 6 ([mnd.gov.tw](https://www.mnd.gov.tw/File/24929)) | [V], **unreliable** |
| Same paper: release speed F 10.5 / M 18.6 m/s vs distance F 39.6 / M 81.8 m | **internally inconsistent**: 10.5 m/s at 43° carries only ~12 m [D]. Do not use the speeds or distances | — | — | same | [V] flagged |
| Grenade mass vs distance | the lightest mock-up (300 g) gave the longest throws (~38.6 m); weight mattered most; diameter did not | 20 soldiers, standing, 40 m target | — | Taiwan Army study, via Discover magazine | [S] (popular press) |
| Windmill (underhand) softball pitch | shoulder and elbow compressive forces 70–98% of body weight; shoulder extension/abduction torques 9–10% of BW × height | fast-pitch, 200 Hz | 8 F | Barrentine, Fleisig, Whiteside, Escamilla & Andrews 1998, JOSPT 28(6):405–414, [DOI 10.2519/jospt.1998.28.6.405](https://doi.org/10.2519/jospt.1998.28.6.405) | [V] abs |

No kinematics were found for an underarm or sidearm **lob** of a bottle-sized (~1 kg) object.

---

## 4. Recovery after the strike or throw; return to guard

| Quantity | Value | Condition | n, sex | Source | Tag |
|---|---|---|---|---|---|
| Forward racket motion after forehand impact | ends ≈ **+0.065 s** after impact (0.324 − 0.259 s) | elite forehand | 6 M | Landlinger 2010 JSSM | [V] → [D] |
| IR and elbow-extension velocity peaks occur after impact | +0.024 s / +0.035 s | same | same | same | [V] |
| Punch phases, experienced: total / throw / contact / **retraction** | cross 402 / 111 / 122 / **169** ms; hook 441 / 91 / 141 / 168; uppercut 385 / 71 / 143 / 171; jab ≈ 524 / 117 / 144 / 262 | smart glove | 11 experienced vs 20 novices, sex not stated | Menzel & Potthast 2021, Sensors 21(23):7882, [DOI 10.3390/s21237882](https://doi.org/10.3390/s21237882) | [V] (text, partly garbled) |
| Punch retraction, novices | cross 235 ms, uppercut 204 ms (slower than experienced) | same | same | same | [V] |
| Delivery time | jab and cross shorter than hooks; combinations faster than single maximal punches. Single maximal contact speed 9.26 ± 2.09 m/s | 3D | 10 competition boxers | Piorkowski, Lees & Barton 2011, Sports Biomech, [DOI 10.1080/14763141.2010.547590](https://doi.org/10.1080/14763141.2010.547590) | [V] abs |
| Elite fist speed at impact (cross / hook / uppercut) | 8.1 / 11.2 / 10.2 m/s | IMU | 15 elite M | Dinu & Louis 2020, [PMC7739747](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739747/) | [V] |
| Split step → reach target | **764 ± 106 ms** with a split step vs 868 ± 63 without. Best when landing coincides with the response time to the cue | choice-reaction step-and-reach | 10 M collegiate | Uzu, Shinya & Oda 2009, J Sports Sci, [DOI 10.1080/02640410903233222](https://doi.org/10.1080/02640410903233222) | [V] abs |
| Split-step timing vs the opponent's stroke | take-off ~40 ms before, landing ~160 ms after the opponent's hit | world-class serve return | — | Mecheri et al. (Portsmouth), via search summary | [S] |
| Pause cost | a 1.5 s pause at the top of the backswing cut IR speed ~20% vs no pause | — | — | via Elliott 2006 | [S] |

No source gives the time for a hitter to return from follow-through to a ready or guard stance after a heavy one-handed swing.

---

## 5. How to use this in a generator

### 5a. Right-hand horizontal bat swing (forehand-type)

**Sourced template** (racket, elite men; Landlinger 2010). Times relative to contact:
1. Unit turn complete (pelvis then shoulders at max turn): −0.24 / −0.23 s.
2. Forward swing starts (bat begins to move toward the target): ≈ −0.26 s. It overlaps the end of the turn: there is **no pause** at the top.
3. Max separation: −0.17 s. Max implement lag: −0.15 s.
4. Pelvis peak: −0.075 s. Trunk peak: −0.057 s. Wrist-lag maximum: −0.055 s.
5. Shoulder → elbow → wrist linear peaks: −0.045 → −0.037 s.
6. Implement horizontal speed peak: at contact.
7. **Shoulder IR peak +0.024 s, elbow extension peak +0.035 s** (the long-axis "whip" peaks just after contact).
8. Forward motion ends at +0.065 s, then decelerate across the body toward a shoulder-abduction ≈ 90° / elbow ≈ 90° finish (follow-through end-point model).

**Joint targets:**
- At load: shoulders ~90–110° turned from the target line, pelvis ~20–30° less (separation).
- At contact: shoulders ~10–20° past square, with separation reversed (~−16°).
- Upper arm ~45° abducted throughout and sweeping into horizontal adduction (flexion 13 → 55°, IMU).
- Elbow kept bent ~60–65° (IMU) and only partly extended by contact.
- Wrist extended ~20–30°, reaching maximum lag just before contact.

**Speed budget:** let upper-arm horizontal adduction plus IR carry ~55–65% of tip speed, the trunk/shoulder translation ~10–15% and the hand ~10–20% (Elliott 2006; Pedro 2022).

**[D] Bat adjustments** (0.9 kg, 84 cm, one hand):
- Moment of inertia about the hand ≈ 0.25 kg·m² for a barrel-heavy bat vs ≈ 0.035 kg·m² for a tennis racket (rough estimates). With n = 0.27 (Cross & Bower), angular speed ≈ (0.25 / 0.035)^−0.27 ≈ **0.6×** that of the racket.
- **Stretch the distal timeline ×1.3–1.6.** Contact-relative event times become roughly: turn complete −0.32 s, forward swing start −0.36 s, pelvis peak −0.10 s, trunk peak −0.08 s, IR peak +0.03 s, forward motion end +0.09 s.
- Peak angular speeds: pelvis ~400–500, trunk ~550–700 and shoulder IR ~450–550 deg/s.
- Bat speed at the sweet spot: ~15–20 m/s. This assumes a female forehand racket speed of ~28 m/s (0.86 × the male 33 m/s, using the serve sex ratio) × 0.6.
- These are starting values for tuning, **not measurements**.

**One-handed vs two-handed:** keep the reductions from `striking_throwing.md` §3: less trunk share, trunk ~10–15° more closed at contact.

**Effort axis:** going from a light to a hard hit should raise ranges modestly (+16–38%) and velocities a lot (+56–176%) (Seeley 2011). Animate effort mainly through speed, not pose.

### 5b. Overhead one-handed bat smash

**Sourced template** (female serve and spike):
- Sequence: leg load (front knee ~69°, back knee ~88°) → lead-knee extension peak ≈ −0.18 s → trunk twist peak −0.075 s (women) → max ER (the female serve reaches 141°, the spike 160°; the event time is unresolved, ≈ −0.09 s) → elbow extension (~1500 deg/s) → wrist flexion (~1900 deg/s) → shoulder IR peak at about contact.
- At contact: shoulder abduction ≈ 100–105° (serve) to 130° (spike), elbow flexion 20–35°, trunk ~48° above horizontal (serve).
- The female sub-maximal **roll shot** (ER 129°, IR 1315 deg/s, elbow flexion at contact 43°) is a good template for a controlled smash.

**[D] Heavy implement:** with ~0.9 kg in the hand, arm velocities drop to ~0.3–0.4× and trunk/pelvis velocities to ~0.7× (Fleisig 2017, applied as ratios):
- IR ~600–800 deg/s
- elbow extension ~500–650 deg/s
- trunk ~500 deg/s

With a bat's much larger moment of inertia, expect speeds at or below these.

**Wrist:** use a dart-thrower path. The wrist cocks into radial deviation + extension, then snaps 60–80° toward ulnar deviation + flexion in a plane ~40° off sagittal (hammering data). Lower the ER lay-back (a bat cannot be laid back like a racket at speed; inference).

### 5c. Left-hand bottle throw (~1 kg, non-dominant)

**Footwork:** stride and brace on the RIGHT foot.

**Timing:**
- Use the pitching percentage template in `striking_throwing.md` §4. Its **relative** timing is valid across 0.2–0.8 kg (van den Tillaar & Ettema 2004).
- Set T (front-foot contact → release) to **0.16–0.22 s** [D]. Lower bound: elite women's 0.6 kg javelin, 0.138 s [V]. Add time for 1 kg (movement time rises with mass) and for the non-dominant arm.
- This agrees with, and slightly tightens, the 0.18–0.25 s guess in the earlier note.

**[D] Peak velocities** (Fleisig 0.91 kg values × ~0.8 for female and non-dominant): pelvis ~300–350, trunk ~650–750, elbow extension ~700–800 and IR ~1500–1800 deg/s.

**Release:**
- Angle 38–45° (javelin 38°, female grenade 43°).
- Height ≈ 1.03–1.06 × stature. Javelin women release at 1.86 m; the winner released at 103.4% of her own height [V].
- Trunk ~60° from horizontal at release (javelin).

**[D] Release speed** for a lob: 10–14 m/s. On flat ground a 45° throw at 10 m/s carries ~10 m and at 14 m/s ~20 m. The maximal dominant-arm ceiling is ≈ 16 m/s (female handball 19.2 m/s × (1/0.45)^−0.21, an exponent fitted to Cross's 2.4× / 60× figure).

**Non-dominant look** (Sachlikidis & Salter 2007):
- Pelvis and torso start rotating **together** (no separation delay).
- Less ER lay-back and less elbow flexion before extension.
- Lower front-knee lift; the brace knee stays flexed (does not extend) through arm acceleration.

### 5d. Recovery and return to guard

**[D] Rule of thumb from the punch data:** retraction ≈ 1.4–1.6 × the strike's forward phase (experienced boxers 169 ms retraction vs 111 ms throw; novices slower). For a one-handed bat swing with a forward swing of ~0.35 s [D]:
- decelerate over ~0.1–0.2 s past contact;
- return to guard in ~0.4–0.6 s;
- end with a split-step-like unweighting timed to the next cue (Uzu 2009).

The bottle arm and the empty or bottle-holding arm should never "pause" at the top of a backswing: a pause costs speed (≈20% for a 1.5 s pause).

---

## 6. Gaps (searched for, not found or not retrievable)
- **Women's forehand:** no 3D group kinematics of a female one-handed forehand were found. There is only a 50 fps single-player case (Sharapova) and a mixed sample (5 F of 20). Whiteside et al. 2013 (female serve vs age, J Appl Biomech 29:573–582) yielded only the abstract.
- **Forehand phase durations:** unit-turn and backswing start → end durations in ms were not found. Only the forward swing (~0.26 s to impact) and event times relative to impact are sourced. Elliott, Marshall & Noffal / Elliott, Takahashi & Noffal 1997 joint angles were not retrieved directly, only via reviews. Kibler's forehand papers were not retrieved.
- **Heavy one-handed swings:** no peer-reviewed kinematics for sledgehammer, axe chopping, police baton, escrima/kali stick, sabre or sword cuts, cricket one-handed or field-hockey one-handed strikes. Hammering papers give wrist data only (Côté 2005 gives no numbers in the abstract).
- **Serve phase durations** (ball toss → racket low point → impact) were not retrieved. Max-ER timing is contradictory in Kovacs & Ellenbecker 2011.
- **Throwing ~1 kg:**
  - Cross 2004 (Am J Phys 72:305–312) speeds per mass were not read; only the 2.4× / 60× summary is available.
  - Marques et al. 2010 (women, 0.45–5 kg) was unreadable: the journal site was down.
  - No timing values for the 0.9 kg hold (Fleisig 2017 gives none).
  - No study of throwing a bottle, or an underarm/sidearm lob of a ~1 kg object.
  - Grenade kinematics exist only as a two-person, internally inconsistent study. US Army ARL grenade-task timing (Swoboda et al. 2015, DTIC ADA614895) was blocked (HTTP 403).
- **Non-dominant throws:** no numbers (velocities, timing) were retrieved from Sachlikidis & Salter 2007.
- **Hit reaction:**
  - No sourced ms values for postural or stepping responses to an external push.
  - Snippet-level, unattributed: automatic postural responses begin ~70–120 ms after perturbation, with longer-latency responses at 120–180 ms [S, source page not identified].
  - Jacobs & Horak 2007 (J Neural Transm 114:1339) was read but gives no ms latencies.
  - The impact duration of bat-on-body contact was not searched.
- **Female serve full paper:** Elliott et al. 2013 ISBS is a 4-page proceedings paper. Its male comparison values are literature means, not a matched sample.
