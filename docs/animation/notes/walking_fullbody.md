# Walking: full-body kinematics beyond sagittal hip/knee/ankle (pelvis 3D, spine/thorax, head, arms, start/stop, turns)

Target: a 175 cm female walking at 0.7–2.0 m/s, with a 3D skeleton (pelvis, 3 spine segments, neck, head, clavicles, shoulders, elbows). She carries a 0.9 kg bat in the right hand and about 1 kg bottle in the left.

Companion notes:
- `gait_joint_angles.md` covers sagittal hip/knee/ankle (Novacheck 1998, Moissenet 2019).
- `locomotion_turning.md` Q4–Q7 covers qualitative findings on pelvis/thorax, arms, turning and start/stop, plus Orendurff 2004 CoM bob, Brenière & Do 1986, Hase & Stein 1999 and Imai 2001.

This note adds the **numbers** that were listed there as gaps.

**Tags.**
- **[V]**: read in the source (full text or table, fetched this session).
- **[S]**: secondary source, abstract or search snippet.
- **[R]**: recalled, not verified.
- **[D]**: my derivation, not a source value.

**Conventions.**
- % = percent of the gait cycle (GC) from initial contact (IC) of the reference foot.
- ROM = peak-to-peak range.
- "Opposite side lower" = the contralateral (swing/trailing) side of the pelvis is lower.

---

## 0. Source key (full references)

| Key | Reference | n / sex / speed | Access |
|---|---|---|---|
| HUT23 | Huthwelker J, Konradi J, Wolf C, et al. (2023) Reference values and functional descriptions of transverse plane spinal dynamics during gait based on surface topography. *Hum Mov Sci* 88:103054. [DOI 10.1016/j.humov.2022.103054](https://doi.org/10.1016/j.humov.2022.103054) | 201 (132 F / 69 M; Table 1 text extraction was garbled, the 2/3 : 1/3 ratio is confirmed in the text), 18–70 y; treadmill 5 km/h (1.39 m/s); surface topography (DIERS), so rotations are in space | Full PDF, Table 3 [V] |
| YANG | Yang Y-T (2012) *The effect of walking speed on thorax, lumbar and pelvis movements during gait in women*. PhD thesis, Waseda Univ. Published as Yang, Yoshida, Hortobágyi, Suzuki (2013) *J Appl Biomech* 29(3):261–269 [S] | 9 F, 1.58 m, 24.6 y; treadmill 0.40 / 0.93 / 1.47 m/s; markers + rigs on thorax, L1, L3, L5, pelvis | Thesis PDF [V] |
| CHU10 | Chung CY, Park MS, Lee SH, Kong SJ, Lee KM (2010) Kinematic aspects of trunk motion and gender effect in normal adults. *J NeuroEng Rehabil* 7:9. [DOI 10.1186/1743-0003-7-9](https://doi.org/10.1186/1743-0003-7-9) | 20 (9 F: 160.8 cm, 1.21 m/s, 114.5 steps/min; 11 M: 1.18 m/s); overground self-selected | PMC2843703 tables [V] |
| MOL14 | Molina-Rueda F et al. (2014) Thorax, pelvis and hip pattern in the frontal plane during walking in unilateral transtibial amputees. *Braz J Phys Ther* 18(3):252–258. [DOI 10.1590/bjpt-rbf.2014.0032](https://doi.org/10.1590/bjpt-rbf.2014.0032) | Controls 25 (21 M / 4 F), 1.20 ± 0.14 m/s, 109 steps/min | PMC4183500 Table 2 [V] |
| GIL11 | Gil-Agudo A et al. (2011) Gait kinematic analysis in patients with a mild form of central cord syndrome. *J NeuroEng Rehabil* 8:7. [DOI 10.1186/1743-0003-8-7](https://doi.org/10.1186/1743-0003-8-7) | Controls 20 (12 M / 8 F), 167 cm, at **slow 0.71 m/s** (self-selected was 1.28) | PMC3040131 Table 3 [V] |
| SMI02 | Smith LK, Lelas JL, Kerrigan DC (2002) Gender differences in pelvic motions and center of mass displacement during walking: stereotypes quantified. *J Womens Health Gend Based Med* 11(5):453–458 | 120, 4 age × sex groups | Abstract [S] |
| BRU20 | Bruening DA, Baird AR, Weaver KJ, Rasmussen AT (2020) Whole body kinematic sex differences persist across non-dimensional gait speeds. *PLoS ONE* 15(8):e0237449. [DOI 10.1371/journal.pone.0237449](https://doi.org/10.1371/journal.pone.0237449) | 48 (24 F, 164.8 cm); F walk 0.9 / 1.4 / 1.8 m/s | Text and Table 3 statistics [V]; means only in a figure / S1 appendix (not read) |
| BRU15 | Bruening DA et al. (2015) Sex differences in whole body gait kinematics at preferred speeds. *Gait Posture* 41(2):540–545 | 91 (36 F) | Abstract [S] |
| PON09 | Pontzer H, Holloway JH, Raichlen DA, Lieberman DE (2009) Control and function of arm swing in human walking and running. *J Exp Biol* 212:523–534. [DOI 10.1242/jeb.024927](https://doi.org/10.1242/jeb.024927) | 10 (6 M / 4 F); treadmill walk 1.0 / 1.5 / 2.0 m/s; control, arms folded, 1.2 kg per arm at the elbow | Harvard DASH PDF [V] |
| COL09 | Collins SH, Adamczyk PG, Kuo AD (2009) Dynamic arm swinging in human walking. *Proc R Soc B* 276:3679–3688. [DOI 10.1098/rspb.2009.0664](https://doi.org/10.1098/rspb.2009.0664) | 10 (7 M / 3 F), 1.25 m/s | PMC2817299 [V] |
| KAH19 | Kahn MB, Clark RA, Williams G, et al. (2019) The nature and extent of upper limb associated reactions during walking in people with acquired brain injury. *J NeuroEng Rehabil*. [DOI 10.1186/s12984-019-0637-2](https://doi.org/10.1186/s12984-019-0637-2) | Healthy controls 36 (13 M / **23 F**), 36 y, overground 1.27 ± 0.14 m/s | PMC6935151 Table 2 [V] |
| HIL19 | Hill A, Nantel J (2019) The effects of arm swing amplitude and lower-limb asymmetry on gait stability. *PLoS ONE* 14(12):e0218644. [DOI 10.1371/journal.pone.0218644](https://doi.org/10.1371/journal.pone.0218644) | 15 (8 M), treadmill 1.2 m/s | PMC6924645 Table 1 [V] |
| KIM25 | Kim, Hwang, Jung, Mo (2025) Kinematic analysis of dynamic coactivation during arm swing at the shoulder and elbow joints. *Appl Sci* 15(12):6593. [DOI 10.3390/app15126593](https://doi.org/10.3390/app15126593) | 20 **M**, treadmill 3.6 / 4.2 (preferred) / 5.4 / 7.2 km/h | Table 1 [V] |
| YU26 | Yu J (2026) The effects of (a)symmetric hand-held loads on gait performance in young males and females. Thesis, Univ. Ottawa. [DOI 10.20381/ruor-31785](https://doi.org/10.20381/ruor-31785). **Not peer-reviewed** | 30 young adults (M + F), treadmill, preferred speed; load 10 % body mass in the left hand, or 10 % in both hands | Thesis PDF, Table 4a [V] |
| HON16 | Honeine J-L, Schieppati M, Crisafulli O, Do M-C (2016) The neuro-mechanical processes that underlie goal-directed medio-lateral APA during gait initiation. *Front Hum Neurosci* 10:445. [DOI 10.3389/fnhum.2016.00445](https://doi.org/10.3389/fnhum.2016.00445) | 14 (**11 F**), 1.68 m; self-paced; stance width 15 / 30 / 45 cm | PMC5015477 Table 1 [V] |
| MIL14 | Mille M-L, Simoneau M, Rogers MW (2014) Postural dependence of human locomotion during gait initiation. *J Neurophysiol* 112(12):3095–3103. [DOI 10.1152/jn.00436.2014](https://doi.org/10.1152/jn.00436.2014) | 11 **F**, 23 y | PMC4269713 [V] |
| NAJ10 | Najafi B, Miller D, Jarrett BD, Wrobel JS (2010) Does footwear type impact the number of steps required to reach gait steady state? *Gait Posture* 32(1):29–33. [DOI 10.1016/j.gaitpost.2010.02.016](https://doi.org/10.1016/j.gaitpost.2010.02.016) | 15 (6 F), 24 y | PMC2891407 [V] |
| ANA17 | Anand M, Seipel J, Rietdyk S (2017) A modelling approach to the dynamics of gait initiation. *J R Soc Interface* 14:20170043. [DOI 10.1098/rsif.2017.0043](https://doi.org/10.1098/rsif.2017.0043). Its experimental benchmark is Muir, Rietdyk, Haddad (2014) *Gait Posture* 39:490 | Model + cited data | PMC5378148 [V]; cited values [S] |
| KWO23 | Kwon C-W, Yun S-H, Koo D-K, Kwon J-W (2023) Kinetic and kinematic analysis of gait termination: planned vs unplanned. *Appl Sci* 13(12):7323. [DOI 10.3390/app13127323](https://doi.org/10.3390/app13127323) | 20 (10 F), 168.9 cm, about 1.1 m/s | Tables [V] |
| TIL22 | Tillman M, Molino J, Zaferiou AM (2022) Frontal plane balance during pre-planned and late-cued 90 degree turns while walking. *J Biomech* 141:111206. [DOI 10.1016/j.jbiomech.2022.111206](https://doi.org/10.1016/j.jbiomech.2022.111206) | 10 young adults | PMC10722562 [V] |
| KHO23 | Khobkhun F, Thanakamchokchai J (2023) Biological sex-related differences in whole-body coordination during standing turns in healthy young adults. *Sci Rep*. [DOI 10.1038/s41598-023-49201-2](https://doi.org/10.1038/s41598-023-49201-2) | 50 (**25 F**); **standing** 180° turns at fast / moderate / slow speed; IMUs | PDF Table 2 [V] (column alignment repaired against the text's p-values) |
| HE18 | He C et al. (2018) Dynamic stability and spatiotemporal parameters during turning in healthy young adults. *BioMed Eng OnLine* 17:127. [DOI 10.1186/s12938-018-0558-5](https://doi.org/10.1186/s12938-018-0558-5) | 15 (9 F); 45° step turns and spin turns | PMC6151057 [V], qualitative only |
| VDI21 | van Dieën JH et al. (2021) Coordination of axial trunk rotations during gait in low back pain. A narrative review. *J Hum Kinet* 76:35–50. [DOI 10.2478/hukin-2020-0085](https://doi.org/10.2478/hukin-2020-0085) | Review | Read [V]; primary values it quotes are [S] |
| Others (abstract / snippet only) | Gard & Childress 1997 *Gait Posture* 5:233; Kerrigan et al. 2001 *Arch PMR* 82:217; Della Croce et al. 2001 *Gait Posture* 14:79; Lin, Gfoehler & Pandy 2014 *J Biomech* 47:1324 ([DOI](https://doi.org/10.1016/j.jbiomech.2014.02.002)); Hirasaki et al. 1999 *Exp Brain Res* 127:117 ([DOI](https://doi.org/10.1007/s002210050781)); Pozzo et al. 1990 *Exp Brain Res* 82:97 ([DOI](https://doi.org/10.1007/BF00230842)); Courtine & Schieppati 2003 *Eur J Neurosci* 18:177; Sreenivasa et al. 2008 *Exp Brain Res* 191:313 ([DOI](https://doi.org/10.1007/s00221-008-1525-3)); Hollands, Patla & Vickers 2002 *Exp Brain Res* 143:221 ([DOI](https://doi.org/10.1007/s00221-001-0983-7)); Frigo et al. 2003 *Clin Biomech* 18:419 ([DOI](https://doi.org/10.1016/S0268-0033(03)00028-7)); Romkes & Bracht-Schweizer 2017 *Gait Posture* 54:304; Jaeger & Vanitchatchavan 1992 *J Biomech* 25:1233; Bishop et al. 2004 *Gait Posture* 20:134 ([DOI](https://doi.org/10.1016/j.gaitpost.2003.07.004)); Cromwell et al. 2001 *JOSPT* 31:255 | — | [S] |

---

## 1. Pelvis in 3D

### 1a. Obliquity (list) and its timing

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Obliquity peak in **loading response (0–10 % GC)**, opposite (trailing) side lower | +4.17 ± 2.29 (left), +3.42 ± 2.41 (right) | ° | 1.20 m/s overground | 25 (21 M / 4 F) | MOL14 | [V] |
| Obliquity in midstance (10–30 %) | +0.69 ± 2.34 / +0.38 ± 2.19 | ° | same | same | MOL14 | [V] |
| Obliquity in **pre-swing (50–60 %)**, own side lower | −3.25 ± 2.63 / −4.12 ± 2.59 | ° | same | same | MOL14 | [V] |
| Obliquity max / time | 3.79 ± 1.29 at **26.8 ± 10.9 %** | °, % | **slow 0.71 m/s** | 20 (12 M / 8 F) | GIL11 | [V] |
| Obliquity min / time | −4.13 ± 1.31 at 65.4 ± 16.1 % | °, % | same | same | GIL11 | [V] |
| Obliquity ROM | 7.92 ± 2.56 | ° | same | same | GIL11 | [V] |
| Obliquity ROM by sex | F 9.4 ± 3.5 vs M 7.4 ± 3.4 (p = 0.0024) | ° | comfortable speed | 120 | SMI02 | [S] |
| Sex effect on frontal pelvic ROM | F much larger than M (p < 0.001, η² = 0.44). No sex × speed interaction (0.9–1.8 m/s F) | — | 3 walking Froude speeds | 48 (24 F) | BRU20 | [V] (statistics only) |
| Trunk-relative-to-pelvis obliquity ROM (≈ pelvic list seen from the trunk) | F 14.8 ± 4.6 vs M 11.6 ± 4.0 (p = 0.026) | ° | 1.2 m/s | 9 F / 11 M | CHU10 | [V] |
| Effect of pelvic list on trunk vertical motion | Lowers **mean** trunk height by 2–4 mm and lags it by about 10–15°. Excursion "virtually unaffected" | mm | freely selected speed | 3 | Gard & Childress 1997 | [S] |
| Contribution to CoM motion | Pelvic list (with hip adduction) dominates **medio-lateral** CoM motion. Little effect on vertical CoM | — | slow / normal / fast | 23 | Lin et al. 2014 | [S] |

The sign of the timing is consistent across sources: the swing or trailing side drops. This drop peaks within loading response at ≈1.2 m/s (MOL14) and later at slow speed (≈27 % at 0.71 m/s, GIL11). It mirrors at 50–65 %. Read across studies, the peak moves earlier as speed rises [D].

### 1b. Transverse rotation

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Pelvis rotation ROM vs speed | **11° at 0.40 m/s → 19° at 1.47 m/s** (+80 %) | ° | treadmill | 9 **F** | YANG | [V] |
| Pelvis peak timing (one direction / other), 0.40 m/s | 21.8 ± 6.0 % / 72.3 ± 5.2 %. Peaks shift significantly **earlier** with speed (faster-speed % values only in a figure) | % GC | treadmill | 9 F | YANG | [V] |
| Pelvis rotation max / min / ROM | +4.66 ± 1.18 at 36.1 % / −4.64 ± 1.28 at 66.9 % / 9.30 ± 2.28 | °, % | slow 0.71 m/s | 20 (12 M / 8 F) | GIL11 | [V] |
| Pelvis forward on the reference-leg side: max timing | **4 %** (≈ IC). Opposite maximum at 55 %. Zero crossings ≈ 42 % and ≈ 86 %. ROM 5.2° (surface-topography method, smaller than marker values) | %, ° | 1.39 m/s treadmill | 201 (2/3 F) | HUT23 | [V] |
| Textbook timing | Pelvis maximally forward on the reference side at IC, maximum counter-rotation at terminal stance (Perry & Burnfield 2010, as quoted by HUT23) | — | — | — | via HUT23 | [S] |
| Sex effect, transverse pelvic ROM | F > M (p < 0.001). Sex × speed interaction (difference larger in running) | — | 0.9–1.8 m/s walking | 48 | BRU20 | [V] |
| Pelvic rotation as a determinant | Reduces CoM vertical excursion by 2.5 ± 1.1 mm (≈12 % of the reduction) | mm | comfortable speed | 30 | Kerrigan 2001 | [S] |

### 1c. Tilt (sagittal) waves

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Pelvic tilt max / min / ROM | 20.46 ± 4.39 at **38.5 %** / 15.14 ± 4.87 at **57.2 %** / 5.32 ± 1.44 (Plug-in-Gait-type; + = anterior assumed) | °, % | 0.71 m/s | 20 | GIL11 | [V] |
| Two tilt waves per stride | Trunk tilt relative to the pelvis shows 2 cycles per stride. Posterior tilting starts at ≈10 % and ≈60 % (start of single support) | % | 1.2 m/s | 20 | CHU10 | [V] |
| Pelvis anteriorly tilted relative to trunk | ≈10° (trunk-pelvis mean −10.2 ± 5.5°). Women ≈5° more extended trunk (both frames, p ≤ 0.002) | ° | 1.2 m/s | 20 | CHU10 | [V] |
| Walking pelvic tilt vs speed | See `gait_joint_angles.md` (Novacheck) | | | | | |

### 1d. Vertical position of pelvis / hip joint centres

| Quantity | Value | Source | Tag |
|---|---|---|---|
| CoM vertical excursion 2.74 cm (0.7 m/s) → 4.83 cm (1.6 m/s); medio-lateral 6.99 → 3.85 cm | Orendurff 2004 (see `locomotion_turning.md` Q4) | [V] (earlier note) |
| Heel rise of the stance leg gives ≈2/3 of the reduction in CoM excursion versus a compass gait. Pelvic obliquity and stance knee flexion are "barely detectable" at the actual CoM maximum | Della Croce 2001 | [S] |
| Sagittal CoM motion is set mainly by hip flexion, stance knee flexion and ankle–foot interaction (plantarflexion, toe flexion, CoP travel) | Lin 2014 | [S] |
| No difference in non-dimensional vertical CoM displacement between sexes (p = 0.59) | BRU20 | [V] |
| **Separate left/right hip-centre height traces in double support** | not found in any accessed source (see §7) | — |

---

## 2. Spine / thorax and head

### 2a. Axial rotation and pelvis–thorax phase

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Thorax rotation ROM vs speed | **12° at 0.40 m/s → 6° at 1.47 m/s** (−50 %). L3 about constant | ° | treadmill | 9 F | YANG | [V] |
| Peak-timing cascade at 0.40 m/s | pelvis 21.8 / 72.3 % → L5 27.0 / 77.3 → L3 31.4 / 81.3 → L1 35.4 / 84.4 → thorax 36.3 / 85.4 % | % GC | treadmill | 9 F | YANG | [V] |
| Thorax–pelvis in-phase duration | 74.4 ± 7.3 % of GC (0.40 m/s) → 42.5 ± 14.1 % (1.47 m/s) | % GC | treadmill | 9 F | YANG | [V] |
| Thorax–pelvis relative phase | ≈ −20° at low speed → ≈ −140° at 1.5 m/s (Lamoth 2002a); controls −101 ± 39° at 1.08 m/s (Prins 2016) | ° | treadmill | — | via VDI21 | [S] |
| Shoulder-girdle vs pelvis peak phase difference | **149.2 ± 41.5°** (control), 157.6 ± 22.1° (1.2 kg per arm) | ° | 1.5 m/s | 10 | PON09 | [V] |
| Shoulder-girdle rotation amplitude | 8.1 ± 2.5° (control), 8.6 ± 1.9° (arms folded), 9.1 ± 3.4° (arm weights), all n.s. | ° | 1.5 m/s | 10 | PON09 | [V] |
| Trunk rotation ROM, global | 6.9 ± 2.9 (F 7.6 ± 3.8, M 6.3 ± 1.7) | ° | 1.2 m/s | 20 | CHU10 | [V] |
| Trunk rotation ROM relative to pelvis | 13.7 ± 4.9 (F 14.1 ± 4.7). Rotation(P) lags rotation(G) by ≈15 % GC | °, % | 1.2 m/s | 20 | CHU10 | [V] |
| Torso rotation ROM (Visual3D) | 12.43 ± 0.68 (SE) unloaded | ° | treadmill, preferred | 30 | YU26 | [V] |
| Sex effect, torso transverse ROM | F > M (p < 0.001), larger in running | — | 0.9–1.8 m/s walking | 48 | BRU20 | [V] |
| **Per-vertebra rotation in space** (time of max right / max left rotation; ROM) | Pelvis 55 % / 4 %; 5.2°. L3 77 / 27; 6.7°. L1 87 / 37; 7.8°. T12 92 / 43; 8.8°. T10 97 / 47; 11.8°. **T7 0 / 48; 14.6° (largest)**. T4 98 / 47; 7.4°. T1 97 / 45; 1.8°. C7 0 / 47; 1.3° | %, ° | 1.39 m/s treadmill | 201 | HUT23 Table 3 | [V] |
| Spine pattern | Rotation starts at the pelvis and climbs vertebra by vertebra. T11–T3 peak almost together at ≈46–48 %, roughly in anti-phase with the pelvis | — | same | same | HUT23 | [V] |

### 2b. Lateral bending and sagittal lean

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Trunk lateral bending ROM, global | 3.3 ± 1.4 (F 3.1 ± 1.3) | ° | 1.2 m/s | 20 | CHU10 | [V] |
| Timing of trunk lateral bend | Bends toward the contralateral side from ≈13 % (just after single support starts). Slows before opposite IC (≈50 %) | % | same | same | CHU10 | [V] |
| Trunk sagittal ROM, global | 4.0 ± 1.8 (F 3.9 ± 0.7). Mean F −3.1 ± 2.2 vs M +2.3 ± 2.4 (women more extended) | ° | same | same | CHU10 | [V] |
| Trunk sagittal timing | Bends forward just before IC and through double support | — | same | same | CHU10 | [V] |
| Torso bending / extension ROM | 9.87 ± 0.51 / 5.83 ± 0.24 (SE); different model from CHU10 | ° | treadmill | 30 | YU26 | [V] |
| Sex effect, torso frontal ROM | none (p = 0.49) | — | 0.9–1.8 m/s | 48 | BRU20 | [V] |
| Forward trunk inclination while walking, vs standing | ≈3.4°. Most upper-body segmental motions < 5° | ° | young females | 18 F | Frigo 2003 | [S] |

### 2c. Head

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Head yaw amplitude | **5.2 ± 1.1** (control), 5.1 ± 1.7 (arm weights), 6.0 ± 1.6 (arms folded) | ° | 1.5 m/s treadmill | 10 | PON09 | [V] |
| Head pitch strategy | Trunk pitch ≈ invariant with speed. Vertical head translation grows with speed. Head pitch compensates so the naso-occipital axis points at a fixed point **≈1 m ahead** (head fixation point), independent of speed. Most tuned and linear at 1.2–1.8 m/s; little head pitch below 1.2 m/s | — | treadmill 0.6–2.2 m/s | — | Hirasaki 1999 | [S] |
| Head oscillation dominant frequency | ≈1.4 Hz at 0.6 m/s → ≈2.5 Hz at 2.2 m/s (= step frequency) | Hz | same | — | Hirasaki 1999 | [S] |
| Head pitch bound | Max Frankfort-plane rotation ≤ 20° in all 4 tasks (incl. running and hopping in place). Angular velocity < 140°/s | ° | walking, WIP, run, hop | 10 | Pozzo 1990 | [S] |
| Sex | Women: more stable torso and head in the frontal plane; more attenuation of pelvis-to-head acceleration | — | preferred speed | 91 | BRU15 | [S] |
| Posture | Trunk flexed, neck extended, head flexed. Head and neck move opposite to the trunk | — | — | 8 | Cromwell 2001 | [S] |
| Cervico-thoracic rotation | C7 1.3°, T1 1.8° ROM: almost no axial rotation at the base of the neck | ° | 1.39 m/s | 201 | HUT23 | [V] |
| **Head vertical displacement (cm) vs speed** | not retrieved (Hirasaki 1999 and Cappozzo 1981 paywalled) | | | | | — |

---

## 3. Arm swing

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Shoulder flexion: mean / **peak flex** / ROM | 4.3 ± 3.3 / **16.7 ± 6.3** / 24.5 ± 8.5 | ° | overground 1.27 m/s | 36 (**23 F**) | KAH19 | [V] |
| Shoulder abduction: mean / peak / ROM | 6.4 ± 3.1 / 9.4 ± 3.3 / 5.8 ± 1.8 | ° | same | same | KAH19 | [V] |
| Elbow flexion: mean / **peak** / ROM | 11.9 ± 6.0 / **27.4 ± 7.9** / 28.1 ± 9.1 | ° | same | same | KAH19 | [V] |
| Forearm pronation mean / peak / ROM; wrist flexion mean / ROM | 17.4 / 24.2 / 12.9; −5.6 / 8.5 | ° | same | same | KAH19 | [V] |
| Shoulder sagittal ROM, natural swing | 25.3 ± 9.6 (R), 25.9 ± 10.3 (L) | ° | treadmill 1.2 m/s | 15 (8 M) | HIL19 | [V] |
| Same, arms held still | 6.5–7.7 | ° | same | same | HIL19 | [V] |
| Shoulder ROM vs speed | **27.1 ± 8.8 (1.0 m/s), 24.9 ± 8.4 (1.17, preferred), 28.4 ± 8.5 (1.5), 30.0 ± 9.9 (2.0)** | ° | treadmill | 20 **M** | KIM25 | [V] |
| Elbow ROM vs speed | 13.8 ± 5.1, 14.3 ± 6.7, 15.9 ± 6.9, 17.3 ± 7.8 (same speeds) | ° | same | same | KIM25 | [V] |
| Sex | Shoulder (arm swing) ROM F > M (p = 0.003) across speeds. Elbow ROM: sex n.s., speed-dependent | — | 0.9–1.8 m/s | 48 | BRU20 | [V] |
| Speed effect on timing | Speed changes the amplitude, **timing** and curve shape of shoulder and elbow curves, and arm–leg coordination (numbers not accessed) | — | 6 speeds | 20 | Romkes & Bracht-Schweizer 2017 | [S] |
| Phase vs legs | Arms' angular momentum is in opposite phase to the legs' (peak −1.1 ± 0.2 N·m·s). Peak shoulder torque 2.5 ± 0.6 N·m, elbow 2.4 ± 0.2 N·m (little active drive) | — | 1.25 m/s | 10 | COL09 | [V] |
| Frequency coupling | Arms at step frequency (2:1) at 0.3–0.7 m/s; 1:1 with stride from ≈0.8 m/s | m/s | treadmill | 7 | Wagenaar & van Emmerik 2000 | [S] |
| Cost of no swing | Arms held +12 %, bound +7 %, anti-phase +26 % metabolic | % | 1.25 m/s | 10 | COL09 | [V] |

**Load in one or both hands.**

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| Shoulder flexion ROM, baseline → **left hand 10 % BM** → both hands 10 % BM | **Left (loaded): 19.68 → 5.51 → 5.11**. **Right (free): 21.26 → 13.46 → 5.62** | ° (EMM ± SE ≈ 0.4–2.5) | treadmill, preferred speed | 30 (M + F) | YU26 | [V] |
| Torso rotation / bending / extension ROM, same conditions | 12.43 → 8.62 → 7.87 / 9.87 → 9.52 → 10.42 / 5.83 → 5.39 → 5.92 | ° | same | same | YU26 | [V] |
| Interpretation (author) | Both arms are coupled, so the **free arm also reduces** its swing. No contralateral compensation unless instructed | — | — | — | YU26 | [V] |
| 1.2 kg on each upper arm (at the elbow), walking | No significant change in shoulder-girdle rotation (9.1 vs 8.1°), head yaw (5.1 vs 5.2°) or pelvis–shoulder phase (157.6 vs 149.2°) | ° | 1.5 m/s | 10 | PON09 | [V] |
| Dumbbell 10 % and 20 % BW in one hand | Trunk lateral bend grows with load; narrower stride width; ML GRF asymmetry | — | — | 19 | Zhang et al. 2010 (in `locomotion_turning.md`) | [S] |

---

## 4. Gait initiation and termination

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| APA duration (CoP shift onset → heel-off) | 0.763 ± 0.06 / 0.765 ± 0.05 / 0.784 ± 0.06 (stance 15 / 30 / 45 cm) | s | self-paced, preferred speed | 14 (11 F) | HON16 | [V] |
| Step execution duration (heel-off → foot contact) | 0.635 ± 0.07 / 0.629 ± 0.06 / 0.581 ± 0.07 | s | same | same | HON16 | [V] |
| CoM velocity at heel-off / at first foot contact | 0.12 ± 0.03 / **0.81 ± 0.14** (15 cm stance) | m/s | same | same | HON16 | [V] |
| Medio-lateral APA duration | 271 ± 61 | ms | unperturbed | 11 F | MIL14 | [V] |
| Lateral APA amplitude | 7.0 ± 2.1 | cm | same | same | MIL14 | [V] |
| ML CoM velocity at step onset | 17.8 ± 3.4 | cm/s | same | same | MIL14 | [V] |
| **First step length / duration / width** | **79.1 ± 12.0 cm / 570 ± 66 ms** / −5.8 ± 3.5 cm | — | same | same | MIL14 | [V] |
| APA direction | CoP goes **backward and toward the swing foot**, then quickly toward the stance foot. CoM goes forward and toward the stance foot | — | — | — | Yiou 2017 review; Halliday 1998 (cited) | [S] |
| CoP backward shift driver | Soleus inhibition plus tibialis anterior activation (Crenna & Frigo 1991, cited) | — | — | — | via PMC7862204 | [S] |
| CoM–CoP offset at the first step | ≈100 mm (≈40 % of total displacement at first touchdown). Velocity before the step ≈0.3 m/s (≈50 % of step-1 mean) | mm, m/s | model inputs from experiments | — | ANA17 | [V] |
| Steps to steady state | **3** (Muir 2014 young adults, as cited). Model with APAs: 4 | steps | — | — | ANA17 | [S] |
| Steps / distance to steady state | **4.66 ± 1.58 steps / 3.16 ± 0.91 m** (own shoes); 5.20 ± 3.0 / 3.31 ± 0.98 (barefoot); 3.5 ± 2.0 / 2.28 ± 0.80 (with orthoses) | steps, m | wearable sensors | 15 (6 F) | NAJ10 | [V] |
| Steady CoM velocity reached by the end of step 1 | (known) | — | — | 5 | Brenière & Do 1986 | [V] (earlier note) |
| Jian et al. 1993: steady state at 2 steps | 2 | steps | — | — | via 2019 J Hum Kinet | [S] |
| **Planned stop**: time / stopping-step length | **0.86 ± 0.10 s / 0.59 ± 0.05 m** (stride before 1.25 m) | s, m | 1.11 m/s | 20 (10 F) | KWO23 | [V] |
| Unplanned stop: time / step length | 0.58 ± 0.14 s / 0.66 ± 0.07 m | s, m | 1.14 m/s | same | KWO23 | [V] |
| Peak AP braking GRF, planned / unplanned | 0.21 ± 0.05 / 0.34 ± 0.08 | N/kg | same | same | KWO23 | [V] |
| Hip ROM in the terminal stopping phase, planned / unplanned | 23.30 ± 3.33 / 10.07 ± 3.97 | ° | same | same | KWO23 | [V] |
| Stop mechanisms | Less push-off on the last trailing step, more braking on the leading foot | — | — | — | Jaeger & Vanitchatchavan 1992 | [S] |
| Cadence and the stop decision | At higher cadence the stop decision must come earlier in stance to stop on the next step | — | — | — | Bishop 2004 | [S] |

---

## 5. Turning while walking

| Quantity | Value | Units | Conditions | n / sex | Source | Tag |
|---|---|---|---|---|---|---|
| 90° turn duration / footfalls | Pre-planned **1.71 (1.63–1.82) s / 4 (4–4)**; late-cued 1.40 (1.18–1.70) s / 3 (3–4) (median, IQR) | s, steps | walking | 10 | TIL22 | [V] |
| Strategy share, 90° | **Step turns** 50 % (pre-planned), 73 % (late-cued) | % | same | same | TIL22 | [V] |
| Pelvis rotation onset after a late cue | 0.52 (0.14) | s | same | same | TIL22 | [V] |
| Late-cued turns begin with frontal-plane trunk roll; pre-planned ones begin with foot placement | — | — | — | — | Patla 1999 (via TIL22) | [S] |
| Step-turn share, 60° turns | > 80 % of trials (healthy young) | % | — | — | Patla et al., via HE18 | [S] |
| Spin vs step, 45° | Spin turn: longer step and stride, much narrower stride width. Step turn: slower approach and turn. Stance and single-support time longer in turns than straight | — | 45° | 15 (9 F) | HE18 | [V] |
| Head anticipation (time) | Head yaw leads body yaw by **≈200 ms**. Head turns further than the heading change. Inner-leg stride shortens. Feet pivot inward at heel strike. Trunk rolls and the CoM shifts inward | ms | curved path | — | Courtine & Schieppati 2003 | [S] |
| Head anticipation (time, review range) | Head starts 0.2–0.6 s before the trunk. Maximum head–walking-direction offset 20–40° | s, ° | — | — | secondary review | [S] |
| Head anticipation (distance) | Head starts turning ≈**1.1 m before** the turn point for 45–135° turns (constant distance, not constant time). Head–trunk yaw difference grows with turn angle. Speed falls as turn angle rises | m | 45 / 90 / 135 / 180° | — | Sreenivasa 2008 | [S] |
| Head lead angle / roll | Head yaw leads the path by up to 25°; head roll up to 8° into the turn | ° | 50–200 cm radius | 5 | Imai 2001 (earlier note) | [S] |
| Gaze | A saccade to the new path end-point; head reorientation starts on average **at the same time** as the saccade. Head aligned with the travel direction before and after the transition stride | — | cued turns | — | Hollands 2002 | [S] |
| **Standing 180° turn onset latencies (after cue), F median** | Fast: head 0.323, thorax 0.340, pelvis 0.393, leading foot 0.514, trailing foot 0.705 s. Moderate: head 0.415, thorax 0.433, pelvis 0.520, leading foot 0.580 s | s | on the spot, IMUs | 25 F | KHO23 | [V] |
| Standing turn: peak head yaw velocity / head-on-pelvis | F fast 293 °/s, 22.0°; moderate 229.5 °/s, 16.9°; steps 2.5–3 | °/s, ° | same | same | KHO23 | [V] |
| Frequency of turning | Up to 50 % of daily steps are turning steps (Glaister 2007, as cited) | % | — | — | via TIL22 | [S] |

---

## 6. How to use in the generator

### 6a. Sourced values (use as-is or interpolate)

- **Pelvic obliquity (list).**
  - The swing or trailing side drops.
  - ≈ +4° (opposite side lower) peaking inside 0–10 % at 1.2 m/s, ≈ 0 at midstance, ≈ −4° at 50–60 % (MOL14).
  - At 0.7 m/s the peak is broader and later (≈ +3.8° at 27 %, −4.1° at 65 %, GIL11).
  - Women ≈ +2–3° larger ROM than men (SMI02, CHU10, BRU20). Use ±4.5–5° for this character.
- **Pelvic rotation.**
  - Forward on the side of the leading leg at IC (≈4 %), crossing zero at ≈42 % and ≈86 % (HUT23 timing).
  - ROM for women grows from 11° (0.4 m/s) to 19° (1.47 m/s) (YANG).
  - Marker-based adult values at slow speed are ≈9° (GIL11).
- **Pelvic tilt.** 2 waves per stride, ROM ≈5° (GIL11). Means from `gait_joint_angles.md`.
- **Thorax.**
  - Axial ROM (in space) for women falls from 12° (0.4 m/s) to 6° (1.47 m/s) (YANG). ≈7° at 1.2 m/s (CHU10); ≈8° shoulder-girdle at 1.5 m/s (PON09).
  - Pelvis–thorax phase: in-phase fraction 74 % → 43 % (YANG); ≈150° phase at 1.5 m/s (PON09).
  - Lateral bend ROM ≈3° in space, toward the contralateral side from ≈13 % (CHU10).
  - Sagittal ROM ≈4°, flexing into double support (CHU10).
- **Spine distribution (3 segments).**
  - Use the HUT23 pattern: amplitude peaks at mid-thoracic (T7–T8 ≈14.5° ROM in space), lumbar ≈6–8°, upper thoracic (T1–T4) 2–7°, base of neck ≈1–2°.
  - Each segment's peak lags the pelvis cranially (pelvis 4 % → L3 27 % → L1 37 % → T12 43 % → T7 48 %).
- **Head.**
  - Yaw ≈5° amplitude (PON09).
  - Pitch: point the naso-occipital axis at a point ≈1 m ahead (Hirasaki).
  - Keep the head on the travel direction in straight walking (Imai).
- **Arms (KAH19, mixed-sex, 64 % F, 1.27 m/s).**
  - Shoulder flexion mean +4°, peak flexion +17°, ROM 24.5°. Abduction ≈6–9°.
  - Elbow mean 12°, peak 27°, ROM 28°.
  - Shoulder ROM vs speed (male treadmill, KIM25): 25° at 1.17 m/s → 30° at 2.0 m/s. Women swing more (BRU20).
  - Arm swing is anti-phase to the ipsilateral leg (COL09). 2:1 frequency only below ≈0.7 m/s.
- **Start.**
  - APA: CoP back and toward the swing foot, then toward the stance foot; 0.27 s (ML APA, MIL14) to 0.76 s (onset → heel-off, HON16) depending on definition.
  - First step: 0.57–0.63 s, ≈0.79 m (MIL14, HON16); CoM ≈0.8 m/s at first contact (HON16).
  - CoM velocity is near steady by the end of step 1 (Brenière & Do), but step parameters settle over ≈3–5 steps / ≈3 m (ANA17, NAJ10).
- **Stop (≈1.1 m/s).** A planned stop takes ≈0.86 s, with a stopping step ≈0.59 m (shorter than steady), peak braking ≈0.21 N/kg (KWO23). An unplanned stop is shorter (0.58 s) with a longer last step and more braking.
- **Turn.**
  - 90° walking turn ≈1.7 s / 4 footfalls when planned, ≈1.4 s / 3 when late.
  - Step turns are the majority (50–73 %); pelvis rotation starts ≈0.5 s after a late cue (TIL22).
  - Order: head (≈200 ms ahead; or ≈1.1 m before the turn point) → thorax → pelvis → feet.
  - Standing-turn latencies in women: head → thorax +17–18 ms → pelvis +70–105 ms → leading foot +165–190 ms (KHO23).

### 6b. My derivations [D] (verify visually)

1. **Trailing-hip drop in double support.**
   - Hip joint centres are fixed in the pelvis frame, so Δh = w · sin(θ_obl), where w is the rig's inter-hip-centre distance.
   - For a 175 cm woman, w ≈ 0.17–0.18 m. [R] This comes from a Harrington 2007-type regression, ML HJC ≈ 0.33 × inter-ASIS width + 7 mm, with inter-ASIS ≈ 0.24 m. Prefer the rig's own value.
   - With θ rising from ≈0° at IC to ≈ +4° (MOL14) or ≈ +5° (female ROM 9.4°/2) by opposite toe-off, the **trailing hip is ≈0 cm below the leading hip at heel strike and ≈1.2–1.5 cm below at the end of double support**.
   - Gard & Childress: list lowers mean trunk height by only 2–4 mm and leaves the excursion almost unchanged. So the 4.8 cm CoM bob at 1.6 m/s must come from leg geometry: trailing heel rise and knee flexion, leading-leg knee and ankle.
   - If the solver needs more than ≈1.5 cm hip-height difference to keep both feet planted, fix the stride geometry: trailing heel rise and knee flexion, leading knee. Do not add more list. Pelvic rotation reduces the excursion by only ≈2.5 mm (Kerrigan); heel rise is the main reducer (Della Croce).
2. **Obliquity vs speed.** No within-study adult data across 0.7–2.0 m/s. Keep amplitude about constant (±4–5°), and move the peak from ≈27 % (0.7 m/s) toward ≈8–10 % (≥1.2 m/s). This is a cross-study read of GIL11 vs MOL14. For 2.0 m/s, extrapolating the trend, keep the peak near opposite toe-off.
3. **Pelvis and thorax yaw vs speed for women** (linear fit through YANG, 0.40 → 1.47 m/s):
   - Pelvis ROM ≈ 11 + 7.5·(v − 0.4)° → ≈15° at 1.0, ≈19° at 1.47, ≈23° at 2.0 m/s. The 2.0 m/s value is extrapolated; cap it around 20°.
   - Thorax ROM ≈ 12 − 5.6·(v − 0.4)° → floor at ≈5–6° for v ≥ 1.4.
   - YANG's marker set gives larger pelvis values than Plug-in-Gait (GIL11 9.3° at 0.71 m/s). A middle path is ≈10° at 0.7, ≈14° at 1.4, ≈17° at 2.0 m/s.
4. **Spine split for 3 segments.**
   - Express segment rotations in space, relative to the mid-thoracic (T7–T10) amplitude: lumbar ≈0.5×, lower thoracic ≈1.0×, upper thoracic ≈0.5×. HUT23 ROMs: L1–L3 6.7–7.8°, T7–T10 11.8–14.6°, T4 7.4°. Use the phase lags in 6a.
   - Then scale so the top (thorax) segment matches the marker-based thorax ROM: ≈6–8° at ≥1.2 m/s (YANG, CHU10, PON09). HUT23 surface topography reads the shoulder level lower than markers on the sternum or T1 do.
   - The thorax ends up ≈150° out of phase with the pelvis at ≥1.4 m/s (PON09) and ≈25° at slow speed (van Emmerik 1996).
   - Local joint rotations are the differences between consecutive segments. Check the total against the ≈14° trunk-vs-pelvis ROM in CHU10.
5. **Head pitch.**
   - θ_pitch(t) ≈ −atan(Δz_head(t) / 1.0 m), where Δz_head is the head's vertical offset from its mean.
   - Assumption (not sourced): the head follows CoM-like motion of ±2.4 cm at 1.6 m/s. That gives ≈ ±1.4° compensatory pitch.
   - Below 1.2 m/s apply little or no pitch compensation (Hirasaki).
   - Head yaw relative to the thorax ≈ −(thorax yaw) so the head stays on course, leaving ≈5° residual.
6. **Arm targets.**
   - Shoulder flexion(t) ≈ 4° + (ROM/2)·sin(phase opposite to the ipsilateral leg).
   - ROM ≈ 24.5° at 1.27 m/s, plus ≈6°/(m/s) (slope from KIM25, men); add ≈2–4° for a woman (BRU20, sign only).
   - Elbow ≈ 12° + 10°·(same phase), i.e. ≈20° ROM, flexing most at forward swing. KAH19 gives ROM 28° overground; KIM25 gives 14–17° (treadmill, men).
   - Exact peak timing is not sourced. Put max shoulder extension near ipsilateral IC and max flexion near contralateral IC, with a small lag. [R]
7. **Bat and bottle (≈1.4–1.5 % of body mass each).**
   - Measured anchors: 10 % BM in one hand cuts loaded-side shoulder ROM by 72 % and the free arm's by 37 % (YU26). 1.2 kg per arm at the elbow changes nothing significant (PON09).
   - Interpolating to ≈1 kg (sign and order of magnitude only): reduce bottle-side swing by ≈10–20 % and bat-side swing by ≈20–40%. The bat's long lever adds moment of inertia. These percentages are art-directed guesses.
   - Do **not** increase free-arm swing to compensate (YU26).
   - Add ≤1–2° torso lateral lean only if the loads are unequal.
8. **Start sequence.**
   - (a) 0.3–0.6 s APA: pelvis and CoM shift toward the stance foot, slight forward lean begins; CoP (not visible) back and toward the swing side.
   - (b) First step ≈0.6 s, ≈0.42–0.45 × stature (0.74–0.79 m; ANA17, MIL14), with the CoM at ≈0.8 m/s at contact.
   - (c) Reach target speed on step 1–2.
   - (d) Ramp arm and pelvis amplitudes to steady values over 3–4 steps (no source for the arm ramp).
9. **Stop sequence.** Make the last step ≈5–10 % shorter than steady (0.59 vs ≈0.62 m), then a braking contact, then bring the trailing foot alongside, over ≈0.9 s total. For an abrupt stop use ≈0.6 s.
10. **Turn sequence.**
    - Trigger head yaw ≈1.1 m (≈0.2–0.6 s) before the turn point, leading by up to 20–25°.
    - Thorax follows ≈20 ms later, pelvis ≈70–100 ms after the head; feet last. These offsets come from standing turns (KHO23).
    - Default to a step turn for ≥60° turns. Use a spin turn when the inside foot is the planted forward foot (Hase & Stein).
    - Budget 3–4 footfalls and ≈1.4–1.7 s for a 90° walking turn (TIL22).

---

## 7. Gaps

- **No measured left/right hip-joint-centre height traces** in double support. The trailing-hip value (§6b-1) is derived from obliquity and an assumed hip spacing. Lin 2014, Della Croce 2001, Gard & Childress 1997/2001 and Kerrigan 2001 were read only as abstracts or snippets.
- **Obliquity vs speed** within one adult study across 0.7–2.0 m/s was not found. No obliquity data at 1.6–2.0 m/s. Bruening 2015/2020 means are only in figures and appendices (not read).
- **Thorax vs speed above 1.5 m/s**, Bruijn 2008 amplitudes and van Emmerik & Wagenaar 1996 numbers beyond the phase were not accessed. Thorax lateral-bend vs speed is missing (only 1.2 m/s, CHU10).
- **Head vertical displacement (cm) and head pitch (°) in walking**: missing (Hirasaki 1999, Cappozzo 1981 and Pozzo 1990 full texts are paywalled).
- **Arm-swing peak timing** (% GC) and speed-dependent curves for women: Romkes & Bracht-Schweizer 2017, Murray et al. 1967/1970 and Kuhtz-Buschbeck 2008 were not accessed. KIM25 is men only.
- **Light (≈1 kg) or long hand-held objects**: no study. Only 10 % BM loads (YU26, a thesis) and 1.2 kg elbow weights (PON09).
- **Gait initiation**: no verified magnitude of the posterior CoP shift (Halliday 1998, Caderby 2014 and the JoVE protocol were not accessible). Trunk lean during initiation is not quantified.
- **Termination**: penultimate vs final step lengths and trunk pitch during stopping are not reported (KWO23 gives a single stopping-step length).
- **Walking-turn segment latencies (ms)**: not accessed in full text for Hase & Stein 1999, Patla 1999, Hollands 2002, Courtine & Schieppati 2003 or Sreenivasa 2008. Only standing-turn latencies (KHO23) and 90° turn durations (TIL22) are [V].
- **Measurement-method spread**: pelvis rotation ROM ranges from 5.2° (surface topography, HUT23) to 19° (rigs, YANG) at similar speeds. Use the timing from HUT23 and amplitudes from marker studies.
