# Jumps and acrobatics: time-resolved full-body kinematics (take-off, flight, landing, saltos, aerials, wall runs, rolls)

This note adds to `aerial_landing.md`, which already covers momentum editing (Majkowska & Faloutsos 2007), Mikl's inertia ratios, DeVita & Skelly 1992, Decker 2003, Puddle & Maulder 2013 and the King & Yeadon take-off velocities. Those are not repeated here.

Target character: 175 cm athletic female, 3D skeleton. She holds a 0.9 kg bat in the right hand and a ~1 kg bottle in the left, so both hands are occupied.

**Tags.**
- **[V]**: read in the source text or table this session.
- **[S]**: secondary source, abstract only, or search snippet.
- **[R]**: recalled, not verified.
- **[D]**: my derivation from tagged inputs. Not a source value.

**Angle conventions.** These differ between sources, so check each row.
- **incl** = included joint angle, 180° = straight. Used by gymnastics, high-jump and volleyball papers.
- **flex** = flexion from anatomical zero, 0° = straight. Used by landing/ACL papers.
- Knee flex ≈ 180 − knee incl. Hip and ankle conversions depend on each paper's segment definitions; don't convert them blindly.

---

## 0. Sources (full references)

| Key | Reference | Access |
|---|---|---|
| VAV16 | Vaverka F, Jandačka D, Zahradník D, Uchytil J, Farana R, Supej M, Vodičar J (2016). Effect of an arm swing on countermovement vertical jump performance in elite volleyball players. *J Hum Kinet* 53:41–50. DOI 10.1515/hukin-2016-0009 | Full text, Tables 1–3 (PMC5260575) |
| MCM17 | McMahon JJ, Rej SJE, Comfort P (2017). Sex differences in countermovement jump phase characteristics. *Sports* 5(1):8. DOI 10.3390/sports5010008 | Full text, Table 1 |
| MAN14 | Mandic R, Jakovljevic S, Jaric S (2015). Effects of countermovement depth on kinematic and kinetic patterns of maximum vertical jumps. *J Electromyogr Kinesiol* 25(2):265–272. DOI 10.1016/j.jelekin.2014.11.001 | Full text, Table 1 (PMC4355311) |
| CEF24 | Cefai CM, Shaw JW, Cushion EJ, Cleather DJ (2024). An arm swing enhances the proximal-to-distal delay in joint extension during a countermovement jump. *Sci Rep*. DOI 10.1038/s41598-024-70194-z | Full text (Essex repository PDF) |
| FEL99 | Feltner ME, Fraschetti DJ, Crisp RJ (1999). Upper extremity augmentation of lower extremity kinetics during countermovement vertical jumps. *J Sports Sci* 17:449–466. DOI 10.1080/026404199365768 | Abstract only |
| FEL04 | Feltner ME, Bishop EJ, Perez CM (2004). *Res Q Exerc Sport* 75:216–230. DOI 10.1080/02701367.2004.10609155 | Abstract only |
| LEE04 | Lees A, Vanrenterghem J, De Clercq D (2004). Understanding how an arm swing enhances performance in the vertical jump. *J Biomech* 37:1929–1940 | Abstract only (PubMed 15519601) |
| HAR06 | Hara M, Shibayama A, Takeshita D, Fukashiro S (2006). *J Biomech* 39:2503–2511. DOI 10.1016/j.jbiomech.2005.07.030 | Abstract only |
| BOB88 | Bobbert MF, van Ingen Schenau GJ (1988). Coordination in vertical jumping. *J Biomech* 21:249–262. DOI 10.1016/0021-9290(88)90175-3 | Abstract only |
| PAN25 | Panoutsakopoulos V (2025). Sex differences in the high jump kinematics of U18 adolescent athletes. *Appl Sci* 15(17):9382. DOI 10.3390/app15179382 | Full text, Tables 1–3 |
| GRI11 | Griffiths G (2011). *Long jump: the developing technique in young females*. PhD thesis, Liverpool John Moores Univ. (supervisor Lees). Used only for its literature review of Lees, Fowler & Derby 1993 (*J Sports Sci* 11:303–314, DOI 10.1080/02640419308730000, women's long jump), Hay 1986, Lees 1994 and Bridgett & Linthorne 2006 | Full text; values are [S] |
| MKA12 | Mkaouer B, Jemni M, Amara S, Chaabène H, Tabka Z (2012). Kinematic and kinetic analysis of counter movement jump versus two different types of standing back somersault. *Sci Gymnastics J* 4(3):61–71. DOI 10.52165/sgj.4.3.61-71 | Full text (means mostly shown in figures) |
| MKA13 | Mkaouer B et al. (2013). Kinematic and kinetic analysis of two gymnastics acrobatic series to performing the backward stretched somersault. *J Hum Kinet* 37:17–26. DOI 10.2478/hukin-2013-0021 | Full text, Table 1 |
| MKA14 | Mkaouer B, Jemni M, Amara S, Chaabène H, Padulo J, Tabka Z (2014). Effect of three technical arms swings on the elevation of the center of mass during a standing back somersault. *J Hum Kinet* 40:37–48. DOI 10.2478/hukin-2014-0005 | Full text, Table 1 |
| MKA23 | Mkaouer B, Akkari-Ghazouani H, Amara S, et al. (2023). Kinetic and kinematic analysis of landing during standing back somersault using three technical arm swings. *J Funct Morphol Kinesiol* 8(1):10. DOI 10.3390/jfmk8010010 | Full text |
| PRA12 | Prassas S, Donti O, Donti A, Ariel G (2012). Technique variability of performance on rotational aerial skills in gymnastics. *ISBS Proc.* 30 (Melbourne), pp. 357–359 | Full text, Tables 1–2 |
| NAV21 | Navarro Morales DC, Palenque E, Justiniano JD (2021). Take-off hip extension angle influence on the tucked back somersault performance. *Sci Gymnastics J* 13(2):203–209. DOI 10.52165/sgj.13.2.203-209 | Full text |
| KON22 | Kong PW, Sim A, Chiam MJ (2022). Performing meaningful movement analysis from publicly available videos using free software – a case of acrobatic sports. *Front Educ* 7:885853. DOI 10.3389/feduc.2022.885853 | Full text, Tables 1–2 |
| DAI20 | Dai B, Layer JS, Hinshaw TJ, Cook RF, Dufek JS (2020). Kinematic analyses of parkour landings from as high as 2.7 meters. *J Hum Kinet* 72:15–28. DOI 10.2478/hukin-2019-0123 | Full text, Tables 1–2 (PMC7126243) |
| MAN22 | Mancini S, Dickin DC, Hankemeier D, Ashton C, Welch J, Wang H (2022). Effects of a soccer-specific vertical jump on lower extremity landing kinematics. *Sports Med Health Sci* 4(3):209–214. DOI 10.1016/j.smhs.2022.07.003 | Full text, Table 1 (PMC9453686) |
| POL10 | Pollard CD, Sigward SM, Powers CM (2010). Limited hip and knee flexion during landing is associated with increased frontal plane knee motion and moments. *Clin Biomech* 25(2):142. DOI 10.1016/j.clinbiomech.2009.10.005 | Author manuscript, table (PMC2815098) |
| VER17 | Verniba D, Vescovi JD, Hood DA, Gage WH (2017). The analysis of knee joint loading during drop landing from different heights and under different instruction sets in healthy males. *Sports Med Open* 3:6. DOI 10.1186/s40798-016-0072-x | Full text, Table 2 |
| LEP02 | Lephart SM, Ferris CM, Riemann BL, Myers JB, Fu FH (2002). Gender differences in strength and lower extremity kinematics during landing. *Clin Orthop Relat Res* 401:162–169 (PubMed 12151893) | Full text, Table 1 |
| SCH07 | Schmitz RJ, Kulas AS, Perrin DH, Riemann BL, Shultz SJ (2007). Sex differences in lower extremity biomechanics during single leg landings. *Clin Biomech* 22:681–688. DOI 10.1016/j.clinbiomech.2007.03.001 | Abstract only |
| YEO09 | Yeow CH, Lee PV, Goh JC (2009). Regression relationships of landing height with GRF, knee flexion angles, angular velocities and joint powers during double-leg landing. *Knee* 16:381–386. DOI 10.1016/j.knee.2009.02.002 | Abstract only |
| ZHA00 | Zhang SN, Bates BT, Dufek JS (2000). *Med Sci Sports Exerc* 32:812–819. DOI 10.1097/00005768-200004000-00014 | Abstract only |
| MCN93 | McNitt-Gray JL (1993). Kinetics of the lower extremities during drop landings from three heights. *J Biomech* 26:1037–1046 | Abstract only |
| MCN01 | McNitt-Gray JL et al. (2001). *J Biomech* 34:1471–1482. DOI 10.1016/S0021-9290(01)00110-5 | Abstract only |
| BLA08 | Blackburn JT, Padua DA (2008). Influence of trunk flexion on hip and knee joint kinematics during a controlled drop landing. *Clin Biomech* 23:313–319. DOI 10.1016/j.clinbiomech.2007.10.003 | Abstract only |
| LAW15 | Lawson P (2015). *Biomechanics of parkour: the vertical wall-run technique*. Undergraduate honours thesis, Univ. Colorado Boulder. **Not peer-reviewed.** | Full text, Tables 1–2 |
| CRO19 | Croft JL, Schroeder RT, Bertram JEA (2019). Determinants of optimal leg use strategy: horizontal to vertical transition in the parkour wall climb. *J Exp Biol* 222:jeb190983. DOI 10.1242/jeb.190983 | Abstract only |
| CRO17 | Croft JL, Bertram JEA (2017). Affordance boundaries are defined by dynamic capabilities of parkour athletes in dropping from various heights. *Front Psychol* 8:1571. DOI 10.3389/fpsyg.2017.01571 | Full text |
| MAL18 | Maldonado G, Soueres P, Watier B (2018). Strategies of parkour practitioners for executing soft precision landings. *J Sports Sci* 36:2551–2557. DOI 10.1080/02640414.2018.1469226 | Abstract only |
| WIL24 | Williams MD, Arede J, Griggs A, Moran J (2024). The parkour tic-tac action versus the drop jump… *PLoS One* 19:e0315013. DOI 10.1371/journal.pone.0315013 | Full text (no kinematics) |
| KOS-ISBS | Koshida S et al. Kinematics of judo backward breakfall: comparison between novice and experienced judokas. ISBS Proc. ([ojs 5732](https://ojs.ub.uni-konstanz.de/cpa/article/view/5732)); and Neck and trunk kinematics and EMG during judo backward breakfalls, ISBS 2012 ([ojs 5184](https://ojs.ub.uni-konstanz.de/cpa/article/view/5184)) | Full text (curves only) |
| GRO07 | Groen BE, Weerdesteyn V, Duysens J (2007). Martial arts fall techniques decrease the impact forces at the hip during sideways falling. *J Biomech* 40:458–462. DOI 10.1016/j.jbiomech.2005.12.014 | Abstract only |
| WEE08 | Weerdesteyn V, Groen BE, van Swigchem R, Duysens J (2008). *J Electromyogr Kinesiol* 18:235–242. DOI 10.1016/j.jelekin.2007.06.010 | Abstract only |

---

## 1. Take-off

### 1a. Standing countermovement jump (CMJ): depth, phases, arm swing

| Quantity | Value | Condition / n / sex | Source | Tag |
|---|---|---|---|---|
| Ankle angle at lowest CoM (shank–foot, incl) | 78.4 ± 7.1° (arm swing); 79.0 ± 6.4° (no arms) | Max CMJ; 18 elite male volleyballers, 1.92 m | VAV16 Tab 3 | [V] |
| Knee angle at lowest CoM (thigh–shank, incl) | 72.1 ± 18.1° (AS); 71.9 ± 9.7° (no AS). Equals ≈108° flex | same | VAV16 | [V]; flex [D] |
| Hip angle at lowest CoM (trunk–thigh, incl) | 78.8 ± 10.0° (AS); 76.2 ± 9.7° (no AS) | same | VAV16 | [V] |
| Preparatory (unweighting) phase | 0.420 ± 0.151 s (AS); 0.392 ± 0.105 s | same | VAV16 Tab 2 | [V] |
| Braking (eccentric) phase | 0.157 ± 0.054 s (AS); 0.214 ± 0.092 s | same | VAV16 | [V] |
| Accelerating (concentric) phase | 0.286 ± 0.048 s (AS); 0.261 ± 0.050 s | same | VAV16 | [V] |
| Total take-off time | 0.863 ± 0.198 s (AS); 0.867 ± 0.165 s | same | VAV16 | [V] |
| Arms start moving **up** | 75.9 ± 3.4 % of total time, i.e. inside the accelerating phase (lowest CoM is at ≈66 %) | same | VAV16 | [V]; ≈0.21 s before TO [D] |
| Arm technique | Shoulder first extends (arms back), then flexes (forward-up) | same | VAV16 | [V] |
| Jump height | 0.522 (AS) vs 0.379 m (no AS) | same | VAV16 | [V] |
| Movement time (start to TO) | **Women 0.752 ± 0.136 s**; men 0.812 ± 0.077 s | Arms akimbo; 14 F netballers 1.68 m / 14 M | MCM17 Tab 1 | [V] |
| Eccentric CoM displacement | **Women 25.1 ± 5.6 cm**; men 31.4 ± 5.9 cm (phase from peak downward velocity to zero velocity, so total descent is larger) | same | MCM17 | [V] |
| Concentric CoM displacement | Women 34.4 ± 5.4 cm; men 42.2 ± 6.2 cm | same | MCM17 | [V] |
| Jump height; peak concentric velocity | Women 24.3 ± 4.7 cm, 2.32 m/s; men 32.1 cm, 2.67 m/s | same | MCM17 | [V] |
| Preferred CoM countermovement depth | 33.4 cm (CMJ, no arms); 30.6 cm (with arms). Optimum fits: 41.6 / 34.7 cm, but preferred depth costs only 0.3–0.9 cm of height | 11 M basketball, 1.93 m | MAN14 | [V] |
| Total CMJ duration | 0.803 s (no arms); 0.904 s (arms) | 18 (8 F, 10 M) | CEF24 | [V] |
| Proximal-to-distal muscle-force peaks | Hip-extensor peak → knee-extensor peak: **0.062 s** (no arms) / **0.196 s** (arms). Knee → plantarflexor peak: 0.077 / 0.058 s. Plantarflexor peak → TO: 0.133 / 0.117 s | same | CEF24 | [V] |
| Peak sequence | Peaks in the vertical velocity difference across segments follow upper body → thighs → shanks → feet | 10 skilled jumpers | BOB88 abstract | [S] |
| Arm-swing effect | TO vertical velocity 2.75 vs 2.44 m/s. The arm swing slows trunk extension in the last ⅔ of propulsion, which raises hip torque | 25 volleyballers (11 F) | FEL99 abstract | [S] |
| Arm-swing effect | Propulsive phase ≈0.021 s longer; height gain is 54 % from higher CoM at TO, 46 % from velocity | 15 M | FEL04 abstract | [S] |
| Arm-swing effect | +0.086 m; 28 % from height, 72 % from velocity at TO | 20 M | LEE04 abstract | [S] |
| Shoulder posture at TO | "Extreme shoulder flexion and elbow extension" | FEL99 | snippet | [S] |
| Gymnast CMJ with arm swing vs standing back salto | CoM reached 0.71 ± 0.04 m (CMJ) vs 0.65 (salto, landing on the spot) vs 0.60 m (salto with backward travel). TO horizontal CoM velocity 0.20 vs 0.29 vs 0.41 m/s. Arm angular displacement 157.5 ± 6.8° (CMJ) vs 128.8 ± 7.6° (salto with travel) | 5 elite M gymnasts | MKA12 | [V] |

### 1b. Running take-offs (one leg)

| Quantity | Value | Condition / n / sex | Source | Tag |
|---|---|---|---|---|
| **High jump**, take-off leg inclination at TD (malleolus–hip line vs ground) | **Women 62.6 ± 4.7°**; men 58.7 ± 4.1° | U18 regional; 21 F (1.72 m) / 21 M | PAN25 Tab 3 | [V] |
| HJ support knee at TD / max flexion / TO (incl) | **157.9 ± 8.8 / 134.7 ± 6.5 / 171.7 ± 4.3°** (F); M ≈ same | same | PAN25 | [V] |
| HJ knee flexion TD→MKF; extension MKF→TO | −23.5 ± 6.8°; +36.3 ± 7.0° (F) | same | PAN25 | [V] |
| HJ **swing-leg knee at TO** (incl) | **Women 77.1 ± 13.7°**; men 99.0 ± 22.2° | same | PAN25 | [V] |
| HJ torso at TD | 85.1 ± 5.8° (F). Paper: hip–neck line vs "Z-axis". A value near 90° implies a near-upright torso, so this is probably measured from horizontal (≈5° lean); definition unclear | same | PAN25 | [V]; reading [D] |
| HJ contact (take-off) time | **0.172 ± 0.016 s** (F); 0.180 ± 0.022 s (M) | same | PAN25 Tab 1 | [V] |
| HJ CoM height at TD / TO / max | 0.88 / 1.25 / 1.65 m (F) | same | PAN25 | [V] |
| HJ horizontal velocity TD → TO; vertical velocity at TO; projection angle | 5.70 → 3.71 m/s; 3.06 m/s; 41.3 ± 6.1° (F) | same | PAN25 Tab 2 | [V] |
| **Long jump** TD leg angle (vs horizontal) | 60.5–66.1° (Lees et al. 1993, **elite women**); 64–69° (Hay 1986); 61.0 ± 3.0° (Bridgett & Linthorne 2006, 1 elite M) | Lit. review | GRI11 | [S] |
| LJ horizontal CoM–foot distance at TD | 0.44 m (Lees 1993) to 0.50 m (Hay 1986) | Lit. review | GRI11 | [S] |
| LJ knee at TD / at max flexion (incl) | 160.1–166.7° / 138.5–144.1°; flexion range 21.6–26.5° | Lees 1993/1994; Graham-Smith & Lees 2005 | GRI11 | [S] |
| LJ projection angle | 18.7–22.8° (Hay 1986); 18.8–22° (Lees 1993, championships) | Lit. review | GRI11 | [S] |
| LJ velocities | Horizontal loss 1.1–2.1 m/s; vertical gain 3.2–4.3 m/s; ≈60–65 % of vertical velocity is gained before max knee flexion | Lit. review | GRI11 | [S] |
| LJ arm contribution to vertical | ≈12.5 % (Stewart 1981); arm "lift" ≈15 % (Lees & Graham-Smith 1996) | Lit. review | GRI11 | [S] |
| LJ contact time | ≈0.11–0.13 s (elite) | — | — | [R] |

---

## 2. Flight (apex pose, leg recovery, arms, tuck timing)

| Quantity | Value | Condition | Source | Tag |
|---|---|---|---|---|
| HJ swing knee at TO (start of leg recovery) | 77° incl (≈103° flex) in women | see 1b | PAN25 | [V] |
| HJ CoM rise TO → apex | 0.37 ± 0.07 m (F) | see 1b | PAN25 | [V] |
| Standing back tuck CoM rise | 0.44–0.51 m (elite M, 1.65 m); 20.9 % of body height ≈ 0.32 m (1 elite F on beam, 1.53 m) | MKA14; PRA12 | | [V] |
| Back tuck flight time | 0.58–0.63 s (M, floor); 0.49 ± 0.02 s (F, beam) | MKA14; PRA12 | | [V] |
| Tuck vs pike average angular speed (multi-salto events) | Gymnastics tuck 973 °/s (2.7 rev/s), pike 900 °/s (2.5 rev/s); diving tuck 1019 °/s. Faster spins go with shorter flights (gymnastics rho = −0.53) | 101 gymnastics (all M) + 105 diving videos | KON22 | [V] |
| Opening ("ungrouping") posture | Trunk–thigh angle at landing 72.0 ± 0.8° (270° arm swing), 60.1 ± 8.1° (180°), 56.5 ± 5.4° (90°). Larger angle = earlier opening. Earlier literature: 77° (Beatty), 65° "ungrouping" (Sadowski) | 6 elite M | MKA23 | [V]; cited values [S] |
| High-bar tucked dismount at release (median) | Elite hip 142°, knee 69°; non-elite hip 161°, knee 109° | ISBS/BJSM abstract | snippet | [S] |
| Front aerial walkover flight CoM rise | 8.5 ± 1.7 % of body height | 1 elite F | PRA12 | [V] |

There are no time-resolved data on when the tuck closes and opens (as % of flight) for a single standing salto. See Gaps.

---

## 3. Landing over time

(DeVita & Skelly, Decker, Puddle & Maulder are in `aerial_landing.md` §4.)

### 3a. Two-foot landings, IC (initial contact) and peak values (flex convention)

| Condition | Trunk flex IC | Hip flex IC → peak | Knee flex IC → peak | Ankle IC (PF +) → peak DF | Time IC → end | n / sex | Source | Tag |
|---|---|---|---|---|---|---|---|---|
| Drop from 31 cm box (landing 1) | **21.5 ± 4.7°** (ROM 21.9°) | 52.3 ± 33.4 → **89.7 ± 8.2°** | 27.8 ± 10.4 → **96.1 ± 10.1°** | PF 15.6 → DF 37.1° | — | 8 **F** soccer, 1.68 m | MAN22 Tab 1 | [V] |
| Landing after a max vertical jump (landing 2) | **5.9 ± 9.3°** (ROM 19.2°) | 26.2 → 67.6 ± 16.8° | 22.0 → 80.3 ± 14.8° | PF 18.6 → DF 36.6° | — | same | MAN22 | [V] |
| 36 cm drop jump, "high-flexion" group | — | peak 89.9 ± 9.2° | peak 100.6 ± 10.5° | — | IC → peak knee flex | 58 **F** soccer, 11–20 y | POL10 | [V] |
| same, "low-flexion" group | — | peak 67.4 ± 8.1° | peak 86.5 ± 8.5° | — | — | same | POL10 | [V] |
| Step-off 22 cm: soft / natural / stiff | — | — | peak 75.5 / **51.3** / 45.2° (mean, SE ≈2–3°) | — | — | 20 M | VER17 Tab 2 | [V] |
| Step-off 44 cm: soft / natural / stiff | — | — | peak 87.7 / **67.3** / 59.2° | — | — | 20 M | VER17 | [V] |
| Parkour **squat** landing 0.9 / 1.8 / 2.7 m | — | IC 46 / 35 / 32° → peak 132 / 147 / 152° | IC 21 / 21 / 21° → peak 116 / 126 / 134° | PF 26 / 28 / 27° → DF 23 / 24 / 24° | **377 / 335 / 290 ms** | 17 M + 3 F traceurs | DAI20 Tab 1–2 | [V] |
| Parkour **stiff** landing 0.9 / 1.8 m | — | IC 42 / 34° → peak 61 / 98° | IC 22 / 19° → peak 77 / 94° | PF 16 / 25° → DF 34° | **169 / 224 ms** | same | DAI20 | [V] |
| Parkour **forward** landing (hands touch at end) 0.9 / 1.8 / 2.7 m | — | IC 56 / 40 / 35° → peak 145 / 142 / 144° | IC 24 / 21 / 20° → peak 135 / 135 / 140° | PF 27 / 27 / 26° → DF 26 / 28 / 30° | 381 / 321 / 289 ms | same | DAI20 | [V] |

"Time IC → end" in DAI20 runs from IC until CoM vertical velocity turns positive or a foot leaves the ground. For squat landings this ≈ time to deepest CoM.

DAI20 vertical CoM velocity at IC: −3.0 / −4.9 / −6.3 m/s for 0.9 / 1.8 / 2.7 m. That is below free-fall speed (4.2 / 6.0 / 7.3 m/s) because athletes drop from a squat and contact already flexed. [V]

### 3b. Female-specific timing and excursions

| Quantity | Female | Male | Condition | Source | Tag |
|---|---|---|---|---|---|
| Knee-flexion **excursion** IC → max, single-leg hop-down 20 cm | **17.4 ± 13.0°** | 31.1 ± 9.9° | 15 F D-I athletes, **174.5 cm**, 68 kg | LEP02 Tab 1 | [V] |
| **Time** IC → max knee flexion, same | **130 ± 72 ms** | 187 ± 44 ms | same | LEP02 | [V] |
| Knee excursion / time, forward hop (45 % of height) | 19.0° / 130 ms | 30.4° / 179 ms | same | LEP02 | [V] |
| Hip-flexion excursion / time, single-leg land | 7.1° / 126 ms | 6.7° / 141 ms | same | LEP02 | [V] |
| Hip and knee flexion displacement (F as % of M) | 40 % and 64 % | — | 0.3 m single-leg, 14 F / 14 M | SCH07 abstract | [S] |
| Time to peak hip and knee flexion (F as % of M) | 48 % and 78 % | — | same | SCH07 abstract | [S] |

### 3c. Height and strategy relations

| Finding | Source | Tag |
|---|---|---|
| Knee flexion at IC and at peak GRF, and peak knee angular velocity, all follow inverse-exponential (saturating) curves with landing height. Peak knee power is linear in height. Range 0.15–1.05 m, 5 M | YEO09 abstract | [S] |
| Heights 0.32 / 0.62 / 1.03 m correspond to 2.5 / 3.5 / 4.5 m/s at contact. Knee extensor eccentric work 1.21 / 1.63 / 2.26 J/kg. The strategy shifts from ankle to hip as height rises | ZHA00 abstract | [S] |
| Extensor moments peak earlier as impact velocity rises, but the temporal sequence of joints stays the same. Recreational athletes use more hip flexion and longer landings than gymnasts (0.32–1.28 m) | MCN93 abstract | [S] |
| Actively flexing the trunk on landing: +47° trunk gives +31° peak hip and +22° peak knee flexion | BLA08 abstract | [S] |
| Traceurs' precision landings last about twice as long as untrained participants' landings, with larger ROM. The knee dissipates about half of the energy | MAL18 abstract | [S] |
| Landing after front/back saltos from 0.72 m: knee and hip moments differ with segment orientation relative to the GRF | MCN01 abstract | [S] |

No source gave arm positions during landing.

---

## 4. Back salto (standing back tuck) and front salto

### 4a. Standing back tuck take-off (incl convention)

| Quantity | 270° swing (Russian) | 180° (Chinese) | 90° (Romanian) | Condition | Source | Tag |
|---|---|---|---|---|---|---|
| Arm swing start | Arms vertical up | Arms horizontal forward | Arms down at sides | All styles go down/back to "arms stretched behind the back", then swing down-forward-up | MKA14 | [V] |
| Flight time | 0.63 ± 0.02 s | 0.58 ± 0.01 s | 0.63 ± 0.01 s | 5 elite M, 1.65 m, 57 kg | MKA14 Tab 1 | [V] |
| Take-off angle (CoM line vs horizontal) | 80.7° | 78.5° | 81.4° | same | MKA14 | [V] |
| Shoulder at TO | 132.8 ± 6.5° | 128.8 ± 7.6° | 162.2 ± 6.8° | same | MKA14 | [V] |
| Hip at TO | 179.3° | 179.5° | 179.2° | same | MKA14 | [V] |
| Knee at TO | 139.1 ± 6.7° | 145.4 ± 4.9° | 146.0 ± 4.6° | same | MKA14 | [V] |
| Knee ROM in preparation (≈ countermovement depth) | 94.1° | 77.3° | 70.3° | same; "best momentum at ≈90° knee flexion" | MKA14 | [V] |
| Shoulder ROM | 237° | 220° | 244° | same | MKA14 | [V] |
| ω shoulder / hip / knee at TO | 1127 / 768 / 796 °/s | 1169 / 720 / 775 °/s | 1135 / 743 / 713 °/s | same | MKA14 | [V] |
| CoM rise; TO vertical / horizontal velocity | 0.51 m; 2.93 / 0.14 m/s | 0.44 m; 2.71 / 0.09 | 0.48 m; 2.99 / 0.09 | same | MKA14 | [V] |
| Landing trunk–thigh angle | 72.0° | 60.1° | 56.5° | 6 elite M | MKA23 | [V] |
| Landing peak vertical GRF | 13.9 BW | 12.7 BW | 9.9 BW | same | MKA23 | [V] |

The beam data come from one internationally ranked female gymnast (26 y, 1.53 m, 45 kg), 8 trials (PRA12 Tab 2) [V]:
- **Flight** 0.492 ± 0.015 s. TO CoM velocity 2.48 m/s. TO CoM angle 81.6°; landing CoM angle 100°.
- **Take-off joints:** ankle 163°, knee 133°, hip 186° (slight hyperextension), shoulder 115°.
- **Landing joints:** ankle 113°, knee 160°, hip **84°** (strongly piked at contact), shoulder 14° (arms down).

Other take-off data:
- **"Favourable" take-off angles** (Sadowski et al. 2005): shank–thigh 180°, thigh–trunk 180°, trunk–shoulder 152°, shoulder–forearm 165° (cited in NAV21) [S]. When 4 young female gymnasts were told to "rotate fast", they bent their knees more at TO (not their hips); the somersault got lower and angular velocity rose (NAV21) [V].
- **Round-off entry (backward stretched salto):**
  - TO angle 89° (flic-flac) vs 101° (tempo salto).
  - Shoulder 129° vs 83°; hip 112° vs 139°; knee 169° vs 167°.
  - ω shoulder 760 / 938, hip 771 / 987, knee 361 / 346 °/s.
  - v_y 4.50 / 3.57 m/s; v_x 3.74 / 3.51 m/s.
  - 5 elite M (MKA13) [V].

### 4b. Front salto

No take-off or flight kinematics for a standing or running front salto were found. MCN01 (front-salto landings from 0.72 m) is abstract-only [S].

---

## 5. Cartwheel, round-off, aerial

| Quantity | Value | Condition | Source | Tag |
|---|---|---|---|---|
| **Front aerial walkover** (no-hands, forward rotation, legs split): total time (push-off + flight) | 0.67 ± 0.01 s | 1 elite F, beam, 7 trials | PRA12 Tab 1 | [V] |
| Flight time | 0.337 ± 0.02 s | same | PRA12 | [V] |
| TO CoM velocity; TO / landing CoM angle | 2.03 m/s; 71.7° / 78.3° | same | PRA12 | [V] |
| Knee (incl) TO → landing | 181° → 159° | same | PRA12 | [V] |
| **Inter-thigh (leg split) angle** TO → landing | **145° → 116°** | same | PRA12 | [V] |
| Shoulder TO → landing | 54° → −138° (hyperextension, arms behind) | same | PRA12 | [V] |
| Mean arm angular velocity (forceful shoulder extension, from TO-foot contact to TO) | 682 °/s | same | PRA12 | [V] |
| Trailing-leg angle to beam at landing | 77° | same | PRA12 | [V] |
| Aerial cartwheel (beam) | Length correlates with CoG height (r = 0.677), and negatively with flight duration (−0.533) and single-leg landing duration (−0.805). No means retrieved | 4 junior F | Aleksić-Veljković et al. 2019, *Balt J Health Phys Act* 11(1):18–23, DOI 10.29359/BJHPA.11.1.02 | [S] |

---

## 6. Wall run, wall jump, tic-tac (parkour)

| Quantity | Value | Condition | Source | Tag |
|---|---|---|---|---|
| Vertical wall-run, 1 foot contact: CoM height at ground TO / wall contact / wall leave / apex | **0.96 / 1.12 / 1.96 / 2.18 m** | 4 runners, 16 trials (from 10 advanced + 10 novice) | LAW15 Tab 1 | [V] (not peer-reviewed) |
| CoM vertical velocity at the same events | 2.93 / 2.35 / 1.55 / 0 m/s (SDs ≈1 m/s) | same | LAW15 | [V] |
| Elapsed time | 0 / **0.06 ± 0.02** / **0.43 ± 0.08** / 0.59 ± 0.11 s (so **wall contact ≈0.37 s**) | same | LAW15 | [V]; contact [D] |
| Height contribution: ground jump / wall | 1.45 m (66 %) / 0.73 m (34 %) | same | LAW15 Tab 2 | [V] |
| Multi-contact technique | Second contact is a hand (swiped from shoulder to hip height, then palm plant with elbow extension) or a second foot. It gains more height but pushes the body away from the wall | same | LAW15 | [V] |
| Wall climb (horizontal → vertical) | Phases: last ground contact → flight → first wall foot → ballistic. Experts choose an intermediate run-up speed that minimises total leg work | Expert traceurs, force plates in ground and wall | CRO19 abstract | [S] |
| Tic-tac | "Leaps towards the angled wall board, pushing off with one leg to redirect their movement, aiming to land as far as possible away from the board". No kinematics | youth basketball training | WIL24 | [V] |

---

## 7. Rolls and breakfalls

| Quantity | Value | Condition | Source | Tag |
|---|---|---|---|---|
| **Parkour roll landing** at 0.9 / 1.8 / 2.7 m: time IC → end of feet phase | **380 / 364 / 320 ms** (the longest of all techniques at 1.8 and 2.7 m) | 17 M + 3 F | DAI20 Tab 1 | [V] |
| Roll: hip flexion at IC (forward trunk lean) | **67 / 42 / 36°** (largest of all techniques) | same | DAI20 Tab 2 | [V] |
| Roll: knee IC → peak; hip peak | 29 / 20 / 20° → 120 / 115 / 121°; hip 137 / 131 / 135° | same | DAI20 | [V] |
| Roll: ankle PF at IC; peak DF | 15 / 23 / 22°; DF 36 / 37 / 33° (largest) | same | DAI20 | [V] |
| Roll: horizontal CoM velocity IC → end | 1.8 → 2.3; 1.9 → 2.5; 2.6 → 2.8 m/s (forward speed **kept**, not braked) | same | DAI20 | [V] |
| Roll: change in vertical velocity during the first 100 ms | 0.5 / 2.0 / 3.2 m/s (smallest at low heights) | same | DAI20 | [V] |
| Roll sequence | Feet → hands → back ("rolling motion from the feet to the hands and to the back") | same | DAI20 | [V] |
| Choice of roll vs precision landing | Box drops 0.6–2.3 m. Rolls become more likely as height rises. Heavier athletes and athletes with lower CMJ switch at lower heights. 4 of 11 never rolled. When rolling, impulse time rose and leg stiffness fell or stayed the same | 9 M + 2 F | CRO17 | [V] |
| Judo backward breakfall | Knees **extend** until ≈60 % of the fall phase, then hold. Neck flexion rises until ≈60 %, then holds. Trunk flexion starts slightly flexed and increases at 40–60 %. Experienced judokas extend the knee faster early | 11 exp + 13 novice M; 6 + 4 M | KOS-ISBS | [V] (curves only, no ms) |
| Sideways martial-arts fall | Hip impact force −27.5 to −30 % vs block-with-arm. Lower impact velocity and a less vertical trunk; rolling after impact helps. The arm is **not** needed for the reduction | 6 judokas, from kneeling | GRO07 abstract | [S] |
| Same, after 30 min training of naive subjects | Force −17 %, velocity −7 % | 10 young adults | WEE08 abstract | [S] |

---

## 8. How to use in a generator

### Sourced values (use as-is, after the angle-convention check)

1. **CMJ lowest pose.** Knee ≈108° flex (72° incl), trunk–thigh ≈77–79° incl, shank–foot ≈78° incl (VAV16).
   - The arm-swing version has the same leg pose as the no-arm version (r = 0.90–0.93), so one crouch pose serves both.
2. **CMJ phase proportions with arm swing.** Unweighting 48 % / braking 18 % / propulsion 34 % of ≈0.86 s. Arms start upward at 76 % of the take-off (VAV16).
   - The female total without arms is 0.75 s (MCM17).
3. **Proximal-to-distal lag** (CEF24). Hip → knee 60 ms (no arms) to 200 ms (arms); knee → ankle 60–80 ms; ankle peak → TO 120–130 ms.
4. **Running take-off.** HJ women: leg plant 63° to ground, knee 158° → 135° → 172° incl, contact 0.17 s, swing knee 77° incl at TO (PAN25). LJ: plant 60–66°, knee 160–167° → 139–144° [S].
5. **Back tuck.** Hips fully extended at TO (179–186° incl). Knee is not fully straight at last-contact frame (133–146° incl). Arms overhead (shoulder 115–162°).
   - TO CoM line 78–82° from horizontal, i.e. CoM 8–12° behind vertical over the toes.
   - Flight 0.49–0.63 s. Land piked: hip 84° incl, trunk–thigh 56–72°, knees 160° incl. Then absorb.
6. **Landing poses.**
   - **Normal two-foot drop (female, 30–36 cm):** IC knee 22–28° flex, hip 26–52°, trunk 6–22°, ankle PF 16–19°. Peak knee 80–100°, hip 68–90°, DF ≈37°.
   - **Parkour squat landing:** peak knee 116–134°, hip 132–152°.
   - **Stiff landing:** peak knee 77–94°, duration 170–225 ms.
7. **Landing time** (IC → deepest CoM). Stiff 170–225 ms; soft squat 290–380 ms (DAI20). Female single-leg hop: 130 ms (LEP02).
   - Female landings in non-trained samples are stiffer: about 64 % of male knee excursion and 78 % of male time to peak (SCH07).
8. **Roll.** Enter with more trunk lean (hip 36–67° flex at IC). Keep forward speed (≥ the speed at contact). After ≈320–380 ms of leg absorption, move support feet → hands → back (DAI20).
   - Trigger the roll when effective drop height is large or horizontal speed is high. Lower leg power → roll at lower heights (CRO17).

### Derived (my inferences; verify visually)

- **[D] CoM depth for the 175 cm character.**
  - Scaling MAN14 (33.4 cm / 192.9 cm = 0.173 H) gives ≈30 cm.
  - MCM17 women (25.1 cm eccentric / 168 cm ≈ 0.15 H, plus unweighting) also points to ≈26–30 cm.
  - So use ≈0.16 × H ≈ 28 cm for a full-effort jump.
- **[D] Don't convert hip/ankle angles across papers.** A forward-kinematics check of VAV16's three included angles with a flat foot puts the CoM behind the heels, so their segment definitions differ from a plain joint-centre model.
  - Use the knee angle and CoM depth as targets.
  - Solve trunk lean so the CoM projects over mid-foot. MKA12 reports more knee flexion and trunk inclination in the arm-swing CMJ than in standing saltos, but gives no number.
- **[D] Game timing.** A real CMJ takes 0.75–0.9 s, far too long for a responsive jump.
  - Keep the **proportions and the proximal-to-distal lags**, but start from a shallower pre-crouch or compress unweighting first; braking/propulsion carry the visual "load".
  - The anticipation section of `aerial_landing.md` §6 covers latency.
- **[D] Hand loads (bat 0.9 kg, bottle ~1 kg).**
  - A female arm is roughly 4.5–5 % of body mass [R: de Leva 1996 female segment table], ≈2.7–3 kg at ~60 kg.
  - A 1 kg load at the hand adds ~⅓ to arm mass and, at ~0.6 m from the shoulder, roughly 0.35 kg·m² to the arm's inertia about the shoulder, comparable to or larger than the bare arm's own (≈0.2–0.3 kg·m² [R]).
  - So reduce arm-swing peak angular velocity (gymnast 1100 °/s, MKA14) to maybe 60–75 % and start the upswing slightly earlier than 76 % of take-off.
  - The extra arm momentum still contributes to take-off, as in the papers.
- **[D] Salto rotation rate for a single standing back tuck.** 360° over ≈0.5–0.6 s of flight gives ≈1.7–2 rev/s mean. Part of the rotation happens in contact, since TO is ≈10° and landing ≈10° past vertical.
  - Elite multi-saltos average 2.5–2.8 rev/s (KON22), which is the ceiling to stay under for a "human" look.
  - Tuck closing and opening times are unsourced. Plan: tuck within the first ~25–30 % of flight; begin opening (hip first, knees to ≈20° flex) so that at contact trunk–thigh is 56–77° and knee ≈20° flex. Use `aerial_landing.md` §2 momentum timing to place the opening so rotation finishes at contact.
- **[D] Aerial / no-hands cartwheel.** Use the front aerial walkover as the closest timing template:
  - Push-off ≈0.33 s, then flight ≈0.34 s.
  - Leg split ≈145° at TO closing to ≈116° at landing; trailing leg 77° to the ground at landing.
  - Arms driven back hard (shoulder → −138°).
  - For a sideways aerial, keep the timing and split but rotate about the antero-posterior axis.
  - The bat/bottle make the arm drive heavier; see hand loads above.
- **[D] Wall run.**
  - Ground take-off → wall foot strike ≈60 ms (the foot hits the wall almost immediately after leaving the ground; CoM ≈1.1 m, i.e. ~0.64 H).
  - One wall contact ≈0.35–0.4 s raises the CoM ≈0.8 m while vertical speed falls only from 2.35 to 1.55 m/s.
  - Apex ≈0.16 s after leaving the wall.
  - The wall adds ≈⅓ of total height. Scale heights by H/1.75 m; the subjects' stature and sex were not extracted from the thesis.
- **[D] Tic-tac / wall jump.** No data.
  - Reuse a single-leg take-off (HJ contact ≈0.17 s, knee incl ≈158° → 135° → 172°) rotated so the wall normal plus "up" acts as the push direction.
  - Place the foot at about hip height (between the LAW15 wall-contact CoM height 1.12 m and the foot below it). This is an assumption.
- **[D] Hands-occupied rolls and falls.** The DAI20 roll uses hands; the character cannot.
  - Substitute forearm or shoulder contact (diagonal parkour shoulder roll).
  - GRO07 shows the arm is not needed to reduce hip impact in martial-arts falls: a horizontal trunk, lower impact velocity and rolling do the work.
  - For backward falls use the judo pattern: knees extend over the first ~60 % of the fall, chin tuck (neck flexion) by ~60 %, trunk flexes in the 40–60 % window, then hold.

---

## 9. Gaps (not found or not accessible this session)

- **Shoulder-angle time course in the CMJ arm swing** (start, maximal backswing, take-off, with ms) from Lees 2004, Feltner 1999 and Hara 2006/2008: full texts not accessible; only abstracts. Shoulder values come from gymnasts' back tucks (MKA14) instead.
- **Joint angular-velocity peak times** (hip, knee, ankle, ms before TO) in a CMJ (Bobbert & van Ingen Schenau 1988): only the sequence [S]. CEF24 gives muscle-force peak lags instead.
- **Female CMJ joint angles at the lowest point**: none retrieved. VAV16 is male; MCM17 is force-plate only. Trunk inclination at the lowest point was not found numerically.
- **Long jump:** elite female data (Lees et al. 1993) only via the secondary thesis; World Athletics 2017 biomechanics reports need registration; Bridgett & Linthorne 2006 PDF unreachable (Brunel server refused). No trunk angle at TD/TO; contact time only recalled.
- **Flight:** no data on apex body position in vertical/running jumps, timing of the knee-up recovery after TO, or pre-landing extension. **Tuck closing/opening times as % of flight** for a single back or front salto were not found (Bradley 2020 tables unusable, see `aerial_landing.md`; Yeadon & Mikulcik 1996 is about twist stability).
- **Front salto:** no take-off, tuck or flight kinematics found.
- **Landing:** no time-to-peak-knee-flexion vs drop-height table for normal double-leg landings (YEO09 gives only the function shape; full text not accessible). Schmitz 2007 full text blocked (CORE 403). **No arm positions during landing** in any source. No landings with hand loads.
- **Aerial cartwheel / round-off whole body:** Aleksić-Veljković 2019 tables blocked (403); Kudlac 1981 thesis not online. The FAW (PRA12) is a single athlete on a 10 cm beam, so take-off and landing are constrained.
- **Wall run / tic-tac:** wall-run numbers come from an undergraduate thesis (n = 4 analysed); no foot-placement height on the wall, no wall contact angle, no tic-tac contact time or push direction. Croft et al. 2019 (JEB) full text blocked (403).
- **Rolls / breakfalls:** no absolute timings (ms) for roll phases after the feet, shoulder contact, or getting up; judo breakfall data are normalised curves only. Abahnini et al. 2023 (parkour vs gymnast back tuck) full text not accessed.
- **Sex:** most salto, parkour and running take-off data are from male athletes. The only female salto/aerial data are PRA12 (n = 1) and NAV21 (4 adolescent girls, no means reported).
