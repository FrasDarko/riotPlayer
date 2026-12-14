# Running and sprinting: full-body kinematics beyond the legs (arms, trunk, head, CoM, starts, stops, 180° turns)

Target: a 175 cm athletic female running at 3–10 m/s, with a 3D skeleton (pelvis, 3 spine segments, neck, head, clavicles, shoulders, elbows, wrists). She carries a 0.9 kg bat in the right hand and about 1 kg bottle in the left.

Companion notes:
- `gait_joint_angles.md` covers sagittal hip/knee/ankle for walk/run/sprint (Novacheck 1998, Fukuchi 2017, Chatzilazaridis 2024). Not repeated here, except knee drive (§3).
- `locomotion_turning.md` Q4–Q7 covers Kovše (female running pelvis ROM), Schache 2002, Lee & Farley 1998, Pontzer (qualitative), Kugler & Janshen, Nagahara 2014 (qualitative), Dos'Santos 2018 and walking turns.
- `walking_fullbody.md` is the walking counterpart of this note.

**Tags.**
- **[V]**: read in the source (full text, table or, where stated, abstract), fetched this session.
- **[Vf]**: read by me by eye from an enlarged source figure (mean curve). Accuracy is about ±3–5°, ±0.01 s, ±0.05 m, ±0.5 % stature. This is not a pixel scan.
- **[S]**: secondary. It was read in a review's full text about a primary study I did not read, or comes from an abstract or search snippet (stated).
- **[R]**: recalled, not verified. None are used.
- **[D]**: my derivation from tagged inputs, not a source value.

**Conventions.**
- **Lean** is the forward angle of a segment from vertical (+ = forward). Many sources give the angle to the horizontal, so lean = 90° − value [D].
- **Thigh angle** is the femur against lab vertical (+ = forward). It is not hip flexion relative to the pelvis.
- % = percent of the stride from touchdown (TD) of the reference leg.
- Speed bands: jog ≈ 3 m/s, run ≈ 4–5 m/s, sprint 7–10 m/s.

---

## 0. Source key

| Key | Reference | n / sex / condition | Access |
|---|---|---|---|
| CLK | Clark KP, Meng CR, Stearne DJ (2020) 'Whip from the hip': thigh angular motion, ground contact mechanics, and running speed. *Biol Open* 9:bio053546. [DOI 10.1242/bio.053546](https://doi.org/10.1242/bio.053546) | 40 (20 F, 1.67 m, 59 kg); overground 40 m; 3.1–10.0 m/s; 154 trials | Text, Tables 1–2, Suppl. Tables S2–S3 [V] |
| PON | Pontzer H, Holloway JH, Raichlen DA, Lieberman DE (2009) Control and function of arm swing in human walking and running. *J Exp Biol* 212:523–534. [DOI 10.1242/jeb.024927](https://doi.org/10.1242/jeb.024927) | 10 (4 F), 61.9 kg; treadmill run 2.0–3.0 m/s; control, arms folded, 1.2 kg per arm proximal to the elbow | Harvard DASH PDF [V] |
| YEG | Yegian AK, Tucker Y, Gillinov S, Lieberman DE (2019) Straight arm walking, bent arm running: gait-specific elbow angles. *J Exp Biol* 222:jeb197228. [DOI 10.1242/jeb.197228](https://doi.org/10.1242/jeb.197228) | 8 (4 F); run at Froude 1 = 2.90–3.22 m/s | Full PDF text [V]; figures not readable |
| MAC | Macadam P, Cronin JB, Uthoff AM, Johnston M, Knicker AJ (2018) Role of arm mechanics during sprint running: a review. *Strength Cond J* 40(5):14–23. [DOI 10.1519/SSC.0000000000000391](https://doi.org/10.1519/SSC.0000000000000391) | Review | Read in the authorised Japanese translation, NSCA Japan 27(1):49–58 (2020). Primary values are tagged [S] |
| OTS | Otsuka M, Ito T, Honjo T, Isaka T (2016) Scapula behavior associates with fast sprinting in first accelerated running. *SpringerPlus* 5:682. [DOI 10.1186/s40064-016-2291-5](https://doi.org/10.1186/s40064-016-2291-5) | 10 M; standing start, 5 m dash; 3D humerothoracic angles | Text, table [V]; Fig 2 [Vf] |
| FOL | Folland JP, Allen SJ, Black MI, Handsaker JC, Forrester SE (2017) Running technique is an important component of running economy and performance. *MSSE* 49(7):1412–1423. [DOI 10.1249/MSS.0000000000001245](https://doi.org/10.1249/MSS.0000000000001245) | 97 (47 F); treadmill; values averaged over 10, 11 and 12 km/h (2.8–3.3 m/s) | Table 2 image [V] |
| CAR | Carson NM et al. (2024) The effect of forward postural lean on running economy, kinematics, and muscle activation. *PLoS ONE*. [DOI 10.1371/journal.pone.0302249](https://doi.org/10.1371/journal.pone.0302249) | 16 (8 F); 3.58 m/s | Table 1 [V] |
| PAR | Paradisis GP, Bissas A, Pappas P, et al. (2019) Sprint mechanical differences at maximal running speed: effects of performance level. *J Sports Sci* 37(17):2026–2036. [DOI 10.1080/02640414.2019.1616958](https://doi.org/10.1080/02640414.2019.1616958) | 50 M; max speed 7.7 / 8.4 / 9.4 m/s groups | Accepted manuscript [V] |
| NAG14 | Nagahara R, Matsubayashi T, Matsuo A, Zushi K (2014) Kinematics of transition during human accelerated sprinting. *Biol Open* 3:689–699. [DOI 10.1242/bio.20148284](https://doi.org/10.1242/bio.20148284) | 12 M sprinters (1.74 m, 100 m in 10.71 s); 60 m from blocks; 60 cameras | Text maxima [V]; per-step values from Figs 4–5 [Vf] |
| NAG14i | Nagahara R et al. (2014) Kinematics of thorax and pelvis during maximal accelerated sprinting. *ISBS Proc* 32:381–384. [Link](https://ojs.ub.uni-konstanz.de/cpa/article/view/6065) | Same 12 M | Text [V]; numbers only in figures (not read) |
| KIN | King D, Burnie L, Nagahara R, Bezodis NE (2023) Relationships between kinematic characteristics and ratio of forces during initial sprint acceleration. *J Sports Sci*. [DOI 10.1080/02640414.2023.2172797](https://doi.org/10.1080/02640414.2023.2172797) | 14 M; blocks; mean of steps 1–4 | Tables 1, 3 [V] |
| STM | Standing RJ, Maulder PS (2017) The biomechanics of standing start and initial acceleration. *J Sports Sci Med* 16(1):154–162. [PMC5358026](https://pmc.ncbi.nlm.nih.gov/articles/PMC5358026/) | 10 M team sport (1.80 m); standing split stance; steps 1–3 | Table [V] |
| KUG | Kugler F, Janshen L (2010) Body position determines propulsive forces in accelerated running. *J Biomech* 43:343–348. [DOI 10.1016/j.jbiomech.2009.07.041](https://doi.org/10.1016/j.jbiomech.2009.07.041) | 28 M + 13 F | Abstract [V] |
| MIY | Miyashiro K, Nagahara R, Yamamoto K, Nishijima T (2019) Kinematics of maximal speed sprinting with different running speed, leg length, and step characteristics. *Front Sports Act Living* 1:37. [DOI 10.3389/fspor.2019.00037](https://doi.org/10.3389/fspor.2019.00037) | 79 M; 9.90 ± 0.46 m/s | Table 1 [V] |
| CHA | Chatzilazaridis I et al. (2024) *Appl Sci* 14:6057. [DOI 10.3390/app14146057](https://doi.org/10.3390/app14146057) | 8 adult F, 7.8 m/s | CoM values only [V] |
| HAR | Harper DJ, McBurnie AJ, Dos'Santos T, et al. (2022) Biomechanical and neuromuscular performance requirements of horizontal deceleration. *Sports Med* 52:2321–2354. [DOI 10.1007/s40279-022-01693-0](https://doi.org/10.1007/s40279-022-01693-0) | Review | Tables and text [V]; primary values [S] |
| CHE | Chen Z, Lyu M, Yin M, et al. (2025) Test-retest reliability … horizontal deceleration ability tests. *J Hum Kinet* 95:5–16. [DOI 10.5114/jhk/189659](https://doi.org/10.5114/jhk/189659) | 18 M; sprint 5/10/20 m then maximal stop | Table [V] |
| FAL20 | Falch HN, Rædergård HG, van den Tillaar R (2020) Effect of approach distance and change of direction angles … *Front Sports Act Living* 2:594567. [DOI 10.3389/fspor.2020.594567](https://doi.org/10.3389/fspor.2020.594567) | 23 M soccer; 45–180° turns from 4 or 20 m; Xsens | Table [V] |
| FAL21 | Falch HN, Kristiansen EL, Haugen ME, van den Tillaar R (2021) *J Funct Morphol Kinesiol* 6(4):83. [DOI 10.3390/jfmk6040083](https://doi.org/10.3390/jfmk6040083) | 25 **F** handball/soccer (16 in fast/slow analysis), 1.70 m; 10 m + 180° + 10 m | Tables [V] |
| DOS21 | Dos'Santos T, Thomas C, McBurnie A, Comfort P, Jones PA (2021) Change of direction speed and technique modification training improves 180° turning … *Sports* 9(6):73. [Link](https://www.mdpi.com/2075-4663/9/6/73) | 25 M; 180° turn; approach about 4.0 m/s | Table 3 [V]; angle definitions in suppl. not read |
| SAS | Sasaki S, Nagano Y, Kaneko S, Sakurai T, Fukubayashi T (2011) The relationship between performance and trunk movement during change of direction. *J Sports Sci Med* 10:112–118. [PDF](https://www.jssm.org/volume10/iss1/cap/jssm-10-112.pdf) | 12 M soccer (1.75 m); 5 m approach; 180° pivot on the left foot | Tables 1–3 [V] |
| SAN | Santoro E et al. (2021) The biomechanical characterization of the turning phase during a 180° change of direction. *IJERPH* 18:5519. [DOI 10.3390/ijerph18115519](https://doi.org/10.3390/ijerph18115519) | 40 (8 F) basketball; 505Mod | Table 1 [V] |
| LEP | Leppänen M et al. (2021) Change of direction biomechanics in a 180-degree pivot turn … *Am J Sports Med* 49(10):2651–2658. [DOI 10.1177/03635465211026944](https://doi.org/10.1177/03635465211026944) | 109 **F** / 149 M youth | Table 2 [V] |
| POZ | Pozzo T, Berthoz A, Lefort L (1990) Head stabilization during various locomotor tasks in humans. I. *Exp Brain Res* 82:97–106. [DOI 10.1007/BF00230842](https://doi.org/10.1007/BF00230842) | 10; walking, walking and running in place, hopping | Abstract [V] |
| BUS | Busa MA, Lim J, van Emmerik REA, Hamill J (2016) Head and tibial acceleration as a function of stride frequency and visual feedback during running. *PLoS ONE* 11:e0157297. [DOI 10.1371/journal.pone.0157297](https://doi.org/10.1371/journal.pone.0157297) | 12 (4 F); preferred 3.1 m/s | Table 1 [V] |
| SNC | Sanchis-Sanchis R et al. (2021) *Life* 11(6):550. [Link](https://www.mdpi.com/2075-1729/11/6/550) | 19 M; 2.78 m/s; keys, phone or 0.5 kg bottle in the right hand | Tables [V] |
| HAM20 | Hamill J, Lim J, van Emmerik R (2020) Locomotor coordination, visual perception and head stability during running. *Brain Sci* 10:174. [DOI 10.3390/brainsci10030174](https://doi.org/10.3390/brainsci10030174) | Review | Text [V]; primary values [S] |
| VIN | Vincent HK et al. (2018) Running mechanics and metabolic responses with water bottles and bottle belt holders. *IJSPP* 13(8):977–985. [DOI 10.1123/ijspp.2017-0184](https://doi.org/10.1123/ijspp.2017-0184) | 42 trained runners; 454 g hand-held bottle | Abstract [V] |
| MAL | Malisoux L, Napier C, Gette P, Delattre N, Theisen D (2023) Reference values … in recreational runners. *Orthop J Sports Med* 11(10). [DOI 10.1177/23259671231204629](https://doi.org/10.1177/23259671231204629) | 860 (331 F); preferred speed | Table 1 [V] |
| CEJ | Cejudo-Alba R, Borràs-Boix X, Albiach JP, Martínez-Gramage J (2026) Sex differences in speed-related running mechanics using IMU in runners. *Transl Sports Med*. [DOI 10.1155/tsm2/6892376](https://doi.org/10.1155/tsm2/6892376) | 100 (50 F); 65/85/100 % of maximal aerobic speed | Results table [V] |
| PRE | Preece SJ, Mason D, Bramah C (2016) How do elite endurance runners alter movements of the spine and pelvis as running speed increases? *Gait Posture*. [Repository](https://salford-repository.worktribe.com/output/1404607) | 14 elite + 14 recreational; 4 speeds | Abstract via search only [S]; repository blocked |

---

## 1. Arm swing

### 1a. Steady running and maximum-velocity sprinting

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Elbow angle, stride mean, normal ("bent-arm") running | **1.61 ± 0.10 rad = 92°** (0 = straight) | Treadmill 2.90–3.22 m/s | 8 (4 F) | YEG | V |
| Elbow, normal walking, for contrast | 0.62 ± 0.02 rad = 35.5° | 1.30–1.44 m/s | 8 (4 F) | YEG | V |
| Shoulder (upper arm vs vertical) timing | Peak flexion (arm forward) **near contralateral heel strike**; stride-frequency pattern | Run and walk | 8 (4 F) | YEG | V |
| Elbow timing | Elbow angle oscillates at stride frequency. In normal running the elbow is **extending** near contralateral heel strike. My reading [D]: it opens as the arm reaches the front | Run | 8 (4 F) | YEG | V |
| Shoulder-girdle (acromion line) yaw amplitude | **23.75°** control; 17.48° with 1.2 kg per arm; 35.68° arms folded. "Amplitude" is not defined further | 3.0 m/s | 10 (4 F) | PON | V |
| Same, walking | 8.1 ± 2.5° control | 1.5 m/s | 10 (4 F) | PON | V |
| Phase, peak pelvis vs peak shoulder rotation | 74.1 ± 35.8° with arm weights; 33.0 ± 23.3° arms folded. Control is printed as 93.9 ± 60.9°, but the same pair is printed for walking-no-arms, so treat the control value as unverified | 3.0 m/s | 10 (4 F) | PON | V |
| Same, walking | 149.2 ± 41.5° control; 157.6 ± 22.1° with arm weights | 1.5 m/s | 10 (4 F) | PON | V |
| Leg–shoulder–pelvis coupling | "When the right leg is maximally forward in midswing, the left shoulder is rotated forward and the pelvis is neutral." Pelvis maximal internal rotation is in midswing and it has rotated back by IC | Run and sprint | — | NOV | V |
| Shoulder sagittal ROM, max-velocity phase of a 200 m | **135°** (winner) vs **118°** (8th) | Olympic final, male | 2 | Mann & Herman 1985 via MAC | S |
| Elbow ROM, same | **84°** vs **67°** | Same | 2 | Mann & Herman 1985 via MAC | S |
| Mean shoulder angular velocity, same | 525 vs 490°/s | Same | 2 | Mann & Herman 1985 via MAC | S |
| Arms' vertical role | Arm swing raises the CoM vertical ROM by 5–10 %. Arms supply about 10 % of total vertical propulsion. Horizontal arm momenta cancel when upright | Treadmill, 3.8–5.4 m/s | 10 M | Hinrichs et al. 1987 via MAC | S |
| Cost of removing arm swing | +4 % energy (arms behind back). +8 % metabolic power with arms crossed, step-width variability +9 %, step frequency +2.5 % | Treadmill | — | Egbuonu 1990; Arellano & Kram 2011, via MAC | S |

### 1b. Acceleration (first steps)

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Shoulder flexion–extension ROM | Step 1: 45.6–52.5°; step 2: 46.4–55.0°. Shoulder flexion < 30° was flagged as poor technique | Block start, field-sport athletes | — | Lockie et al. 2003 via MAC | S |
| Elbow ROM | Step 1: 53.8–66.3°; step 2: 56.9–67.3° | Same | — | Lockie et al. 2003 via MAC | S |
| Shoulder flexion/extension angular velocity | About 700°/s | First 10 m from blocks | Elite | Slawinski et al. 2010 via MAC | S |
| Arms' share of whole-body kinetic energy | 22 % | First 10 m from blocks | Elite | Slawinski et al. 2010 via MAC | S |
| Humerothoracic flexion (+) / extension (−), forward-swinging arm, first stance | **−18° at TD → 0 at ≈ 20 % → peak ≈ +45° at ≈ 75–80 % → ≈ +34° at TO** | Standing start | 10 M | OTS Fig 2 | Vf |
| Same, backward-swinging arm | **+18° at TD → 0 at ≈ 25 % → ≈ −51° at ≈ 85 % → ≈ −46° at TO**. Extension ROM 69.4 ± 10.2° | Same | 10 M | OTS | Vf; ROM V |
| Humerothoracic abduction | Forward arm 28° → 11° (≈ 65 %) → 19°. Backward arm 11° → 9° (≈ 20 %) → 30° (≈ 80 %) → 28° | Same | 10 M | OTS Fig 2 | Vf |
| Scapula taped vs free | Extension ROM 65.8 vs 69.4°. First step length 0.84 vs 0.88 m; take-off speed 4.19 vs 4.31 m/s; CoM lean 24.5 vs 25.5°; 2 m time 0.76 vs 0.73 s | Same | 10 M | OTS | V |

### 1c. Hand-held loads

| Load | Finding | n | Source | Tag |
|---|---|---|---|---|
| 1.2 kg per arm, proximal to the elbow | Shoulder-girdle yaw 23.75 → 17.48° (**−26 %** [D]). Head yaw 6.1 → 5.3°. Pelvis–shoulder phase lag increases | 10 (4 F) | PON | V |
| 454 g full bottle in one hand (also 227 g; 676 g belt) | Significant limb-side × condition interaction for **sagittal elbow flexion**. Transverse pelvic-rotation excursion differed on average 3.8° across conditions. No change in O₂ cost | 42 | VIN | V (abstract) |
| 0.5 kg bottle in the right hand, 2.78 m/s | Stride frequency unchanged (1.56 Hz). Head peak acceleration unchanged (2.03 vs 2.05 g). Dominant-tibia acceleration rate **+13.4 %** | 19 M | SNC | V |

---

## 2. Trunk, thorax–pelvis, head

### 2a. Sagittal trunk lean (steady state)

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Mean trunk angle over the stride | **10.3 ± 3.7° more flexed than quiet standing** (range 1.8–21.4°) | 2.8–3.3 m/s | 97 (47 F) | FOL | V |
| Trunk pitch ROM within the stride | **5.5 ± 1.5°** | Same | 97 (47 F) | FOL | V |
| Torso flexion when told to run upright | 4.9 ± 1.0°. Whole-body "postural lean" 1.7 ± 0.7° | 3.58 m/s | 16 (8 F) | CAR | V |
| Forced maximal lean | Whole-body 8.2–8.4°, torso 17.4–21.8°; +8 % metabolic cost | Same | 16 (8 F) | CAR | V |
| Most economical runners | Mean trunk flexion 5.9° | — | — | Williams & Cavanagh 1987 via CAR | S |
| Preferred trunk flexion | 9° | — | 23 (11 F) | Warrener et al. 2021 via CAR | S |
| Speed trend | "As speed increases, the pelvis and trunk tilt further forward" | 1.2–9 m/s | — | NOV | V |
| Speed trend by level | Recreational runners increase thorax inclination with speed; elite runners keep it constant. Transverse ROM rises most with speed | 4 speeds | 28 | PRE | S |
| Max-velocity sprint, trunk (hip–shoulder line) to track | **79–81 ± 4–5° at TD (lean ≈ 9–11°)**; **83–84 ± 4–5° at TO (lean ≈ 6–7°)** | 7.7 / 8.4 / 9.4 m/s | 50 M | PAR | V. TD row alignment inferred from a scrambled text extraction; the TO block was clean |
| Top speed (step ≈ 24–25), stride mean in support | **Upper trunk 75.7 ± 5.6° → lean 14.3°**; **lower trunk 84.7 ± 7.4° → lean 5.3°**; head (sternal notch → vertex) 91.2 ± 7.3° → about upright | 10.0 m/s | 12 M | NAG14 | V; leans D |

### 2b. Axial rotation, lateral bend, coordination

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Pelvis transverse ROM | **13.7 ± 4.4°** (range 5–28°) | 2.8–3.3 m/s | 97 (47 F) | FOL | V |
| Shoulder-girdle yaw | 23.75° at 3.0 m/s (see §1a) | — | 10 (4 F) | PON | V |
| Sprint acceleration, thorax vs pelvis in the lab frame | Tilt out of phase. Rotation **in phase, thorax slightly leading**. Obliquity with a quarter-cycle pelvis delay. In stance the thorax–pelvis joint extends, rotates "inward" (stance-side thorax forward relative to stance-side pelvis) and bends away from the stance side. The thorax moves more than the pelvis | 60 m from blocks | 12 M | NAG14i | V (qualitative) |
| Better accelerators (steps 4–15) | Less lateral trunk bend at FS, later thorax rotation at TO, more anterior pelvic tilt | Same | 12 M | NAG14i | V |
| Timing of peak lumbo-pelvic rotation | At foot strike in walking; **before foot strike in running**. Amplitude, not timing, changes with speed | 7 | — | Saunders et al. 2005, *Clin Biomech* 20:784, abstract | S |

### 2c. Head

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Head pitch (Frankfort plane) | Peak amplitude **≤ 20°** in all tasks. Vertical head angular velocity < 140°/s. Head rotation **compensates head translation**. Dominant frequencies 0.4–3.5 Hz | Walking, walking or running in place, hopping | 10 | POZ | V (abstract) |
| Vertical head translation | 1–25 cm across those tasks (hopping largest) | Same | 10 | POZ | V (abstract) |
| Head yaw amplitude | **6.1 ± 1.6°** at 3.0 m/s (5.2 ± 1.1° walking); 11.3° with arms folded | Treadmill | 10 (4 F) | PON | V |
| Head vs tibia impact peak | **Head 1.20 g, tibia 3.25 g** at preferred stride frequency; head active peak 1.35 g. At −20 % stride frequency head 1.46 g, tibia 4.19 g | 3.1 m/s | 12 (4 F) | BUS | V |
| Forehead peak acceleration | **2.05 ± 0.46 g vs tibia 6.13 ± 1.39 g; shock attenuation 65.9 ± 7.6 %** | 2.78 m/s | 19 M | SNC | V |
| Head stays at about 1 g while tibia ranges 6–8 g over stride frequencies. Shock reaches the head about 25 ms after contact. VOR gain can drop to 0.75 in running | — | — | — | Hamill et al. 1995; Demer & Viirre 1996, via HAM20 | S |

---

## 3. Knee drive (thigh flexion in swing) vs speed

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Peak thigh flexion in flight (thigh vs vertical) | **θflex = 0.102·v + 0.273 rad** (R² 0.51) = 5.84°·v + 15.6° [D] | 3.1–10 m/s | 154 trials, 40 (20 F) | CLK | V |
| Same, by % of top speed (mean ± SEM) | **4.78 m/s: 44.9 ± 1.9°; 6.94 m/s: 56.2 ± 1.6°; 8.18 m/s: 62.5 ± 1.5°** | Slow / intermediate / fast | 44 / 48 / 62 trials | CLK S2 | V |
| Same, top speed by sex (± SEM) | **Fast F (8.06 m/s): 60.6 ± 3.6°; slow F (7.06 m/s): 53.2 ± 0.7°**. Fast M (9.50): 70.3 ± 3.8°; slow M (8.23): 59.6 ± 3.8° | Top-speed trial | 10 per group | CLK S3, Table 2 | V |
| Peak thigh extension in flight | 0.020·v + 0.367 rad (R² 0.06): 23.8 / 29.2 / 31.7° at 4.78 / 6.94 / 8.18 m/s | — | 40 (20 F) | CLK | V |
| Thigh at TD / TO (absolute) | TD 27.9 / 31.7 / 35.0°; TO 20.7 / 24.5 / 25.3° behind vertical | 4.78 / 6.94 / 8.18 m/s | 40 (20 F) | CLK S2 | V |
| Maximal thigh lift | **70.3 ± 4.6°** (62–84). Thigh at contralateral FS 4.1 ± 8.6°; at own FS 33.0 ± 3.6°; at TO −28.7 ± 3.6° | 9.90 m/s | 79 M | MIY | V (vertical reference assumed; Fig 1 definition not read) |
| Max hip flexion in swing (hip angle) | 40.1 ± 5.6°. Thigh at TD 24.3 ± 2.8°; shank at TD 9.0 ± 3.5° | 2.8–3.3 m/s | 97 (47 F) | FOL | V |
| Timing of peak thigh flexion | Sprinter at 10 m/s: during contralateral stance, about 0.1 s before own TD (≈ 75–80 % of stride) | 1 subject | — | CLK Fig 1 | Vf |
| Spatiotemporal context | 4.78 m/s: Tc 0.204 s, Tf 0.129 s, 3.03 steps/s, SL 1.56 m. 6.94: 0.144 / 0.131 / 3.66 / 1.89. 8.18: 0.122 / 0.119 / 4.18 / 1.96. **Fast F 8.06: 0.117 / 0.123 / 4.19 / 1.93. Slow F 7.06: 0.136 / 0.120 / 3.93 / 1.80** | — | 40 (20 F) | CLK Tables 1–2 | V |
| Swing hip angular displacement (max − min) during acceleration | Rises to 98.1 ± 5.9° at step 16, then falls slightly | Blocks | 12 M | NAG14 | V |
| Swing heel height | **No source found.** See §8b-10 for a forward-kinematics derivation | — | — | — | — |

Hip flexion relative to the pelvis (Fukuchi 43.8 / 52.8 / 60.5° at 2.5 / 3.5 / 4.5 m/s; Novacheck swing peak at ≈ 81–82 %) is in `gait_joint_angles.md`. Fukuchi − CLK at the same speeds is 13.6 / 16.8 / 18.6°, which is close to the 22–24° female peak anterior pelvic tilt (Kovše) [D].

---

## 4. Acceleration phase (start to top speed)

### 4a. Block start, per step (12 M sprinters, NAG14)

Values are means read from Figs 4–5 [Vf] unless marked V. Leans: upper and lower trunk = 90° − segment angle to horizontal; head = (sternal notch → vertex) segment pitched forward [D]. CoM height is the mean during support.

| Step | Speed m/s | Support s | Step length m | Step freq Hz | Upper-trunk lean ° | Lower-trunk lean ° | Head pitch fwd ° | CoM height % stature |
|---|---|---|---|---|---|---|---|---|
| 1 | 4.1 | 0.170 | 0.93 | 4.50 | 73 | 45 | 71 | 43.1 |
| 2 | 5.3 | 0.160 | 1.18 | 4.37 | 65 | 37 | 66 | 45.9 |
| 4 | 6.5 | 0.124 | 1.44 | 4.77 | 54 | 30 | 57 | 48.9 |
| 6 | 7.4 | 0.118 | 1.61 | 4.75 | 46 | 25 | 48 | 50.0 |
| 8 | 8.1 | 0.107 | 1.72 | 4.88 (max 4.87 ± 0.16, V) | 39 | 20 | 36 | 51.3 |
| 10 | 8.6 | 0.102 | 1.85 | 4.81 | 32 | 15 | 26 | 52.5 |
| 12 | 9.0 | 0.099 | 1.93 | 4.84 | 27 | 11.5 | 17 | 53.3 |
| 14 | 9.4 | 0.096 | 1.98 | 4.84 | 23 | 9 | 7 | 54.1 |
| 16 | 9.6 | 0.094 | 2.01 | 4.86 | 19.5 | 7 | 3 | 54.3 |
| 20 | 9.9 | 0.091 (min 0.090 ± 0.006 at step 20, V) | 2.06 | 4.84 | 16 | 6 | ≈ 0 | 54.6 |
| 24 | 10.0 (max 10.04 ± 0.29 at step 23, V) | 0.093 | 2.14 (max 2.14 ± 0.16, V) | 4.70 | 14.3 (V) | 5.3 (V) | −1 (V) | 54.9 (max, step 25, V) |

Text findings [V]:
- There are two transitions, at step **4.4 ± 0.9** and step **14.1 ± 2.0**.
- Until step 4 the foot lands **behind** the CoM. From step 5 it lands in front, and the support knee starts to flex and extend.
- Step frequency plateaus after step 4. Speed keeps rising through step length.
- Head and trunk posture and CoM height stabilise after the second transition. Plamondon & Roy 1984 also found trunk angle stable from step 14.
- Distance from the start line at mid-step [V, Fig 4 legend]: step 2 = 2.2 m, 4 = 4.7, 6 = 7.7, 8 = 11.0, 10 = 14.6, 12 = 18.3, 16 = 26.2, 20 = 34.3, 24 = 42.7 m.

### 4b. Other start data

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Steps 1 / 2 / 3, standing split start | Step frequency 4.53 / 4.74 / 4.67 Hz. Step length 0.98 / 1.12 / 1.27 m. Contact 0.18 / 0.16 / 0.15 s. Flight 0.042 / 0.049 / 0.063 s. Knee at TD 115 / 122 / 124°; at TO 152 / 156 / 156° | 10 m time 1.83 s | 10 M | STM (day 1) | V |
| Trunk (trochanter → shoulder) at TO, steps 1 / 2 / 3 | 41 / 46 / 49° to horizontal → **lean 49 / 44 / 41°** | Same | 10 M | STM | V; leans D |
| First step, standing start | Step length 0.88 ± 0.07 m. Contact 0.186 ± 0.021 s. Speed at TO 4.31 ± 0.20 m/s. Speed gain 0.94 m/s. **CoM lean (COP → CoM) 25.5 ± 2.0°** | 5 m dash | 10 M | OTS | V |
| Blocks, mean of steps 1–4 | Contact 0.189 ± 0.014 s, flight 0.078 ± 0.017 s, 4.26 ± 0.29 steps/s. **Shank at TD 55 ± 3°, at TO 33 ± 3° to horizontal** (35° / 57° forward of vertical [D]). **Trunk at TD 34 ± 8°, at TO 44 ± 8° to horizontal** (lean 56° / 46° [D]) | 60 m | 14 M | KIN | V |
| Force orientation vs body lean at TO | r = 0.93. Faster subjects used a more posterior foot plant or longer contact to lean more | Sub-maximal and maximal starts | 28 M + 13 F | KUG | V (abstract) |
| Female sprinters | Acceleration correlated with the step-length rate of change (steps 1–10, 15–22) and step-frequency rate of change (steps 2–7). Top speed correlated with step frequency and support time (steps ≈ 11–27) | 60 m | 15 F | Gleadhill & Nagahara 2021, *J Sports Sci* 39(6), [DOI 10.1080/02640414.2020.1837449](https://doi.org/10.1080/02640414.2020.1837449) | S (abstract via search) |
| Elite vs sub-elite | Elite: more upright trunk over steps 1–4 (d = 0.79–2.16). Sub-elite: more vertical shank at TD | IMU | — | Donaldson, Bayne, Bezodis 2020, ISBS 38 | S (abstract) |

---

## 5. Deceleration and stopping

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Stop from a maximal sprint: distance (DTS), time (TTS), mean deceleration | **5.31 m/s → 3.03 m, 1.01 s, −4.74 m/s². 6.61 → 5.04 m, 1.35 s, −4.55. 7.70 → 7.76 m, 1.67 s, −4.21** | Sprint 5 / 10 / 20 m, then stop | 18 M | CHE | V |
| 20 m sprint then stop | Approach 7.35 m/s (unit printed as m·s⁻²). DTS 6.86 m, TTS 1.50 s. Mean −4.44 m/s² (early −3.88, late −5.99). Peak −8.48 m/s² | — | 38 (9 F) | Harper et al. via HAR | S |
| Shuttle with 180° turn | Approach 4.22 / 5.45 / 6.21 / 6.75 m/s (5 / 10 / 15 / 20 m). Braking time 0.58 / 0.87 / 1.05 / 1.23 s. Mean −6.82 / −5.73 / −5.06 / −4.43 m/s² | — | 20 | Zamparo et al. via HAR | S |
| Soccer match play | Decelerations −5.7 to −6.3 m/s²; accelerations 4.4–4.7 m/s² | — | — | via HAR | S |
| Braking-step posture | Foot–CoM distance **0.39 / 0.40 / 0.44 m** at 3.61 / 5.81 / 6.45 m/s. Contact 0.24 / 0.18 / 0.19 s. Knee ROM 73–79°, hip ROM 9–11°, ankle ROM 29–31° | — | 1 M | Jordan et al. via HAR | S |
| CoM in stopping (13 m sprint to stop, adults) | A–P CoM excursion 48 cm. CoM **30 cm posterior** (relative position). Relative vertical CoM 86 cm. Adults approached at 77 % of max speed | — | 16 M | Cesar & Sigward via HAR | S |
| Last braking step | 2D thigh angle at peak knee flexion 64.3°. A larger angle predicts lower vertical GRF | — | 39 (24 F) | Straub et al. via HAR | S |
| Last step of a stop | Peak quadriceps activation at 39° knee flexion (mid-stance); minimum hamstring at 28° (just after FS) | — | 15 (6 F) | Colby et al. via HAR | S |
| Reactive stop, female | Approach 4.5–5.0 m/s. Knee flexion at initial contact printed as −16° | — | 11 F | Peel et al. via HAR | S |
| Braking steps before a turn | **180°: 3.3 ± 0.7 from a 4 m approach, 6.3 ± 1.0 from a 20 m approach**. 90°: 2.7 / 5.4. 45°: 0.4 / 2.9 | — | 23 M | FAL20 | V |
| Trunk in braking | A more upright, posterior trunk in the penultimate contact gives more braking force. Forward lean lowers quadriceps demand but loads the hip extensors | — | — | Jones et al.; text of HAR | S |
| Trunk acceleration | 6–7 g (stop within 3–6 m). 4.1–4.6 g in braking steps of a 135° turn (approach 4.8 m/s); those contacts last 230 / 235 ms | — | 3; 10 M | Gageler; Nedergaard, via HAR | S |
| **Trunk backward lean (degrees) while braking** | **Not found** | — | — | — | gap |

---

## 6. 180° turn while running

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| Plant contact: trunk forward inclination (lab) | **TD 40.6 ± 9.8° → max 56.4 ± 11.6° (≈ 50 % stance) → TO 36.9 ± 11.9°**. Displacement 16.0° (TD → max), 19.5° (max → TO) | 5 m approach; plant on the left foot, perpendicular to the run | 12 M | SAS | V |
| Plant contact: trunk lateral inclination (lab, + = right) | **TD −6.8 ± 7.8°, max −14.4 ± 14.4°, TO +33.8 ± 15.2°**. Left lean for the first 40 % of stance, then a swing to the other side (48.1° displacement). Contact 0.44 ± 0.07 s | Same | 12 M | SAS | V |
| Technique link | Less forward trunk displacement correlates with a faster turn (r = 0.61) and shorter contact (r = 0.65) | Same | 12 M | SAS | V |
| 180° turn, final contact (FFC) and penultimate contact (PFC) | FFC trunk inclination **32–42°**. Lateral trunk flexion 4–13°. **Pelvic rotation 77–92°**. Initial foot progression angle 48–69°. PFC peak hip flexion **89–96°**, peak knee flexion **110–114°**. FFC knee ROM 42–50°. FFC contact **0.46–0.53 s**. Speed at FFC 2.6–2.7 m/s; exit speed 2.1–2.3 m/s. PFC Δv −1.3 to −1.4 m/s. All are group means, pre and post | Approach about 4.0 m/s | 25 M | DOS21 | V |
| Female 180° | Approach 4.02–4.03 m/s. Contact PFC **0.38 s**, FFC **0.52 s**. Peak horizontal braking force PFC −1.79 BW, FFC −1.65 BW. More knee and ankle flexion in PFC than FFC | — | 22–27 F | Jones et al. via HAR | S |
| Female vs male, 505 (15 m approach) | Approach 4.7 (F) vs 5.2 m/s (M). PFC peak hip flexion **86 / 79° (F)** vs 96 / 94° (M), dominant / non-dominant leg. Females brake relatively more on the final contact | — | 14 F / 28 M | Thomas et al. via HAR | S |
| Female youth 180° pivot | Peak trunk lateral flexion **1.6 ± 16.2° (F)** vs −3.6 ± 19.2° (M); + = away from the outside leg. Peak knee flexion 62.6 ± 6.9°. Knee valgus 13.9 vs 2.0° | — | 109 F / 149 M | LEP | V |
| Female 10 m + 180° + 10 m | Peak speed 5.77 / 5.21 m/s (fast / slow). "Plant step" 1.24 / 1.06 s (protocol-specific, includes the turn). Mean contact 0.177 / 0.202 s, mean flight 0.054 / 0.068 s, step length 1.19 m, 4.35 / 3.74 steps/s | — | 16 F | FAL21 | V |
| Plant-step CoM lowering and contacts | **0.33 ± 0.07 m** (4 m approach) / **0.35 ± 0.06 m** (20 m). Plant contact 0.30 / 0.33 s. First re-acceleration contact 0.20 / 0.21 s | Xsens | 23 M | FAL20 | V |
| 505Mod, 5 m approach | Approach 5.40 m/s. Turning phase **1.22 ± 0.17 s**. Contacts: PFC ≈ 0.39 s, FFC ≈ 0.52–0.53 s, first acceleration step ≈ 0.30–0.31 s. Step length PFC ≈ 1.14–1.17 m, FFC ≈ 0.91–0.92 m, AFC ≈ 0.78–0.82 m. 8–10 steps over the whole test | — | 40 (8 F) | SAN | V |
| Faster 505 turns | More medial trunk lean and more internal pelvis and foot rotation at PFC: the whole body turns towards the exit early | — | — | Dos'Santos et al. 2020 (JSCR, 505 determinants), listing abstract | S |
| Head → trunk → pelvis → feet onset order, head lead ≤ 25° | Walking data only | — | — | `locomotion_turning.md` Q6 | — |

---

## 7. Vertical CoM and head motion vs speed

| Quantity | Value | Condition | n / sex | Source | Tag |
|---|---|---|---|---|---|
| CoM vertical oscillation, whole stride | **0.052 ± 0.008 × height** (stance part 0.047 ± 0.005 × H). Pelvis 0.052 / 0.046 × H | 2.8–3.3 m/s | 97 (47 F) | FOL | V |
| GRF-derived vertical oscillation | **Women 73 ± 11 mm at 9.0 ± 1.1 km/h (2.5 m/s)**; men 80 ± 13 mm at 10.5 km/h | Preferred speed | 860 (331 F) | MAL | V |
| Sacral IMU oscillation, **women** | **8.25 ± 1.47 cm at 2.49 m/s; 6.97 ± 1.70 at 3.25 m/s; 5.60 ± 1.19 at 3.81 m/s** | 65 / 85 / 100 % MAS | 50 F | CEJ | V |
| Same, men | 8.11 at 2.93 m/s; 7.09 at 3.83; 6.12 at 4.50 | Same | 50 M | CEJ | V |
| Speed effect | Between subjects at their own preferred speed, oscillation is about speed-independent. Within a subject it falls with speed | — | 860 | MAL | V |
| Female sprint 7.8 m/s | CoM lowering in support 0.02 ± 0.01 m. CoM height at TD 53.5 ± 1.4 %, minimum 52.5 ± 1.3 %, TO 55.4 ± 0.8 % of body height. Flight 0.14 s | Max velocity | 8 F | CHA | V |
| Men, top speed | Mean CoM height in support 54.9 ± 1.5 % of stature | 10 m/s | 12 M | NAG14 | V |
| Near the walk–run transition | CoM falls 0.073 m in the first half of stance | — | — | Lee & Farley 1998 (locomotion_turning Q4) | V there |
| Phase | CoM is lowest at stance reversal (mid-stance) and rises in generation and flight | — | — | NOV | V |
| Head | Vertical translation ≤ 25 cm across tasks. Head pitch compensates the translation (§2c) | — | 10 | POZ | V |

---

## 8. How to use in the generator

### 8a. Sourced anchors (use as-is)

- **Elbow.** Mean 92° at a jog (YEG). Sprint elbow ROM 67–84° (Mann & Herman); acceleration elbow ROM 54–67° (Lockie).
- **Arm timing.** The arm is most forward at contralateral foot strike (YEG). This matches the classic opposite arm–leg pattern.
- **Shoulder ROM.** Sprint 118–135° (Mann & Herman). Acceleration steps 1–2 about 46–55° (Lockie). First stance of a standing start: forward arm −18 → +45°, back arm +18 → −51° (OTS).
- **Shoulder abduction (acceleration only, OTS).** Forward arm 11–28°, back arm 9–30°.
- **Trunk lean, steady state.** About 10° more flexed than standing at a jog (FOL); 5° if "upright" (CAR); pitch ROM 5.5° per stride (FOL). At top speed: trunk 9–11° at TD, 6–7° at TO (PAR); upper trunk 14°, lower trunk 5° (NAG14).
- **Rotation amplitudes at 3 m/s.** Shoulder-girdle yaw 23.75° and head yaw 6.1° (PON). Pelvis yaw ROM 13.7° (FOL), or 14–17° for women (Kovše).
- **Knee drive.** θflex(v) from CLK. Female top-speed points: 60.6° at 8.06 m/s and 53.2° at 7.06 m/s.
- **Acceleration.** Per-step table in §4a; standing-start steps 1–3 in §4b.
- **Stopping.** The DTS/TTS triplets of CHE.
- **180° turn.** Trunk and contact values in §6 (SAS, DOS21, FAL20, SAN, Jones/Thomas for women).
- **CoM bob.** 0.052 × H at a jog (FOL). Women 8.3 → 5.6 cm sacral from 2.5 to 3.8 m/s (CEJ).

### 8b. Derivations [D] (not source values)

1. **Knee-drive curve.** Peak thigh flexion θflex(v) = 5.84·v + 15.6° gives 33° at 3 m/s, 45° at 5, 57° at 7, 68° at 9 and 71° at 9.5 m/s.
   - Lower it by about 2–3° for a female: CLK females sit 2–4° below the pooled line.
   - Place the peak at ≈ 78–82 % of the stride (CLK sprinter ≈ 75–80 % [Vf]; Novacheck 81–82 %).
   - For hip flexion relative to the pelvis, add the anterior pelvic tilt (about 14–19° [D], §3).

2. **Upper-body event table** (stride from right TD = 0 %).

   | Event | Jog 3 m/s | Sprint 8 m/s | Basis |
   |---|---|---|---|
   | Right TO | 34–39 % | 24–25 % | FOL duty factor 0.34, NOV 39 % [V]; CLK Tc/(2·step time) [D] |
   | Right arm most backward | ≈ 0 % | ≈ 0 % | YEG mirror [D] |
   | Right arm most forward | ≈ 50 % (left TD) | ≈ 50 % | YEG [V] |
   | CoM minimum | ≈ 17 % and 67 % (mid-stance) | ≈ 12 % and 62 % | NOV [V]; half the duty factor [D] |
   | CoM maximum | ≈ 42 % and 92 % (mid-flight) | ≈ 33–37 % and 83–87 % (apex about ⅓ into flight) | Ballistic flight [D]; CHA TO height > TD height [V] |
   | Pelvis: right side most forward | ≈ 70 % (mid right swing) | ≈ 70 % | NOV [V] |
   | Shoulders: left shoulder most forward | ≈ 80–100 % | ≈ 80–100 % | NOV "pelvis neutral when the leg is max forward"; YEG [V]. The ≈ 20 % gap to the pelvis matches PON's 74–94° phase [D] |
   | Trunk pitch | 2 oscillations per stride, ±2.75° | Same, about ±2.75° | FOL ROM [V]. Phase is not sourced; use most flexed at early–mid stance (absorption) [D] |

3. **Arm swing amplitude vs speed. LOW CONFIDENCE: no steady-running source.**
   - Fixed points: shoulder ROM ≈ 50° (Lockie, about 4–6 m/s in acceleration) and ≈ 118–135° (≈ 10 m/s, Mann & Herman).
   - A linear blend gives ROM ≈ 50 + 13·(v − 5)°. That is ≈ 25° at a jog (clamp ≥ 25°), ≈ 110° at 9.5 m/s and ≈ 115° at 10 m/s.
   - Centre the swing slightly behind neutral (OTS: +45 / −51°).
   - Keep the elbow at 85–95° mean. Add ±(ROM_elbow/2) with ROM_elbow ≈ 20° at a jog (not sourced) up to 70–80° at a sprint. Open the elbow as the arm comes forward (YEG timing).

4. **Yaw chain.**
   - Shoulder-girdle yaw amplitude ≈ 24° at 3 m/s.
   - Head yaw ≈ 0.25 × shoulder yaw (6.1 / 23.75).
   - Pelvis yaw ROM 14–17° with the pelvis about 70–90° (≈ 20–25 % of the stride) ahead of the shoulders.
   - Spread the thorax counter-rotation over spine2–3 (walking note: mid-thorax is a transition zone).
   - Sprint: NAG14i reports thorax and pelvis rotating *in phase* in the lab during acceleration. This conflicts with PON at 3 m/s. Keep counter-rotation at all speeds (arms dominate) unless reference video says otherwise.

5. **Loads (bat right, bottle left).** Moment of inertia about the shoulder with the elbow at 92°, using de Leva female segments for 65 kg and arm lengths 27.7 / 26.7 cm plus 7 cm to the grip:
   - The arm alone is ≈ 0.2 kg·m².
   - The 1 kg bottle at the grip (≈ 0.44 m from the shoulder) adds ≈ 0.2 kg·m², so the arm's inertia doubles.
   - The bat adds ≈ 0.3–0.4 kg·m² depending on how it is carried (CoM ≈ 0.5–0.65 m from the shoulder).
   - PON's 1.2 kg at the elbow added only ≈ 0.075 kg·m² (+40 %) and already cut shoulder yaw by 26 % and head yaw by 0.8°, with a longer pelvis–shoulder lag.
   - So expect **at least** that effect. Reduce swing amplitude on both arms (bat side most), add phase lag (a spring with a lower natural frequency), and compensate with somewhat more thorax rotation (Collins: with less arm counter-rotation the ground has to supply the vertical moment).
   - Hand-held bottles change elbow flexion and pelvic rotation by a few degrees (VIN), not cadence (SNC).

6. **Start: trunk lean vs normalised speed r = v/v_max** (fit to §4a [Vf]):
   - Upper-trunk lean ≈ 14 + 100·(1 − r)°, about −5° in mid-range.
   - Lower-trunk lean ≈ 5 + 68·(1 − r)°.
   - Head pitch: keep the head in line with the upper trunk (neck ≈ 0–5°) until r ≈ 0.8. Then raise it faster, reaching neck extension ≈ 15° relative to the upper trunk at top speed (14.3 − (−1)).
   - Map lower-trunk lean to spine1. Put the difference (≈ 28° at step 1, ≈ 9° at top speed) into spine2–3.
   - A **standing** start begins at a whole-trunk lean (trochanter → shoulder) of ≈ 49° at step 1 and loses ≈ 4°/step (STM: 49 / 44 / 41°).
   - Join the block curve where its whole-trunk lean, taken as the mean of upper and lower trunk [D], reaches ≈ 41°. That is ≈ step 4 of a block start (step 1 ≈ 59°, step 2 ≈ 51°, step 4 ≈ 42°, step 8 ≈ 30°).

7. **Whole-body lean vs acceleration check.**
   - NAG14 steps 1→2: Δv 1.2 m/s in 0.22 s gives a ≈ 5.4 m/s², and atan(a/g) = 29°.
   - OTS first stance: 0.94 m/s in 0.186 s gives 5.1 m/s² and 27°. The measured COP→CoM lean is 25.5°.
   - So keep the existing **lean = atan(â/g)** rule for the **foot-to-CoM line**, not for the trunk segment. At step 1 the trunk leans 45–73°, 1.6–2.6× more, because the hips are flexed.
   - Foot placement: behind the CoM until step ≈ 4–5, ahead of it afterwards [V NAG14].

8. **Stopping.**
   - Mean deceleration falls with approach speed: ā ≈ 4.7 m/s² at 5.3 m/s and 4.2 m/s² at 7.7 m/s (CHE).
   - Interpolate CHE's triplets directly. As a check, TTS ≈ 0.9·v/ā and DTS ≈ v²/(2ā) are within ≈ 10 % of them.
   - At 9.5 m/s a linear extrapolation gives ā ≈ 3.8 m/s², TTS ≈ 2.2–2.5 s and DTS ≈ 11–12 m: far longer than a platformer allows. Compress the time, but keep **≥ 2 visible braking steps**.
   - Braking steps ≈ TTS × 3.5–4.5 steps/s (contacts 0.18–0.24 s) ≈ 6–7 from 7.7 m/s. This agrees with FAL20's 6.3 from a 20 m approach.
   - Braking posture: foot ≈ 0.4 m ahead of the CoM at a CoM height of ≈ 0.86 m. That is a leg angle of ≈ 25° behind vertical, which matches atan(4.4/9.81) = 24°.
   - The trunk stays upright to slightly back. Use 0–15° backward as an art value; no degree data exist.
   - The CoM drops: knees ≈ 40–60° in the last steps (Colby 39°, LEP 62.6° peak in pivots).

9. **CoM bob for H = 1.75 m.**
   - Jog 3 m/s: 7–9 cm peak-to-peak (FOL 0.052·H = 9.1 cm; CEJ women 7.0 cm at 3.25 m/s).
   - 4–5 m/s: ≈ 5.5–6 cm (CEJ 5.6 at 3.8 m/s, falling).
   - Sprint 7.8 m/s, from CHA: TO − TD = 1.9 % H = 3.3 cm, flight 0.14 s. The apex is 4.3 cm above TD and 6.1 cm above the support minimum, reached ≈ 0.046 s after TO (⅓ of the flight).
   - So the sprint total is ≈ 6 cm, with an asymmetric apex.
   - Head bob is the CoM bob attenuated a little. Head pitch counters the translation with ±2–4° (art value within POZ ≤ 20°).

10. **Swing heel height (forward kinematics).** Ankle height ≈ h_hip − L_t·cos α − L_s·cos(κ − α), with thigh angle α forward of vertical and knee flexion κ. A negative cosine (κ − α > 90°) lifts the ankle above the knee.
    - Sprint example: L_t = 0.437 m, L_s = 0.414 m (ANSUR), h_hip ≈ 0.92 m, α ≈ 20°, κ = 146° (CHA). The ankle reaches ≈ 0.75 m, about buttock height.
    - Compute it from the joint curves rather than keying it separately.

11. **180° turn timeline** (real ≈ 1.2 s turning phase, SAN; compress for the game).
    - (i) 2–6 braking steps (FAL20), trunk upright, CoM lowering.
    - (ii) PFC: hip ≈ 80–95°, knee ≈ 110° (women less hip: 79–86°), contact ≈ 0.38 s.
    - (iii) FFC/plant: contact ≈ 0.44–0.53 s. The pelvis rotates ≈ 80–90° on this foot, the CoM drops ≈ 0.3 m, the trunk pitches forward 40 → 56 → 37°. The trunk leans 7–14° to the plant side for the first 40 % of stance, then swings to the new direction.
    - (iv) First re-acceleration contact 0.20–0.31 s with the step-1 start lean (≈ 45–50°).
    - Onset order head → thorax → pelvis → feet, offset by a few frames (walking evidence).

### 8c. What is purely art-directed here

- Jog arm ROM and jog elbow amplitude.
- Trunk pitch phase within the stride.
- Backward trunk lean when braking.
- Head pitch amplitude in forward running.
- The bat-side swing reduction factor.

---

## 9. Gaps

- **Shoulder flexion/extension peak angles in steady running (3–5 m/s)** were not found. Hinrichs 1987 (IJSB 3:222 and 3:242) is behind a paywall. PON and YEG give arm angles only as plots (vector figures, not readable here).
- **Shoulder abduction in steady running**: none found.
- **Female-specific arm data**: none. PON and YEG pool 4 F each.
- **Thorax yaw ROM vs speed**: only 3 m/s (PON). PRE numbers were not accessible (Salford repository blocked). Sprint thorax/pelvis yaw amplitudes (NAG14i) exist only in figures. The two sources also disagree on the sprint phase.
- **Head pitch range in forward overground running**: POZ only covers running in place; no speed series.
- **Swing heel height vs speed**: not found (derived by FK in 8b-10).
- **Trunk backward lean in degrees while braking or stopping**: not found. Only qualitative ("more upright and posterior") plus foot–CoM distances.
- **Per-step acceleration kinematics for women**: none. Gleadhill & Nagahara 2021 full text was not read. The §4a values are male sprinters from blocks, read from figures [Vf]. Standing-start data (STM) cover steps 1–3 only.
- **Running 180° turn: head–trunk–pelvis onset timing (ms)**: not found. DOS21 angle definitions are in a supplement that was not read. SAS gives lab-frame trunk angles for a left-foot plant only.
- **Data quality flags.**
  - PON control-running phase value is printed twice for different conditions.
  - PAR touchdown rows were aligned from scrambled text.
  - Mann & Herman (2 athletes) and Lockie values are only via the MAC review.
  - The HAR table prints the Harper 2020 approach speed in m·s⁻².
