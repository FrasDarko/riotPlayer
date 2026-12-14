# Sagittal gait joint angles: walk, run, sprint (key values at gait events)

The goal is key values for a piecewise gait generator: a 175 cm athletic female, with hip, knee, ankle and MTP joints plus the pelvis.

**Tags.**
- **[V]**: read in the source text or table.
- **[Vf]**: digitised by me from a source figure, by pixel scan of the extracted figure image. Accuracy is about ±2–3° and ±2 % of the cycle.
- **[S]**: secondary source or search snippet.
- **[R]**: recalled, not verified.
- **[D]**: my derivation or computation from tagged inputs. It is not a source value.

**Sign conventions.**
- Hip flexion +, extension −. The angle is the femur relative to the *pelvis*. In Novacheck (Gillette) and Plug-in-Gait-type models, the pelvis frame is the ASIS–PSIS line. See §7, derivation 1.
- Knee flexion +, where 0 = full extension.
- Ankle dorsiflexion +, plantarflexion −, where 0 = foot ⟂ tibia.
- Pelvic tilt: + = anterior, measured relative to the lab horizontal.
- % = percent of the gait cycle (stride), starting at initial contact (IC) of the same foot.

---

## 0. Sources used (full refs)

| Key | Reference | Access |
|---|---|---|
| NOV | Novacheck TF (1998) "The biomechanics of running", *Gait & Posture* 7(1):77–95, [DOI 10.1016/S0966-6362(97)00038-6](https://doi.org/10.1016/S0966-6362(97)00038-6). Gillette lab: walk 1.2, run 3.2, "sprint" 3.9 m/s; 15 strides each. Elite 9.0 m/s curves are adapted from Mann & Hagy 1980 (2 sprinters). | Full text read; Fig 5 and Fig 6 digitised ([PDF copy](https://www.niccostiff.co.uk/wp-content/uploads/2020/02/Biomechanics-of-running-gait.pdf)) |
| MOI | Moissenet F, Leboeuf F, Armand S (2019) "Lower limb sagittal gait kinematics can be predicted based on walking speed, gender, age and BMI", *Sci Rep* 9:9510, [DOI 10.1038/s41598-019-45397-4](https://doi.org/10.1038/s41598-019-45397-4). n = 54 (24 F), 0–1.75 m/s. | Table 2 read ([PMC6606631](https://pmc.ncbi.nlm.nih.gov/articles/PMC6606631)) |
| FUK17 | Fukuchi RK, Fukuchi CA, Duarte M (2017) "A public dataset of running biomechanics and the effects of running speed…", *PeerJ* 5:e3298, [DOI 10.7717/peerj.3298](https://doi.org/10.7717/peerj.3298). n = 28, treadmill, shod. | Table 4 read ([PMC5426356](https://pmc.ncbi.nlm.nih.gov/articles/PMC5426356)) |
| HEI | Heiderscheit BC et al. (2011) "Effects of step rate manipulation on joint mechanics during running", *MSSE* 43(2):296–302, [DOI 10.1249/MSS.0b013e3181ebedf4](https://doi.org/10.1249/MSS.0b013e3181ebedf4). n = 45, 2.9 ± 0.5 m/s. | Table read ([PMC3022995](https://pmc.ncbi.nlm.nih.gov/articles/PMC3022995)) |
| CHA | Chatzilazaridis I et al. (2024) "Effects of age and sex on the kinematics of the sprinting technique in the maximum velocity phase", *Appl Sci* 14(14):6057, [DOI 10.3390/app14146057](https://doi.org/10.3390/app14146057). Adult women: n = 8, national level, 1.68 m. | Table read |
| FANG | Fang X, Liu C, Jiang Z (2018) "Reference values of gait using APDM movement monitoring inertial sensor system", *R Soc Open Sci* 5:170818, [DOI 10.1098/rsos.170818](https://doi.org/10.1098/rsos.170818). n = 292 (153 F). | Table read ([PMC5792878](https://pmc.ncbi.nlm.nih.gov/articles/PMC5792878/)) |
| ALT | Altman AR, Davis IS (2012) "A kinematic method for footstrike pattern detection in barefoot and shod runners", *Gait Posture* 35(2):298–300, [DOI 10.1016/j.gaitpost.2011.09.104](https://doi.org/10.1016/j.gaitpost.2011.09.104). | Text read ([PMC3278526](https://pmc.ncbi.nlm.nih.gov/articles/PMC3278526)) |
| FAL | Falbriard M et al. (2020) "Drift-free foot orientation estimation in running using wearable IMU", *Front Bioeng Biotechnol* 8:65, [DOI 10.3389/fbioe.2020.00065](https://doi.org/10.3389/fbioe.2020.00065). | Text read ([PMC7031162](https://pmc.ncbi.nlm.nih.gov/articles/PMC7031162)) |
| LAKE | Lake MJ, Smith G (2016) "The influence of sprint spike bending stiffness on sprinting performance and metatarsophalangeal joint function", *Footwear Science* 8(2):109–118, [DOI 10.1080/19424280.2016.1143038](https://doi.org/10.1080/19424280.2016.1143038). | Accepted manuscript read ([LJMU](https://researchonline.ljmu.ac.uk/id/eprint/3323/)) |
| SMI18 | Smith AJJ, Lemaire ED, Nantel J (2018) "Lower limb sagittal kinematic and kinetic modeling of very slow walking for gait trajectory scaling", *PLoS One*. | Table 2 read ([PMC6141077](https://pmc.ncbi.nlm.nih.gov/articles/PMC6141077)) |
| RUM | Rumble DD, Hurt CP, Brown DA (2018) *PLoS One* 13:e0191247, [DOI 10.1371/journal.pone.0191247](https://doi.org/10.1371/journal.pone.0191247). | Table 1 read |
| XIE | Xie P-P, Bíró I, Liang M (2022) "Sex-specific differences in biomechanics among runners: a systematic review with meta-analysis", *Front Physiol* 13:994076, [DOI 10.3389/fphys.2022.994076](https://doi.org/10.3389/fphys.2022.994076). | Abstract and discussion read |
| M&H | Mann RA, Hagy J (1980) "Biomechanics of walking, running, and sprinting", *Am J Sports Med* 8(5):345–350, [DOI 10.1177/036354658000800510](https://doi.org/10.1177/036354658000800510). | Abstract only, via search snippet [S] |
| PERRY | Perry J, Burnfield JM (2010) *Gait Analysis*, 2nd ed., SLACK. Phase percentages taken as quoted by [AAPMR PM&R KnowledgeNow](https://now.aapmr.org/biomechanics-normal-gait/). | Secondary [S] |
| NAW | Nawoczenski DA, Baumhauer JF, Umberger BR (1999) "Relationship between clinical measurements and motion of the first metatarsophalangeal joint during gait", *J Bone Joint Surg Am* 81(3):370–376 ([PubMed 10199275](https://pubmed.ncbi.nlm.nih.gov/10199275/)). | Abstract snippet [S] |

---

## 1. Event timing (% of gait cycle)

| Event | Walk | Run | Sprint |
|---|---|---|---|
| Toe-off / stance fraction | **62 %** at 1.2 m/s [V] NOV, M&H [S]. Female at 1.4 m/s: **62.3 %** [D] from MOI. | **39 %** at 3.2 m/s [V] NOV. 31 % [S] M&H. | **36 %** at 3.9 m/s [V] NOV text (Fig 6a caption says 37 %). **22 %** at 9.0 m/s, elite [V] NOV/M&H. Female sprinters at 7.8 m/s: contact = 45.6 % of step → **≈ 22.8 % of stride** [D] from CHA. |
| Walking phases, Perry [S] | IC 0–2, LR 2–12, MSt 12–31, TSt 31–50, PSw 50–62, ISw 62–75, MSw 75–87, TSw 87–100 | — | — |
| Rockers, Perry [S] | Heel rocker = LR (to foot flat). Ankle rocker = MSt (foot flat → heel lift). Forefoot rocker = TSt (heel lift → toe break). Heel-off ≈ **31 %**. | — | — |
| Female walk at 1.4 m/s, MOI key-point times [D] | Ankle min after IC (≈ foot flat) **6.2 %**; loading knee peak 13.6 %; mid-stance 30.9 %; stance knee min 37 %; ankle DF max 45.6 %; hip ext max 52.3 %; FO 62.3 %; ankle PF max 64.3 %; swing knee max 72.6 %; ankle swing max 83.2 %; hip swing max 87.6 %; knee at ¾ swing 90.7 % | — | — |
| Running phases, NOV [V] | — | Absorption runs from swing reversal through IC to stance reversal (StR). Generation runs from StR through TO to swing reversal. | Same as running. Initial contact moves from the hindfoot to the forefoot. |
| Speed trend | — | — | NOV [V]: "Less time is spent in stance as the athlete moves faster." Double float increases with speed. |

---

## 2. Walking (target ≈ 1.4 m/s)

### 2a. Novacheck 1.2 m/s, mixed-sex lab norm, Fig 5/6 [Vf]

| Event (%) | Hip | Knee | Ankle | Pelvic tilt |
|---|---|---|---|---|
| IC (0) | 35 | 10 | −5.5 | 12 |
| Foot flat (~3–6) | 34 | 15 | −6 (shallow) | 11 |
| End LR (12) | 29 | **19–20 (peak)** | +1.5 | 11 |
| Mid-stance (30) | 10 | 9 | +10 | 12 |
| Heel-off / TSt (40) | ≈ 0 | **5.8 (min)** | **+12 (max)** | 12 |
| Max hip ext (≈ 50) | **−8.7** | 12 | +5.6 | 11.6 |
| Toe-off (62) | +2.5 | 42 | **−16 (min, at ~62–63)** | 10.4 |
| Peak swing knee (~72) | 22 | **59–60** | −7 | 11 |
| Mid-swing (~84–87) | 34 | 30 → 20 | ≈ 0 (swing max) | 11.6 |
| Terminal swing (~88–96) | **34.8 (max ~88)** | 5.5 (min ~96) | −4 | 11.4 |

Pelvic tilt in walking is ≈ 10.3–12.2° anterior, a range of about 2°, with two small waves per stride [Vf]. NOV text [V]: "Maximum knee flexion during swing is about 60° in normal walking."

### 2b. Female predicted at 1.4 m/s from Moissenet 2019 regression [D, using V coefficients]

Inputs:
- Sex coded female = 0, age 25, BMI 21.2.
- Leg length L (ASIS→medial malleolus) = 0.92 m, taken from `anthropometry.md`.
- Dimensionless speed v* = v/√(gL) = 0.466.
- Regression RMSE: hip 5.5°, knee 4.8°, ankle 3.4°.

| Key-point | % | Hip | Knee | Ankle |
|---|---|---|---|---|
| Foot strike | 0 | 27.7 | −2.5 (model artefact; clamp ≥ 0) | −1.2 |
| Ankle min after FS (foot flat) | 6.2 | | | −4.8 |
| Loading knee max | 13.6 | | 11.2 | |
| Mid-stance | 30.9 | 3.2 | | 9.0 |
| Stance knee min | 37.0 | | 0.0 | |
| Ankle DF max | 45.6 | | | 14.7 |
| ¾ stance | 47.4 | | 4.9 | |
| Hip ext max | 52.3 | **−11.7** | | |
| Foot off | 62.3 | −4.6 | 34.8 | |
| Ankle PF max | 64.3 | | | **−16.6** |
| Swing knee max | 72.6 | | **55.3** | |
| Ankle swing max | 83.2 | | | 5.3 |
| Hip swing max | 87.6 | **28.6** | | |
| ¾ swing | 90.7 | | 7.9 | |

**Regression form [V].** For each key-point, the value is `intercept + b_v·v* + b_age·age + b_sex·sex + b_BMI·BMI`, with separate equations for timing and for angle. The full Table 2 is in [PMC6606631](https://pmc.ncbi.nlm.nih.gov/articles/PMC6606631). Timing is given as a frame index from 1 to 101, so % = index − 1. Example rows [V]:

| Key-point | Measure | Intercept | b_v | b_age | b_sex | b_BMI |
|---|---|---|---|---|---|---|
| HIS1 (hip at FS) | angle | 9.1713 | 20.4474 | −0.0393 | −4.8000 | 0.4698 |
| KNS6 (swing knee max) | angle | 41.6388 | 21.6639 | NS | −1.7741 | 0.1663 |
| KNS6 | timing | 77.0733 | −7.4887 | NS | −0.5444 | NS |
| ANS5 (ankle PF max) | angle | −9.3038 | −15.5580 | NS | 1.4280 | NS |
| HIS4 / KNS5 (foot off) | timing | 73.4992 | −21.8230 | NS | −0.4234 | NS |

The authors fit waveforms through these key-points with quintic splines, using velocity and acceleration constraints at each key-point [V]. This is a ready-made generator recipe.

### 2c. Perry textbook values [S]

These come via AAPMR: knee flexes to about **15°** in LR; ankle is about **5° DF** in mid-stance; at IC the hip is flexed, the knee nearly extended and the ankle at neutral.

The rest of Perry's per-phase angle tables are recalled, not verified [R]:
- Hip ≈ 20–30° at IC.
- Trailing-limb "apparent hyperextension" ≈ 20° at TSt.
- Ankle ≈ 10° DF at TSt and ≈ 15–20° PF at PSw.
- Knee ≈ 35–40° at PSw and ≈ 60° in initial swing.

### 2d. Walking speed dependence

**Per m/s, for this character** [D]: these are the MOI coefficients ÷ √(gL) = 3.00.
- Hip at FS: +6.8°.
- Peak hip extension: −5.7°.
- Hip at FO: −9.9°.
- Hip swing max: +4.6°.
- Loading knee: +10.4°.
- Knee at FO: −4.1°.
- Swing knee max: +7.2°.
- Ankle PF max: −5.2°.
- Ankle DF max: −0.8°.
- Foot-off timing: −7.3 % per m/s.

**Slow walking (0.2–0.8 m/s only)**, SMI18 linear fits [V], speed s in m/s, n = 30 (15 F):
- Hip flexion in early stance = 6.97s + 12.52.
- Hip extension = −7.46s − 7.17.
- Hip flexion in swing = 6.03s + 15.94.
- Knee in loading response = 10.21s + 1.63.
- Knee in swing = 13.37s + 47.39.
- Ankle PF in swing = −12.16s − 3.14.

Do not extrapolate these above 0.8 m/s.

**Lelas et al. 2003** (*Gait Posture* 17:106) [S]: 27 peak sagittal parameters were regressed on speed, and kinetics were more predictable than kinematics. No coefficients were accessible (abstract only).

---

## 3. Running (target ≈ 3–4 m/s)

### 3a. Novacheck run 3.2 m/s, Fig 5/6 [Vf]

| Event (%) | Hip | Knee | Ankle | Pelvic tilt |
|---|---|---|---|---|
| IC (0) (heel strike) | 49 | 31–33 | +11.6 | 21.8 |
| Stance reversal / mid-stance (14–16) | 36 (14 %) | **44.8 (max, 14 %)** | **+29.8 (max DF, 16 %)** | 21 |
| Toe-off (39) | −3.7 (≈ max ext, plateau −4 to −5 at 39–45) | 24–28 (stance min ≈ 24.4 at ~37) | −17 | 21 |
| Ankle PF max (45) | −4 | 41 (rising) | **−21.0** | 19 |
| Peak swing knee (~66) | 36 | **≈ 89** | +7 | 18.6 |
| Ankle swing max (75) | 52 | ≈ 73 | **+12.0** | 20.7 |
| Hip swing max (~82) | **55.3** | ≈ 50 | +10 | 21.3 |
| Terminal swing (95) | 48.8 (hip extends before IC) | **21.9 (min)** | +4.4 | 19.1 |

**NOV text [V].**
- Running stance knee "flexes to approximately 45°", then extends to "an average of 25°".
- Swing knee is about 90°.
- IC is with the heel, needing "greater ankle dorsiflexion" than walking.
- About 80 % of distance runners are rearfoot strikers.
- In running and sprinting, maximum hip extension is similar to walking but occurs at toe-off.
- "the hip extends during the second half of swing phase … in preparation for initial contact."
- Pelvic tilt [Vf] is ≈ 16.7–22.2° anterior, about 9–10° more anterior than walking, with two waves per stride (minimum at ~55–58 %).

### 3b. Peaks vs running speed, FUK17 Table 4 [V] (mean ± SD)

| Variable | 2.5 m/s | 3.5 m/s | 4.5 m/s | Slope per m/s [D] |
|---|---|---|---|---|
| Max hip flexion | 43.75 ± 6.06 | 52.76 ± 5.75 | 60.50 ± 6.06 | +8.4 |
| Max hip extension | −3.58 ± 4.85 | −7.95 ± 4.58 | −11.75 ± 4.78 | −4.1 |
| Max knee flexion (swing) | 93.52 ± 10.36 | 108.68 ± 10.65 | 119.12 ± 10.37 | +12.8 |
| Max ankle DF | 26.36 ± 2.93 | 26.54 ± 2.49 | 26.79 ± 2.51 | ≈ 0 |
| Max ankle PF | −16.62 ± 5.50 | −20.47 ± 4.71 | −23.17 ± 4.72 | −3.3 |
| Stride length (m) | 1.86 | 2.46 | 2.96 | |
| Cadence (strides/min) | 80.82 | 85.68 | 91.74 | |
| Rearfoot / midfoot / forefoot strike (%) | 68 / 14 / 18 | 68 / 18 / 14 | 61 / 21 / 18 | |

**HEI at 2.9 m/s, preferred step rate [V].**
- Knee at IC 17.8 ± 4.0°.
- Peak knee in loading response 46.3 ± 4.5°.
- Peak hip flexion in loading response 26.7 ± 5.5°.
- IC foot inclination 5.5 ± 7.6° (mixed strike).
- COM–heel horizontal distance at IC 9.2 cm.

Raising step rate by 10 % lowers the loading-response knee peak to 42.8° and hip flexion to 23.6° [V].

HEI's hip at IC is far lower than NOV's 49°. That reflects the pelvis model and static offset (§7, derivation 1), not a real 20° difference.

---

## 4. Sprinting

### 4a. Novacheck "sprint" 3.9 m/s (forefoot contact, non-elite), Fig 5/6 [Vf]

| Event (%) | Hip | Knee | Ankle | Pelvic tilt |
|---|---|---|---|---|
| IC (0) (forefoot) | ≈ 48 | ≈ 26 | ≈ +1 | 22 |
| Stance peak (12–13) | 32 | **39.5** | **+18.6** | 22.9 |
| Stance knee min (30–33) | −0.3 → −5 | **≈ 21** | −15 → −18 | 24.2 |
| Toe-off (36–37) | −6.5 (max ext −7.1 at 39) | ≈ 22 | ≈ −27 | 23.8 |
| Ankle PF max (44) | −5 | ≈ 45 | **−32.3** | 22 |
| Peak swing knee (~65–66) | 41 | **≈ 106** | −11.6 | 19.6 |
| Hip swing max (~81) | **64.6** | ≈ 62 | −6.5 | 21.9 |
| Late swing (90) | 59 | ≈ 39 | −10.6 (stays PF) | 20.4 |
| Pre-IC (97–99) | 47 | ≈ 28 | −8 | 19.4 |

**NOV text [V].**
- In sprinting, stance knee absorption is shorter and the knee flexes less; propulsion extension peaks "at 20°".
- Swing knee is 105°; "The highly trained athlete in a full sprint may exhibit up to 130°".
- In sprinting IC is "on the forefoot", and the ankle is "more neutral or slightly dorsiflexed".
- Stance DF is lower than in running; PF at push-off is greater.
- Swing ankle DF is lower than in walking or running: "Dorsiflexion to a neutral position is not necessary for toe clearance during sprinting".
- Pelvic tilt is ≈ 19.4–24.2° [Vf], and "as speed increases, the pelvis and trunk tilt further forward."

### 4b. Elite 9.0 m/s (Mann & Hagy data, 2 sprinters), NOV Fig 6 [Vf], low confidence

| Measure | Value |
|---|---|
| Ankle at IC | **−8 to −10** (plantarflexed) |
| Peak DF | **+9 at ~10 %** |
| Ankle at TO (22 %) | **≈ −11** |
| Ankle PF max | **−19 at ~28–30 %** |
| Ankle in swing | ≈ 0 to +1 at 50–65 %, then PF again: **−19 at ~90 %** (pre-contact pointing) |
| Knee at IC | ≈ 33 |
| Knee at TO | ≈ **52** ("the knee does not extend during the 2nd half of stance" [V]) |
| Knee swing peak | **≈ 130 at 52–55 %** |

Modern female data (4c) show the knee at ≈ 26° at take-off. Treat the 52° as dated or method-dependent.

### 4c. Adult female sprinters at max velocity, VxTO 7.82 ± 0.65 m/s, CHA [V]

The source gives 2D included angles. Flexion = 180 − angle is my conversion [D].

| Variable | Value [V] | As flexion / inclination [D] |
|---|---|---|
| Knee at touchdown | 148.7 ± 6.7° | **31° flexion** |
| Knee min in stance (amortisation) | 139.1 ± 5.5° | **41° flexion** |
| Knee at take-off | 154.2 ± 5.2° | **26° flexion** |
| Swing knee min (during support of other leg) | 33.9 ± 5.1° | **≈ 146° flexion** (heel to buttock) |
| Ankle at touchdown | 109.1 ± 6.0° | ≈ 19° PF *if* neutral = 90° (neutral not stated) |
| Ankle at take-off | 131.4 ± 4.1° | ≈ 41° PF (same caveat) |
| Support leg (ankle–hip line) at TD | 75.7 ± 4.9° to horizontal | foot **14.3° ahead** of vertical |
| Support leg at TO | 54.7 ± 2.3° to horizontal | **35.3° behind** vertical |
| Swing thigh at take-off | −18.5 ± 7.0° to horizontal | ≈ 71.5° thigh flexion from vertical (my sign interpretation) |
| Contact / flight time | 0.11 / 0.14 s | — |
| Step length | 1.95 m (115.7 % of height) | — |
| Step frequency | 4.01 Hz | — |
| Take-off vertical velocity | 0.62 m/s | — |

---

## 5. Foot, MTP, clearance, vertical excursion

**Foot-to-ground angle (pitch).**
- Walk IC, women aged 20–29 [V] FANG (APDM IMU, n = 20): **20.2 ± 4.1°**; men 27.6 ± 5.0°.
- Walk toe-off (angle just before the foot leaves the ground) [V]: women **70.4 ± 6.1°**, men 70.0 ± 4.3°.
- Both angles rise with speed and stride length (r = 0.67–0.82) [V]. No regression coefficients were given.
- Running IC [V] ALT, relative to the standing foot, + = toe up:
  - Shod: FSA = −0.39·SI + 27.4. SI = strike index, the % of foot length from the heel.
  - Rearfoot strike if FSA > 8°, midfoot if −1.6° to 8°, forefoot if < −1.6°.
  - Rearfoot strikers therefore land at ≈ 15–27° [D].
- Running stance range [V] FAL, 26 runners at 8–16 km/h, 95 % interval: IC pitch −12.5 to +18.2°; terminal-contact "pushing angle" −41.6 to −68.9°.
- Sprint: forefoot contact [V] NOV. No foot pitch number was found.

**MTP (toe) extension.**
- Walking first-MTP dorsiflexion: mean **42°** during gait [S] NAW (n = 33).
- Another cohort: 29.2 ± 6.9° peak [S] (Turner et al., cited in [Allan et al. 2020, J Foot Ankle Res](https://doi.org/10.1186/s13047-020-00404-0)).
- Sprint MTPJ range of motion in stance, in spikes [V] LAKE:
  - 12 sprinters at ~8.5 m/s: 37.5–40.5° (group means across shoe conditions).
  - Female case study at ~8.1 m/s: 37.9–46.8°.
  - Spikes cut MTP ROM by ~18 % vs barefoot (Smith, Lake & Lees 2014, cited by LAKE) [S].
- Distance running MTP: no number found.

**Swing clearance.**
- Walking minimum toe clearance **1.29 cm**, variability about 4 mm (Winter 1992, *Phys Ther* 72:45, [DOI](https://doi.org/10.1093/ptj/72.1.45)) [S].
- Across studies the range is 0.85–3.5 cm ([PMC3747961](https://pmc.ncbi.nlm.nih.gov/articles/PMC3747961)) [S].
- A toe-marker-based minimum (marker on the shoe, so it reads higher) stays ≈ **7.5–7.7 cm** from 0.35 to 1.7 m/s, i.e. barely speed-dependent [V] RUM (age 57 ± 16).
- Peak heel height: **no source found**. FK estimates are in §7, derivation 3.

**Hip / COM vertical excursion.**
- Walking: see `locomotion_turning.md` (COM ≈ 2.7 → 4.8 cm from 0.7 → 1.6 m/s; peak at mid-stance).
- Running at 2.9 m/s: COM vertical excursion **8.7 ± 1.3 cm**; 7.3 cm at +10 % step rate and 10.7 cm at −10 % [V] HEI.
- Sprint at 7.8 m/s: the rise above take-off height in flight ≈ v²/2g = 0.62²/19.6 ≈ **2 cm** [D] from CHA. Stance lowering is not found.

---

## 6. Sex differences (sagittal)

**Walking** [V] MOI (sex coded male = 1, so the negative male coefficient means women are higher):
- Women have **≈ 4.8–6.4° more hip flexion** at all hip key-points.
- Knee: +1.2–2.6° more flexion at foot strike, mid-stance, foot off and swing.
- Ankle: ≈ 0.5–1.4° more plantarflexion at foot strike and at the PF peak.
- Authors [V]: "hip tends to be more flexed in women". Cho et al. linked this to greater anterior pelvic tilt in women.
- FANG [V]: women's foot strike angle is ≈ 7° lower than men's (20 vs 27.6° at age 20–29).

**Running** [V] XIE:
- Women: "significantly greater hip flexion angle, hip adduction angle, and hip internal rotation angle but smaller knee flexion angle".
- Ferber et al. 2003 values via XIE Table 3 [S]: peak hip adduction 9.19 (F) vs 5.59° (M); hip internal rotation 11.17 vs 7.02°.
- Sagittal differences are a few degrees; the out-of-plane hip motion is the visible female signature.

---

## 7. How to use in a generator

### Sourced (use as-is)

1. **Stance fraction by speed.**
   - Walk ≈ 62 %. For the female character use MOI foot-off timing: 73.5 − 21.8·v* (index units, % = index − 1).
   - Run 39 % (3.2 m/s); sprint 36 % (3.9 m/s); ≈ 22–23 % at 8–9 m/s.
2. **Walking key-frames.** Use the §2b MOI row set (female, age, BMI, speed). Each key-point has its own timing equation. MOI's method is to spline through key-points with quintic splines.
3. **Running peaks vs speed.** Use the FUK17 table (2.5 → 4.5 m/s). Use the NOV 3.2 m/s rows for the shape and timing of the curve.
4. **Sprint.**
   - Female max-velocity targets from CHA: knee 31° at touchdown, 41° at amortisation, 26° at take-off, ≈ 146° in swing; leg 14° ahead of vertical at TD and 35° behind at TO.
   - Contact 0.11 s, flight 0.14 s, 4.0 Hz.
   - Forefoot contact; the ankle does not return to neutral in swing (NOV).
5. **Foot pitch and toe joint.**
   - Walk: foot pitch at IC 20°, at toe-off ≈ 70°; MTP extension ≈ 30–42° at toe-off.
   - Sprint: MTP ROM ≈ 38–47°.
   - Running rearfoot strike: FSA > 8°, typically ≈ 15–27°.

### My derivations (verify visually)

1. **Hip/pelvis offset.** Lab hip angles are relative to an ASIS–PSIS pelvis that is tilted ≈ 10–12° anterior even in walking.
   - Unambiguous thigh-to-vertical ≈ hip − pelvic tilt, from the same dataset [D].
   - NOV values from this: walk IC ≈ +23°, max extension ≈ −20° at ~50 %; run IC ≈ +27°, TO ≈ −25°, swing max ≈ +34°; sprint IC ≈ +26°, TO ≈ −30°, swing max ≈ +43°.
   - If the rig's pelvis rest pose is the standing pose, set rig hip = lab hip − static tilt (≈ 10° [R]). Then add only the *change* in tilt: walk ≈ 0 ± 1°; run/sprint +9 to +12° forward relative to walk (NOV).
   - NOV Fig 6c "thigh position" numerically equals hip **+** tilt (walk IC 47°). This is geometrically implausible, so use Fig 6c for timing only.
2. **Knee.** Clamp at ≥ 0–3°. MOI's −2.5° at foot strike is a marker/model offset.
3. **Swing heel height comes from FK, not from authoring.** Rough FK estimates, assuming thigh 0.41 m, shank 0.436 m and HJC height ≈ 0.88–0.90 m:
   - Walk, at peak knee flexion (thigh ≈ +11°, knee 59°): ankle ≈ 0.19–0.21 m above the floor.
   - Run 3.2 m/s (thigh ≈ +16°, knee 89°, HJC ≈ 0.84 m): ankle ≈ 0.32 m.
   - Sprint 3.9 m/s (knee 106°): ankle ≈ 0.43 m.
   - These are sanity checks only. Assert toe clearance ≥ ~1.3 cm (walk MTC).
4. **Foot pitch at IC does not close from the joint chain.** FK from NOV walk angles gives ≈ 8–13° of toe-up pitch, against the measured 20° (FANG). Lab models differ by several degrees.
   - Author the foot pitch at IC and TO directly as sourced targets.
   - Let the ankle absorb the difference.
   - Lock the stance foot and roll heel → foot flat (~6 %) → heel-off (~31 %) → toe-off.
5. **Running speed blend.** Use linear slopes per m/s (hip flexion +8.4, hip extension −4.1, knee +12.8, ankle PF −3.3) between 2.5 and 4.5 m/s.
   - Above that, saturate: knee ≈ 130–146°, hip flexion ≈ 65–70° (relative to pelvis).
   - Reduce stance DF and swing DF toward sprint; move IC from heel to forefoot near the "sprint" regime (NOV point B).
6. **Gait asymmetry flags.**
   - Run/sprint: the hip extends in late swing, knee min at ~95 %. Walk: the hip holds or keeps flexing to ~88 %.
   - In running, pelvic tilt has a minimum at ~55–58 % and maxima at ~25–30 % and ~80–85 %.
7. **Female character.** Add ≈ +5° hip flexion in walking (MOI). Use a slightly lower foot strike angle than male data. Keep sagittal running similar but add hip adduction/IR out of plane (XIE).

---

## 8. Gaps / not accessed

- **Winter's normative tables** (book) and **Kadaba et al. 1989/1990** (*J Orthop Res*) were not accessed, so no values are given. NOV walk (1.2 m/s) and MOI stand in for them.
- **Perry's per-phase angle table**: only fragments were verified via AAPMR [S].
- **Not accessed at all**: Lelas 2003 coefficients, Schwartz 2008, Dicharry 2010, Schache et al. Mann & Hagy 1980 was abstract only (stance 62 / 31 / 22 %); its elite curves are available only through NOV Fig 6.
- **No source found** for:
  - Peak heel height in swing.
  - Foot pitch at sprint touchdown.
  - MTP angle in distance running.
  - Stance-phase COM lowering in sprinting.
- **Stance % per running speed** at 2.5–4.5 m/s: FUK17 gives cadence but not duty factor.
- **CHA ankle angles**: the neutral reference is undefined, so the PF conversions are uncertain.
- **NOV elite knee at TO (≈ 52°)** conflicts with modern data (≈ 26°).
