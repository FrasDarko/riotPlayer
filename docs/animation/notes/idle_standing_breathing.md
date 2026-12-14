# Idle standing: postural sway, weight shifting and breathing (175 cm athletic female)

Reliability tags:
- **[V]**: read in the source during this session (full text, or the abstract where it says "abstract").
- **[S]**: from a search snippet or a secondary source.
- **[R]**: recalled and not verified in this session.
- **[C]**: computed here from public, peer-reviewed data or from [V] numbers. The method is stated with each one.
- **[D]**: a derivation or design choice for the generator. It is not a measurement.

Conventions: AP = anterior-posterior, ML = medio-lateral, COP = centre of pressure, COM = centre of mass, BW = body weight, RMS = root mean square about the mean, fR = respiratory frequency, VT = tidal volume, Ti/Ttot = inspiratory duty cycle.

---

## 1. Quiet standing sway (young adults, eyes open, feet apart)

### 1a. Mechanisms (inverted pendulum, ankle in AP, hip load/unload in ML)
- **Side-by-side stance:** AP balance is "totally under ankle (plantar/dorsiflexor) control" and ML balance is "under hip (abductor/adductor) control". The straight line joining the COPs under the two feet is the load/unload line, which the hip mechanism controls. Two force plates were used [V abstract]. Source: Winter DA, Prince F, Frank JS, Powell C, Zabjek KF (1996), *J Neurophysiol* 75:2334–2343, [doi:10.1152/jn.1996.75.6.2334](https://doi.org/10.1152/jn.1996.75.6.2334).
- **Same picture in the 1995 review:** the ankle strategy acts in AP only, and the hip load/unload strategy by the abductors and adductors is "the totally dominant defence" in ML [S, abstract via search]. Source: Winter DA (1995), "Human balance and posture control during standing and walking", *Gait Posture* 3:193–214 (DOI 10.1016/0966-6362(96)82849-9 [R]).
- **Stiffness control** (n = 10 adults, 2-min trials, eyes open; stance widths of 50%, 100% and 150% of hip width) [V abstract]:
  - COP oscillates in phase with COM, within 6 ms; on average COP lags COM by 4 ms.
  - The COP−COM error is a severely underdamped, almost undamped "tuned" oscillation.
  - Sway falls as stance widens: sway ∝ Ke^−0.55.
  - There was no eyes-open vs eyes-closed difference at 100% width.

  Source: Winter DA, Patla AE, Prince F, Ishac M, Gielo-Perczak K (1998), *J Neurophysiol* 80:1211–1221, [doi:10.1152/jn.1998.80.3.1211](https://doi.org/10.1152/jn.1998.80.3.1211).
- **The body is not one rigid pendulum:**
  - Knee and hip angle variance did not differ from ankle angle variance (3 min of stance). The first PCA component shows thigh and HAT moving with the shank "with a somewhat larger amplitude"; the second shows HAT counter-moving relative to the ankle [V abstract]. Source: Pinter IJ et al. (2008), *J Neurophysiol* 100:3197–3208, [doi:10.1152/jn.01312.2007](https://doi.org/10.1152/jn.01312.2007).
  - Trunk and leg angles move **in phase below ~1 Hz and in anti-phase above ~1 Hz**. Both modes are always present (eyes closed, fixed or foam surface) [V abstract]. Source: Creath R et al. (2005), *Neurosci Lett* 377:75–80, [doi:10.1016/j.neulet.2004.11.071](https://doi.org/10.1016/j.neulet.2004.11.071).
  - Segment COM RMS displacements scale with the segment's height above the ankle and are time-locked to whole-body COM. Knee motion compensates (n = 11, 120 s, eyes open) [V abstract]. Source: Gage WH, Winter DA, Frank JS, Adkin AL (2004), *Gait Posture* 19:124–132, [doi:10.1016/S0966-6362(03)00037-7](https://doi.org/10.1016/S0966-6362(03)00037-7).
- **Inverted-pendulum filter from COP to COM:**
  - COGv/COP = ω0²/(ω² + ω0²), with h = 0.56H − 0.039H (COM height above the ankle) and I = m(0.0533H² + h²).
  - For 70 kg and 1.70 m, ω0 ≈ 3 rad/s, which acts like a low-pass filter at 0.4–0.5 Hz [V].
  - Source: Duarte M, Freitas SMSF, Zatsiorsky V (2011), "Control of equilibrium in humans: sway over sway", in Danion & Latash (eds) *Motor Control*, OUP, pp. 219–242. Review chapter, [PDF](https://bmclab.pesquisa.ufabc.edu.br/pubs/pmcvii.pdf).

### 1b. Amplitudes and frequencies
**Primary numbers [C]**, computed in this session from the public data set of Santos & Duarte (2016), *PeerJ* 4:e2648, [doi:10.7717/peerj.2648](https://doi.org/10.7717/peerj.2648); data at PhysioNet "hbedb", [doi:10.13026/C2WW2W](https://doi.org/10.13026/C2WW2W).
- **Protocol** [V]: 60 s standing still, firm surface, eyes open, arms along the body. Feet at 20° with heels ~10 cm apart, so a narrower stance than shoulder width. 100 Hz sampling; COPx is AP.
- **Selection:** age ≤ 40, no disability, no falls in the past 12 months.
  - 36 women: 26 y, 163 cm (150–190), 59 kg, 108 trials.
  - 23 men: 26 y, 176 cm, 68 kg, 69 trials.
- **Processing:**
  - COP low-passed at 10 Hz (2nd-order Butterworth run forward and backward).
  - RMS taken about the mean; range = max − min.
  - Welch PSD on 20.5-s Hann windows (0–5 Hz).
  - COM estimated with the inverted-pendulum filter above.
  - The 3 trials were averaged per subject; values below are means ± SD across subjects (medians are close).

| Measure (60 s) | Women AP | Women ML | Men AP | Men ML |
|---|---|---|---|---|
| COP RMS (mm) | 4.3 ± 1.5 | 2.7 ± 0.9 | 4.9 ± 1.5 | 3.3 ± 1.1 |
| COP range (mm) | 21.7 ± 5.9 | 14.2 ± 4.7 | 25.3 ± 7.6 | 18.1 ± 6.2 |
| COP mean speed (mm/s) | 5.7 ± 1.4 | 4.1 ± 1.5 | 7.1 ± 2.4 | 5.3 ± 2.2 |
| **COM RMS (mm)** | **4.0 ± 1.5** | **2.4 ± 0.9** | 4.5 ± 1.5 | 2.9 ± 1.0 |
| COM range (mm) | 17.4 ± 5.4 | 10.6 ± 3.8 | 20.0 ± 6.4 | 13.6 ± 4.7 |
| COP median freq F50 (Hz) | 0.20 ± 0.07 | 0.28 ± 0.10 | 0.21 ± 0.08 | 0.24 ± 0.08 |
| COP mean freq (Hz) | 0.32 ± 0.09 | 0.37 ± 0.10 | 0.32 ± 0.09 | 0.34 ± 0.10 |
| COP F80 (Hz) | 0.47 ± 0.17 | 0.56 ± 0.19 | 0.49 ± 0.17 | 0.49 ± 0.17 |
| COP peak freq (Hz) | 0.08 | 0.15 | 0.10 | 0.13 |
| Pendulum ω0 (rad/s) | 3.11 | | 2.99 | |

- **Tall women** (≥ 168 cm, n = 5, 168–190 cm) [C]: COP RMS AP 5.1 mm and ML 3.1 mm; COM RMS AP 4.7 mm and ML 2.8 mm. This is the best match to the 175 cm character.
- **Other primary papers:**
  - Prieto et al. (1996): 20 young adults (21–35 y) vs 20 elderly, eyes open and closed. Mean COP velocity was the only measure that separated age groups in both eye conditions [V abstract]. Their table values could not be opened (IEEE paywall). Source: *IEEE TBME* 43:956–966, [doi:10.1109/10.532130](https://doi.org/10.1109/10.532130).
  - Collins & De Luca (1993): 25 young adults; COP behaves like fractional Brownian motion with a short-term mechanism (read as open loop) and a long-term one (closed loop) [V abstract]. The crossover is at Δt ≈ 1 s and ⟨Δr²⟩ ≈ 16 mm² [S]. Short-term scaling is persistent (H > 0.5) and long-term anti-persistent (H < 0.5) [R]. Source: *Exp Brain Res* 95:308–318, [doi:10.1007/BF00229788](https://doi.org/10.1007/BF00229788).
  - Natural standing scales fractally from about 10 s to 10 min: Hurst H = 0.35 ± 0.06 (range 0.25–0.50; 10 subjects, 28 y, 1.79 m, 30-min trials). Amplitude shrinks ×2.2 for each tenfold shorter time window [V]. Source: Duarte M, Zatsiorsky VM (2000), *Neurosci Lett* 283:173–176, [doi:10.1016/S0304-3940(00)00960-5](https://doi.org/10.1016/S0304-3940(00)00960-5).
  - Below 0.1 Hz, COP and the COM gravity line are similar [V, same paper citing Winter 1995].
- **Areas as a share of the base of support** [V, Duarte, Freitas & Zatsiorsky 2011, Fig. 10.1]: limits of stability 45%; COP area in 30 min of unconstrained standing 10%; COP area in 40 s of standing still 0.5%.
- **Sex and anthropometry:**
  - Height, weight, maximum foot width, base-of-support area and foot opening angle bias most stabilometric parameters; only 11 of 55 are free of them (n = 50 young adults, eyes open and closed) [V abstract]. Source: Chiari L, Rocchi L, Cappello A (2002), *Clin Biomech* 17:666–677, [doi:10.1016/S0268-0033(02)00107-9](https://doi.org/10.1016/S0268-0033(02)00107-9).
  - Females often sway less, but the difference disappears after normalising by height or weight [S, Sci Rep 2022 snippet]. The [C] table agrees: women sway about 12% less in AP and 18% less in ML, and the tall-woman subset reaches male values.

## 2. Prolonged unconstrained standing: shifts, fidgets, drifts and weight transfer

- **Duarte & Zatsiorsky (1999)**: 10 young healthy subjects, more than 30 min on one 40 × 90 cm plate, allowed to chat [V abstract and chapter]. Source: *Motor Control* 3:12–27, [doi:10.1123/mcj.3.1.12](https://doi.org/10.1123/mcj.3.1.12).

  | Pattern | AP | ML |
  |---|---|---|
  | Shift interval | 316 ± 292 s | 199 ± 148 s |
  | Shift amplitude | 17 ± 15 mm | 22 ± 38 mm |
  | Fidget interval | 59 ± 15 s | 49 ± 16 s |
  | Drift-to-drift interval | 319 ± 173 s | 529 ± 333 s |

  - **Definitions:** a shift is a step-like move of the mean COP; a fidget is a fast, large excursion that returns to the same spot; a drift is a slow trend.
  - **Detection criteria, not measured durations** [V]:
    - shift ≥ 2 SD, width ≤ 5 s, 15-s base window;
    - fidget ≥ 3 SD, full width at half maximum ≤ 4 s, 60-s base window;
    - drift ≥ 1 SD, ≥ 60 s.
  - Fidgeting was most common, then shifting, then drifting. "On average, one postural change was produced every 20 s" in AP or ML [V chapter].
  - Summing the abstract's interval rates gives about 3.0 events/min when AP and ML are counted separately [C].
- **Duarte, Harvey & Zatsiorsky (2000)**: 31-min trials (n = 5: 21 y, 1.81 m; n = 6: 28 y, 1.65 m). Source: *Ergonomics* 43:1824–1839, [doi:10.1080/00140130050174491](https://doi.org/10.1080/00140130050174491).
  - Just under **2 COP patterns/min**, varying less than 15% with load, vision, surface or shoes, and with no trend over 30 min [V].
  - Shifts were 2–3× rarer than fidgets, and drifts about 6× rarer [V].
  - 30-min COP SD, normal vision and no load: AP ≈ 20 ± 8 mm, ML ≈ 14 ± 3 mm. Mean frequency is 0.26–0.29 Hz in AP and 0.31–0.34 Hz in ML [V; the column pairing was inferred from the PDF text layout]. That is about 4–5× the 60-s quiet-standing RMS in §1b.
  - Video study cited there (Zhang et al. 1991, 120 min): about 0.8 postural changes/min in the first 15 min, rising to about 1.3/min by the end [V, secondary citation].
- **Freitas et al. (2005)**: 14 adults, 28 ± 7 y, 1.65 m; 30 min. Source: *Gait Posture* 22:322–330, [doi:10.1016/j.gaitpost.2004.11.001](https://doi.org/10.1016/j.gaitpost.2004.11.001).
  - Median 65 COP patterns (IQR 57–76), i.e. **2.2 postural changes/min** [V].
  - After the 30 min, quiet-standing COP RMS was **43% higher in AP**, attributed to fatigue [V].
  - Young adults showed about 6 "multiregion" COP centres in 30 min vs about 1 for the elderly [V chapter].
  - "Shifts in the ML direction are typically a reflection of unloading–loading the body weight from one leg to the other" [V].
- **Prado, Dinato & Duarte (2011)**: one force plate per foot, 30 min watching TV; 19 young adults, 25 ± 4 y, 1.70 m, 69 kg. Source: *Gait Posture* 33:93–97, [doi:10.1016/j.gaitpost.2010.10.003](https://doi.org/10.1016/j.gaitpost.2010.10.003).
  - Weight-transfer index: FzRL = ½(FzR − FzL)/(FzR + FzL), so ±0.5 means all weight on one leg.
  - Transfers > 0.5 were detected with a CUSUM algorithm; small transfers were 0.1–0.5.
  - The young made **4× more large transfers** than the elderly. The counts appear only in a figure and were not extracted.
  - Base-of-support width during unconstrained standing was 37 ± 4 cm (young). Limits of stability were 31 cm (IQR 30–34) in ML and 11 cm (9–12) in AP [V].
  - Neither group made any weight transfer in 60-s quiet standing [V chapter].

## 3. Asymmetric relaxed standing (contrapposto)

- **Load share (best data found):** Prado-Rico JM, Duarte M (2019), *Motor Control* 23:553–565, [doi:10.1123/mc.2018-0081](https://doi.org/10.1123/mc.2018-0081). Subjects: 23 women (25 ± 9 y, 163 ± 5 cm, 61 kg) and 18 men (179 cm). Each foot stood on its own plate; relaxed standing lasted 16 min while watching video or reading.
  - Weight-distribution asymmetry: WDA = (FzR − FzL)/(FzR + FzL). A WDA of 0.1 means 55/45, 0.5 means 75/25 and 0.8 means 90/10 [V].
  - **Quiet standing**: mean |WDA| was 0.05 ± 0.04 for women and 0.04 ± 0.02 for men [V]. WDA stayed within ±0.1 for 84% of the time [V thesis, Prado Rico 2015, [PDF](https://bmclab.pesquisa.ufabc.edu.br/pubs/janina15.pdf)].
  - **Relaxed standing** [V]:
    - **Mean |WDA| was 0.33 ± 0.16 for women and 0.17 ± 0.11 for men**, so women were more asymmetric (d = 1.16, p < .001).
    - The time-average signed asymmetry was only 0.10 (women) and 0.07 (men), meaning there is no side preference.
    - WDA stayed within ±0.1 for 53% of the time [V thesis].
  - **Dual mode** [V]: 34 of 41 subjects (21 of 23 women) had a histogram with a main peak near 50/50 and **secondary peaks at WDA ±0.8 (90/10)**, "bear[ing] practically all the weight on one side … while leaving the other leg resting on the ground".
  - Subjects who were more asymmetric also transferred weight more often (R² = .37). The number of transfers did not differ by sex [V].
- **Kinematics of the pelvis, trunk and free knee in relaxed asymmetric stance: no peer-reviewed measurement found (gap).** Nearest data:
  - Single-leg stance in 22 men (20–45 y): voluntary lateral pelvic drop vs raise differed by **14° (12–16°)** in pelvis frontal angle. Drop was defined as ≥ 5° below upright and two subjects could not achieve it. A 10° trunk shift each way gave a 26° thorax difference. Pelvic drop decreased hip-abductor and increased adductor and hamstring activity [V]. Source: Prior S et al. (2014), *BMC Sports Sci Med Rehabil* 6:13, [doi:10.1186/2052-1847-6-13](https://doi.org/10.1186/2052-1847-6-13).
  - Women show greater frontal-plane pelvic obliquity than men in walking (Smith, Lelas & Kerrigan 2002) [V, cited in Prado-Rico & Duarte 2019]. This was offered as a possible reason women are more asymmetric.

## 4. Breathing at rest and after exertion

- **Rest, seated**: Mendes LPS et al. (2020), *Braz J Phys Ther* 24:240–248, [doi:10.1016/j.bjpt.2019.02.007](https://doi.org/10.1016/j.bjpt.2019.02.007), optoelectronic plethysmography. Ages 21–85; women 47 ± 22 y [V].

  | | Women (n = 52) | Men (n = 31) |
  |---|---|---|
  | fR (breaths/min) | **16.7 ± 4.7** | 15.7 ± 5.5 |
  | Ti/Ttot | **0.41 ± 0.04** | 0.41 ± 0.06 |
  | VT, chest wall (L) | 0.53 ± 0.23 | 0.84 ± 0.45 |
  | VE (L/min) | 8.0 ± 2.0 | 11.7 ± 4.9 |

  Posture did not change fR or duty cycle.
  - A duty cycle of 0.41 corresponds to an **I:E ratio of ≈ 1:1.4** [C].
- **Ragnarsdóttir M, Kristinsdóttir EK (2006)**: 50 women and 50 men, 20–69 y [V abstract]. Source: *Respiration* 73:48–54, [doi:10.1159/000087456](https://doi.org/10.1159/000087456).
  - fR 14/min in quiet breathing and 7.4/min in deep breathing.
  - I:E 1:1.14 (women) and 1:1.21 (men) in quiet breathing; 1:1.40 (women) and 1:1.23 (men) in deep breathing.
  - Quiet breathing was on average abdominal-type for both sexes.
- **Other resting values:**
  - Seated on an ergometer before a sprint test: 16.4 ± 5.2/min (17 trained men, 22 y) [V; Glaister 2012, below].
  - Supine: 12 ± 4/min with VT 1.07 ± 0.29 L (mouthpiece) [V]. Source: Citherlet T et al. (2021), *Front Sports Act Living*, [doi:10.3389/fspor.2021.700757](https://doi.org/10.3389/fspor.2021.700757).
- **Breath-to-breath variation**: resting breathing shows non-random breath-to-breath fluctuation, and each person has a stable individual pattern of VT, Ti, Te and flow profile [V abstract]. Source: Benchetrit G (2000), *Respir Physiol* 122:123–129, [doi:10.1016/S0034-5687(00)00154-7](https://doi.org/10.1016/S0034-5687(00)00154-7).
  - Tobin et al. (1983, *Chest* 84:202) reports resting fR ≈ 16–17/min, VT ≈ 0.38 L and Ti/Ttot ≈ 0.42 by inductive plethysmography [R; abstract read but numbers not shown].
- **Maximal exercise**: 231 adults aged 20–80, 120 women, incremental cycling to the symptom limit [V abstract]. Source: Blackie SP et al. (1991), *Chest* 100:136–142, [doi:10.1378/chest.100.1.136](https://doi.org/10.1378/chest.100.1.136).
  - **fR max 36.1 ± 9.2/min** with no sex difference.
  - Women: VT max 1.92 ± 0.41 L and VE max 69 ± 22 L/min.
  - Trained young runners reach about 50–60/min [R].
- **Recovery after a maximal 30-s sprint**: 17 trained men; 960 W peak and 729 W mean power. Source: Glaister M, Pattison JR, Dancy B, McInnes G (2012), *J Strength Cond Res* 26:2850–2857, [doi:10.1519/JSC.0b013e3182430198](https://doi.org/10.1519/JSC.0b013e3182430198); accepted manuscript [PDF](https://research.stmarys.ac.uk/id/eprint/1189/1/Perceived%20Recovery%20Study.pdf).
  - Mono-exponential recovery time constants: **VE τ = 92 ± 36 s** and VO₂ τ = 62 ± 15 s. Perceived recovery τ = 86 ± 33 s [V].
  - Athletes felt fully recovered at **163 ± 57 s** [V].
  - The **rapid decline in breathing frequency** early in recovery contrasted with a much steadier fall in VE [V].
  - Resting VE was 14.0 L/min and resting HR 75/min [V]. The peak and recovery curves for fR are only in a figure that could not be rendered (gap).
- **Two Wingate tests with self-chosen rest** (conference abstract): when subjects felt ready, fR had returned to rest (23.7 ± 7.8 vs 18.9 ± 4.1/min) but VT was still raised (1.73 vs 0.95 L) [S]. Source: Glenn et al. (2019), *Int J Exerc Sci* conference abstract, [link](https://digitalcommons.wku.edu/ijesab/vol8/iss7/77).
- **fR vs VT during HIIT**: fR, but not VT, responds rapidly and in proportion to workload changes, and it tracks perceived exertion (r = 0.87) [V abstract]. Source: Nicolò A et al. (2017), *Exp Physiol* 102:934–949, [doi:10.1113/EP086352](https://doi.org/10.1113/EP086352).

## 5. Chest and abdominal wall motion

- **Kaneko & Horie (2012)**: 50 men and 50 women; 3D markers on the clavicles, 3rd ribs, sternal angle, 8th and 10th ribs, xiphoid, and upper and lateral abdomen; sitting and supine [V abstract]. Source: *Respir Care* 57:1442–1451, [doi:10.4187/respcare.01655](https://doi.org/10.4187/respcare.01655).
  - Quiet-breathing marker distances were **< ⅓ of deep-breathing distances**.
  - Females had less abdominal movement, except in quiet supine breathing.
  - Sitting increased thoracic motion and decreased abdominal motion compared with supine.
  - The per-marker mm tables are paywalled and were not obtained (gap).
- **Tidal breathing, sitting**: 15 men, 27.5 y, **175 cm**, 67 kg; VT 0.56 L; marker-group displacement in mm [V]. Source: Takashima S et al. (2017), *J Phys Ther Sci* 29:29–34, [doi:10.1589/jpts.29.29](https://doi.org/10.1589/jpts.29.29).

  | Site | AP | Craniocaudal | ML |
  |---|---|---|---|
  | Anterior upper (pulmonary) rib cage | 1.9 ± 1.4 | 1.9 ± 1.1 | −0.3 |
  | Anterior lower (abdominal) rib cage | 2.8 ± 1.1 | 2.6 ± 1.3 | 0.3 |
  | Lateral lower rib cage | 2.1 ± 1.1 | 2.2 ± 0.9 | **1.0 ± 0.9** |
  | Anterior abdomen | **4.8 ± 2.6** | 0.9 | 0.3 |
  | Lateral abdomen | 1.6 ± 0.7 | 0.6 | 0.6 |

- **Sex difference in compartments** (seated, Mendes 2020) [V]:
  - Women: **43%** pulmonary rib cage, 20% abdominal rib cage, 37% abdomen.
  - Men: 37%, 22% and 41%. The thoracic share is higher in women (p = .008).
  - Romei M et al. (2010), 34 adults: women have smaller rib cages, lower VT and VE, and a lower abdominal contribution than men. Tilting the trunk toward supine shrinks rib-cage displacement [V abstract]. Source: *Respir Physiol Neurobiol* 172:184–191, [doi:10.1016/j.resp.2010.05.018](https://doi.org/10.1016/j.resp.2010.05.018).
  - Rib-cage predominance is greatest when standing and least when supine (inductive-plethysmography study) [S].
- **Maximal chest expansion**: tape at the 10th-rib level, seated; 33 adults, 29 y [V]. Source: Nishigaki Y et al. (2013), *J Neuroeng Rehabil* 10:45, [doi:10.1186/1743-0003-10-45](https://doi.org/10.1186/1743-0003-10-45).
  - Women **4.9 ± 1.6 cm** of circumference, men 6.6 ± 1.8 cm. The paper's text gives 5.2 and 6.4; the table and text disagree.
- **Spine and pelvis at the volume extremes**: 48 adults (22 women), standing, static breath holds at FRC, maximal inspiration and maximal expiration [V]. Source: Attali V et al. (2019), *Front Physiol* 10:441, [doi:10.3389/fphys.2019.00441](https://doi.org/10.3389/fphys.2019.00441).

  | Lung volume | T1–T12 kyphosis | C3–C7 angle | Pelvic tilt |
  |---|---|---|---|
  | FRC | 52° | −5° | 12° |
  | Maximal inspiration | **47°** | +4° | 14° |
  | Maximal expiration | 63° | −12° | 17° |

  - Head-to-pelvis alignment stayed almost invariant (median change of 1°).
- **Shoulder and clavicle elevation**: Kaneko & Horie placed clavicle markers, but their values were not obtained. No other measurement was found (gap).

## 6. Respiratory component of postural sway

- **Hunter & Kearney (1981)**: during paced breathing, "a substantial proportion of sway" was respiratory. The amplitude was roughly constant across normal breathing rates and linear in breath amplitude. It is **not** cancelled by hip motion [V abstract]. Source: *Neurosci Lett* 25:155–159, [doi:10.1016/0304-3940(81)90324-4](https://doi.org/10.1016/0304-3940(81)90324-4).
- **Hodges, Gurfinkel, Brumagne, Smith & Cordo (2002)** [V abstract]. Source: *Exp Brain Res* 144:293–302, [doi:10.1007/s00221-002-1040-x](https://doi.org/10.1007/s00221-002-1040-x).
  - In quiet standing, **trunk and leg angular displacements are ≈ 0.5°** at the breathing frequency (coherence with breathing > 0.5).
  - COP coherence with breathing is low (< 0.2), so the lower trunk and legs largely compensate.
  - Amplitude grows when breathing increases (hypercapnia or voluntary deep breathing).
- **Grimstone & Hodges (2003)**: small lumbopelvic and hip angle changes occur at the respiratory frequency. Voluntarily increased breathing raises motion and COP displacement [V abstract]. Source: *Exp Brain Res* 151:218–224, [doi:10.1007/s00221-003-1433-5](https://doi.org/10.1007/s00221-003-1433-5).
- **Caron, Fontanari, Cremieux & Joulia (2004)**: 8 men, eyes closed, first 20 s of apnoea vs quiet breathing [V abstract]. Source: *Neurosci Lett* 366:6–9, [doi:10.1016/j.neulet.2004.04.085](https://doi.org/10.1016/j.neulet.2004.04.085).
  - COM and COP planar parameters improved by **17–26%** in apnoea.
  - The improvement was only along **ML (≈ 34%)**.
- **Hamaoui, Gonneau & Le Bozec (2010)**: 10 men. In AP, the respiratory COP component is larger with **thoracic** breathing than with abdominal breathing [V abstract]. Source: *Neurosci Lett* 475:141–144, [doi:10.1016/j.neulet.2010.03.064](https://doi.org/10.1016/j.neulet.2010.03.064).
- **Schmid et al. (2004)**: breath and sway are always phase-synchronised to some degree, and the coupling is non-linear [V abstract]. Source: *Hum Mov Sci* 23:105–119, [doi:10.1016/j.humov.2004.06.001](https://doi.org/10.1016/j.humov.2004.06.001).
- **Gap**: no per-breath trunk or hip amplitude in mm was obtained (the full texts are paywalled).

---

## Parameters for the idle generator

Character: H = 1.75 m, m ≈ 65 kg (see `anthropometry.md`).

### A. Sourced values (use as-is)
| Parameter | Value | Tag and source |
|---|---|---|
| AP COM sway RMS, 60 s | 4.0 mm (women, 163 cm); 4.7 mm (tall women) | [C] Santos & Duarte data |
| ML COM sway RMS, 60 s | 2.4 mm (women); 2.8 mm (tall women) | [C] |
| COM range over 60 s | AP ≈ 17–20 mm, ML ≈ 11–14 mm | [C] |
| Sway spectrum (women) | AP F50 ≈ 0.20 Hz, F80 ≈ 0.47 Hz; ML F50 ≈ 0.28 Hz, F80 ≈ 0.56 Hz | [C] |
| COP vs COM timing | in phase, COP lags COM by ~4 ms | [V] Winter 1998 |
| AP mechanism | ankle; ML mechanism: hip load/unload | [V] Winter 1996 |
| Knee and hip angle variance | about equal to ankle; trunk-leg in phase < 1 Hz, anti-phase > 1 Hz | [V] Pinter 2008; Creath 2005 |
| Long-term scaling | Hurst H ≈ 0.35 (10 s–10 min) | [V] Duarte & Zatsiorsky 2000 |
| Postural changes in relaxed standing | ~2 per min (1.8–2.2/min); fidgets most common | [V] Duarte 2000; Freitas 2005 |
| Fidget interval | ~50–60 s per axis; duration ≤ 4 s (FWHM criterion) | [V] D&Z 1999 |
| ML shift (weight-transfer) interval | 199 ± 148 s; amplitude 22 ± 38 mm COP; duration ≤ 5 s (criterion) | [V] D&Z 1999 |
| AP shift interval | 316 ± 292 s; 17 ± 15 mm | [V] D&Z 1999 |
| Relaxed load share | ~50% of time within 55/45; secondary mode at **90/10**; women mean \|WDA\| 0.33 | [V] Prado-Rico & Duarte 2019 |
| Quiet-standing load share | mean \|WDA\| ≈ 0.05 (≈ 52.5/47.5) | [V] |
| Sway after 30 min of standing | quiet-standing COP RMS +43% in AP | [V] Freitas 2005 |
| Resting fR (women) | 14–17 /min | [V] Mendes 2020; Ragnarsdóttir 2006 |
| Ti/Ttot | 0.41 (I:E ≈ 1:1.14–1:1.4) | [V] |
| Deep breathing | 7.4 /min, I:E 1:1.4 (women) | [V abstract] Ragnarsdóttir |
| Tidal AP excursion, sitting men (175 cm) | upper chest 1.9 mm, lower rib cage 2.8 mm, abdomen 4.8 mm; lateral lower rib cage 1.0 mm | [V] Takashima 2017 |
| Quiet vs deep excursion | quiet < ⅓ of deep | [V abstract] Kaneko & Horie |
| Female compartment share | rib cage 63% (upper 43%), abdomen 37% | [V] Mendes 2020 |
| Maximal lower-chest circumference gain | 4.9 cm (women) | [V] Nishigaki 2013 |
| Maximal inspiration posture | thoracic kyphosis −5°, cervical +9°, pelvic tilt +2°, head-pelvis line fixed | [V] Attali 2019 |
| fR at maximal exercise | 36 ± 9 /min (cycling); VT max women 1.9 L | [V abstract] Blackie 1991 |
| VE recovery after a 30-s sprint | mono-exponential τ ≈ 92 s; fR falls faster than VE early | [V] Glaister 2012 |
| Respiratory trunk and leg sway | ≈ 0.5° per breath in quiet breathing; COP barely affected | [V abstract] Hodges 2002 |
| Share of sway from breathing | removing breathing cut ML sway ≈ 34% | [V abstract] Caron 2004 |

### B. Derivations and design choices (not measured)
1. **Whole-body AP lean**:
   - Ankle-pivot angle θ = COM_AP / h, with h = 0.521·H = 0.91 m.
   - θ_RMS ≈ 4.5 mm / 0.91 m ≈ **0.28°**, and about **1.2° peak-to-peak** over 60 s.
   - Pendulum ω0 = √(m g h / I) with I = m(0.0533H² + h²) gives ≈ **3.0 rad/s (0.48 Hz)** [D].
   - Drive the sway with 1/f-like noise band-limited to about 0.05–0.6 Hz and scaled to these RMS values. On top, add a slow component with H ≈ 0.35 so that longer idles wander more: amplitude ×2.2 for each ×10 in duration [D].
2. **Distribute the lean over joints, not only the ankle**:
   - Shank : thigh : HAT angles about 1 : 1.2 : 1.2 in phase below 1 Hz (PCA: "somewhat larger amplitude").
   - Add a small anti-phase hip counter-rotation above 1 Hz [D].
3. **ML sway**:
   - Render as pelvis lateral translation equal to COM_ML, RMS ≈ 2.5–3 mm, via hip ab/adduction (load/unload).
   - Feet stay planted. Narrow stances get larger ML sway (Winter 1998 trend) [D].
4. **Weight-share state machine**:
   - States: **Symmetric** (WDA noise around 0 ± 0.05) and **Hip-shot L/R** (WDA ±0.8).
   - The female mean |WDA| of 0.33 gives a hip-shot time fraction p from 0.8p + 0.05(1 − p) = 0.33, so **p ≈ 0.37**. About one-third of idle time is hip-shot, with no side preference [D].
   - Dwell times: draw from a broad distribution with median about 1–3 min (ML shift interval 199 ± 148 s), never shorter than about 15 s [D].
   - Transition time: 1–3 s, within the measured ≤ 5 s criterion [D].
5. **Hip-shot geometry**:
   - COP_ML = WDA × d/2, with d the distance between foot centres. At WDA = 0.8 and d ≈ 0.25 m, the **COM shifts ≈ 10 cm** toward the stance foot [C/D].
   - Pelvis drops on the unloaded side by **3–6°** and the free knee flexes **10–20°** with the heel slightly unweighted. These are artistic choices with no measured values (gap §3); Prior 2014's ≥ 5° voluntary drop is the only anchor [D].
   - Counter-tilt the shoulders and thorax a few degrees opposite to the pelvis to keep the head over the stance foot [D].
6. **Fidgets**:
   - Poisson events at about 1 per 50–60 s: brief (≤ 4 s) COM excursions that return, such as an arm or head move or a heel lift.
   - The overall event budget is about 2 per min, counting fidgets, shifts and drifts [D].
   - Slowly raise sway amplitude (up to +40% over about 30 min) for "tired" idles [D].
7. **Breathing rhythm at rest**:
   - fR = 15 /min (period 4.0 s), with Ti = 0.41 × 4.0 = 1.64 s and Te = 2.36 s.
   - Inspiration is a faster ease-in-out; expiration is slower and partly passive.
   - Jitter the period ±10–15% breath to breath, keeping a per-character signature (Benchetrit) [D].
8. **Breathing shape, female standing**:
   - Shift the sitting-male amplitudes toward the rib cage: upper chest AP ≈ 2–2.5 mm, lower rib cage AP ≈ 3 mm, lateral rib cage ≈ 1–1.5 mm per side, abdomen AP ≈ 3–4 mm. Clavicle and shoulder elevation ≈ 0 at rest [D].
   - In side view, the visible signal is about 2–5 mm, i.e. sub-pixel at typical game scales. Exaggerate it consciously if it must read on screen [D].
9. **Deep or recovery breaths**:
   - Excursions ×3–4 of quiet (Kaneko).
   - Maximal breath: lower-chest radial expansion ≈ 4.9 cm / 2π ≈ 8 mm; thoracic extension up to about 5°; head-pelvis line held [C/D].
   - Clavicle elevation is plausible only for near-maximal breaths; its amplitude is unsourced [D].
10. **Post-exertion recovery** (after a sprint):
    - Start at fR ≈ 40–50 /min. Cycling gives 36 ± 9 /min at end-exercise; runners run higher [R].
    - fR(t) = fR_rest + Δ·e^(−t/τf) with **τf ≈ 40–60 s**. VT decays more slowly, τ_VT ≈ 120–180 s, so that VE = fR·VT recovers with τ ≈ 90 s (Glaister) [D].
    - Breathing looks settled after about 3 min (perceived recovery 163 s) and is close to rest by about 5 min [D].
11. **Breath-locked sway**:
    - Add thorax pitch ≈ ±0.25° (0.5° peak-to-peak), with a matching pelvis and hip counter-rotation so the COM barely moves (Hodges).
    - Add a small ML component; breathing explains about one-third of ML sway (Caron).
    - Scale with breath amplitude (Hunter & Kearney: linear) [D].

### Gaps
- Kinematics of relaxed asymmetric stance (pelvic obliquity, free-knee flexion, trunk counter-tilt): not measured in any source found.
- Number of large weight transfers per 30 min in young adults: Prado 2011 Fig. 2 only, not extracted.
- Prieto 1996 table values and Kaneko & Horie per-marker mm tables: paywalled.
- Breathing excursions **in standing** for **women**: the values above are sitting men, with the female and standing adjustments derived.
- Shoulder and clavicle breathing motion: no data obtained.
- fR peak and recovery curve after **running** sprints: only cycling VE kinetics and the qualitative fR decline were obtained.
- Per-breath trunk and hip amplitudes beyond the ≈ 0.5° in Hodges' abstract: not obtained.
