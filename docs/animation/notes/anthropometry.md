# Anthropometry, body-segment parameters (BSP) and joint ranges of motion for a 175 cm / ~65 kg athletic adult female character

Reliability tags used on every number below:
- **[V]** = read directly from a source fetched in this session (full text or table).
- **[S]** = taken from a search-engine snippet or a secondary reproduction that was not opened in full. Treat as probable.
- **[R]** = recalled from the named primary source; the primary could not be opened in this session (the de Leva PDF failed a TLS certificate check; Winter/AAOS/White & Panjabi books were not accessible). Where possible these were **cross-checked for internal consistency** against [V] numbers (noted). Verify before shipping.
- **[C]** = computed here from tagged inputs (scale 175/173.5 = 1.00865 for de Leva female lengths; body mass 65 kg).

---

## 1. Segment lengths as fractions of stature — which sources exist, which are sex-specific, female values

### Takeaway
Use **de Leva (1996) female** joint-centre-to-joint-centre lengths (from Zatsiorsky-Seluyanov's 15 young women) for the mechanical skeleton, scaled by 175/173.5; the classic **Drillis & Contini (1966)** fractions reproduced by Winter are sex-neutral (derived from men), surface-landmark based, and give noticeably longer upper arm and thigh. **Dempster (1955)** is male cadaver data. The de Leva female thigh (0.212 H) is unusually short relative to the shank (0.249 H) — a known peculiarity worth overriding for visual proportions.

### Cited Findings
- de Leva P. (1996) "Adjustments to Zatsiorsky-Seluyanov's segment inertia parameters", *J Biomech* 29(9):1223–1230, DOI 10.1016/0021-9290(95)00178-6 [V citation] — [DOI](https://doi.org/10.1016/0021-9290(95)00178-6); PDF copy (cert error in this session) [Leva-1996.pdf](https://ebm.ufabc.edu.br/wp-content/uploads/2013/12/Leva-1996.pdf)
- de Leva's adjustment re-expresses Zatsiorsky-Seluyanov parameters relative to **joint centres** instead of bony landmarks [S] — [search reproduction of abstract / scilit](https://scilit.com/publications/0f2ec9722267c734e43bbc64a9e54ba2)
- Zatsiorsky's model is based on gamma-ray image scanning of **100 young men and 15 young women** [V] — [Duarte, BMC notebook "Body segment parameters"](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)
- de Leva reference subjects: **females 173.5 cm, 61.9 kg (n = 15, ~19 y); males 174.1 cm, 73.0 kg (n = 100, ~24 y)** [R] — [de Leva 1996](https://doi.org/10.1016/0021-9290(95)00178-6)
- A secondary table (Healthcare 2022, PMC9602786) lists de Leva thigh "length" 0.3685 (F) and 0.422 (M), i.e. the 368.5 mm / 422.2 mm values below expressed in metres (that table labels them "relative to height", which appears to be a mislabel) [S] — [PMC9602786 table 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC9602786/table/healthcare-10-02054-t005)

**Table 1A — de Leva (1996) segment lengths, female (with male for comparison), and conversion to a 175 cm female.**
Lengths [R]; internal-consistency check: for every segment that de Leva gives with two alternative endpoint pairs, the recalled lengths reproduce the same absolute CoM position and radius of gyration using the [V] fractions from the Duarte notebook (e.g. head: 0.5894 × 200.2 = 0.4841 × 243.7 = 118.0 mm from vertex; trunk: CoM 309.6 mm above MIDH for both SUPR–MIDH 529.3 and CERV–MIDH 614.8; male head 121.5 mm both ways; UPT+MPT+LPT = 142.5+205.3+181.5 = 529.3 = trunk). This strongly supports the recalled values.

| Segment | Endpoints (de Leva landmarks) | F length mm [R] | F fraction of stature (÷1735) [C] | **175 cm character, cm** [C] | M length mm [R] |
|---|---|---|---|---|---|
| Head + neck | VERT (vertex) – CERV (C7) | 243.7 | 0.1405 | **24.6** | 242.9 |
| Head (alt.) | VERT – MIDG (mid-gonion) | 200.2 | 0.1154 | 20.2 | 203.3 |
| Trunk | CERV – MIDH (mid hip-joint-centres) | 614.8 | 0.3543 | **62.0** | 603.3 |
| Trunk (alt.) | SUPR (suprasternale) – MIDH | 529.3 | 0.3051 | 53.4 | 531.9 |
| Upper trunk (UPT) | SUPR – XYPH (xiphion) | 142.5 | 0.0821 | **14.4** | 170.7 |
| Upper trunk (alt.) | CERV – XYPH | ≈228.1 (derived [C] from Rg equality) | 0.1315 | 23.0 | — |
| Middle trunk (MPT) | XYPH – OMPH (omphalion/navel) | 205.3 | 0.1183 | **20.7** | 215.5 |
| Lower trunk (LPT) | OMPH – MIDH | 181.5 | 0.1046 | **18.3** | 145.7 |
| Upper arm | SJC – EJC | 275.1 | 0.1586 | **27.7** | 281.7 |
| Forearm | EJC – WJC | 264.3 | 0.1523 | **26.7** | 268.9 |
| Hand (to knuckle) | WJC – MET3 (3rd metacarpal head) | 78.0 | 0.0450 | **7.9** | 86.2 |
| Hand (to fingertip) | WJC – DAC3 | ≈169.7 (derived [C]: 0.531×78.0/0.244) | 0.0978 | 17.1 | ≈187.9 [C] |
| Thigh | HJC – KJC | 368.5 (corroborated [S]) | 0.2124 | **37.2** | 422.2 (corroborated [S]) |
| Shank | KJC – LMAL (lateral malleolus) | 432.3 | 0.2492 | **43.6** | 434.0 |
| Shank (alt.) | KJC – AJC | ≈438.8 (derived [C]) | 0.2529 | 44.3 | ≈440.9 [C] |
| Foot | HEEL – TTIP (tip of longest toe) | 228.3 | 0.1316 | **23.0** | 258.1 |

- Winter's adaptation of Dempster defines segments as: hand WJC–KNU2, forearm EJC–STYL, upper arm SJC–EJC, foot LMAL–MT2, leg KJC–MMAL, thigh GTR(greater trochanter)–KJC, head-neck C7T1–RIB1/EAR, thorax C7T1–T12L1, abdomen T12L1–GTR, pelvis L4L5–GTR [V] — [Duarte notebook (Winter 2009 table)](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)
- Drillis & Contini ratios are "among the most-used" segment-length-from-stature ratios [S] — [Penn State OpenLab](https://www.openlab.psu.edu/category/tools); in children the model under-predicted arm, forearm and sitting height and over-predicted shoulder width [S] — [Upper body segment lengths as a proportion of height in children](https://lida.sport-iat.de/twm/Record/3040184?lng=en); a 2025 congress abstract testing the model against current data reports deviations up to ~2 cm [S] — [CNB2025 abstract](https://cnb2025.tecnico.ulisboa.pt/prog_cnb2025_web/abstracts_cnb225/ID_387_794_Resumo%20CNB2025%20-%20Drillis%20%20Contini_Final.pdf)
- Primary: Drillis R, Contini R (1966) *Body Segment Parameters*, Report 1166-03, Office of Vocational Rehabilitation, DHEW / NYU School of Engineering and Science; reproduced as Fig. 4.1 in Winter DA, *Biomechanics and Motor Control of Human Movement*, 4th ed., Wiley 2009 (DOI 10.1002/9780470549148) [R].

**Table 1B — Drillis & Contini (1966) fractions of stature H, as reproduced in Winter Fig. 4.1 [R — values not verifiable in this session; sex-neutral, derived from men]**

| Dimension | Fraction of H [R] | 175 cm, cm [C] |
|---|---|---|
| Upper arm (shoulder–elbow) | 0.186 | 32.5 |
| Forearm (elbow–wrist) | 0.146 | 25.5 |
| Hand (wrist–fingertip) | 0.108 | 18.9 |
| Thigh (hip–knee) | 0.245 | 42.9 |
| Shank (knee–ankle) | 0.246 | 43.0 |
| Foot length | 0.152 | 26.6 |
| Ankle (foot) height | 0.039 | 6.8 |
| Foot width | 0.055 | 9.6 |
| Shoulder width | 0.259 | 45.3 |
| Hip width | 0.191 | 33.4 |
| Chest width | 0.174 | 30.4 |
| Shoulder height | 0.818 | 143.1 |
| Chest (nipple) height | 0.720 | 126.0 |
| Elbow height | 0.630 | 110.2 |
| Hip (greater trochanter) height | 0.530 | 92.8 |
| Wrist height | 0.485 | 84.9 |
| Knuckle/fingertip height | 0.377 | 66.0 |
| Knee height | 0.285 | 49.9 |
| Chin height | 0.870 | 152.2 |
| Head height (chin–vertex) | 0.130 | 22.8 |
| Vertex to shoulder level | 0.182 | 31.8 |

### Inferences
- **Sex-specificity:** only de Leva (female table from Zatsiorsky's women) and Dumas et al. 2007 (female table from Young et al. 1983) are female-specific among the requested sources; Drillis & Contini and Dempster are male-derived [V/S for de Leva, Dumas; R for D&C].
- Discrepancies between Tables 1A and 1B are mostly definitional: D&C "upper arm 0.186 H" is acromion-to-elbow surface length, whereas de Leva is SJC–EJC (0.159 H); D&C "hand 0.108 H" is to fingertip vs de Leva WJC–DAC3 0.098 H.
- **de Leva female thigh (0.212 H) vs shank (0.249 H)** gives a thigh/shank ratio of 0.85, while the de Leva male (0.243 H / 0.249 H ≈ 0.97) and D&C (≈1.0) are near 1. For a convincing athletic silhouette consider thigh ≈ 0.235–0.245 H (41–43 cm) and shank ≈ 0.245 H (43 cm); because de Leva CoM and radii are fractions of segment length, they can still be applied to the overridden length.
- **Suggested bone lengths for the 175 cm character** (mechanical joint-centre skeleton, blending de Leva female with D&C where noted):
  - Pelvis root (MIDH) → lumbar top ≈ 18 cm (LPT); lower thoracic ≈ 21 cm (MPT); upper thoracic/chest ≈ 14–23 cm (SUPR- vs CERV-based UPT; use ~20 cm to the C7/neck base along the spine); neck C7→head pivot ≈ 9–10 cm (CERV is ~8.6 cm above SUPR along the trunk axis [C]); head pivot→vertex ≈ 15 cm (head+neck VERT–CERV total 24.6 cm).
  - Upper arm 27.7 cm; forearm 26.7 cm; hand wrist→MET3 7.9 cm, wrist→fingertip 17.1 cm.
  - Thigh 37.2 cm (de Leva) or 41–43 cm (D&C-style); shank 43.6 cm to lateral malleolus; ankle height ≈ 6.8 cm; foot heel→toe tip 23.0 cm (de Leva) vs 26.6 cm (D&C 0.152 H — would be a large women's shoe size).

### Gaps
- The de Leva PDF could not be fetched (TLS certificate error) and the Visual3D wiki reproduction returned 403; absolute female lengths are [R] but internally cross-checked; the reference stature/mass (173.5 cm, 61.9 kg) is [R] only.
- Drillis & Contini numerical fractions could not be verified from any fetched page this session.
- No source for ANSUR II female segment-length means was opened (see section 5).

---

## 2. Segment mass fractions, CoM locations, radii of gyration (de Leva female; Dumas 2007), and trunk split

### Takeaway
de Leva's female table gives, for 65 kg: head+neck 4.34 kg, trunk 27.67 kg (UPT 10.04 / MPT 9.52 / LPT 8.11 kg), upper arm 1.66, forearm 0.90, hand 0.36, thigh 9.61, shank 3.13, foot 0.84 kg; females carry relatively more mass in the thighs/shanks and lower trunk and less in the forearms/hands than males. Dumas et al. (2007) provides female full 3D inertia tensors (with products of inertia) in ISB joint-centre frames from Young et al. (1983), but only one torso segment plus a pelvis — use de Leva for the 3-piece spine split.

### Cited Findings
**Table 2A — de Leva (1996) female inertial parameters, fractions [V] (Duarte notebook transcription), converted to 175 cm / 65 kg [C].** CoM is measured from the first-named (proximal/cranial) endpoint as a fraction of segment length; radii of gyration about the segment CoM as fractions of segment length (sagittal = rotation in the sagittal plane, i.e. about the medio-lateral axis — the one that matters for a side-view flip; transverse = about the antero-posterior axis; longitudinal = about the long axis). Fractions source: [Duarte BMC notebook](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb) reproducing [de Leva 1996](https://doi.org/10.1016/0021-9290(95)00178-6).

| Segment (endpoints) | Mass % F [V] | Mass % M [V] | CoM % F [V] | Rg sag / trans / long % F [V] | Length cm [C] | **Mass kg** [C] | **CoM cm from prox.** [C] | **I_sag / I_trans / I_long (kg·m²)** [C] |
|---|---|---|---|---|---|---|---|---|
| Head+neck (VERT–CERV) | 6.68 | 6.94 | 48.41 | 27.1 / 29.5 / 26.1 | 24.6 | **4.34** | 11.9 from vertex | 0.0193 / 0.0228 / 0.0179 |
| Head (VERT–MIDG) | 6.68 | 6.94 | 58.94 | 33.0 / 35.9 / 31.8 | 20.2 | 4.34 | 11.9 from vertex | same |
| Trunk (SUPR–MIDH) | 42.57 | 43.46 | 41.51 | 35.7 / 33.9 / 17.1 | 53.4 | **27.67** | 22.2 from SUPR | 1.005 / 0.906 / 0.231 |
| Trunk (CERV–MIDH) | 42.57 | 43.46 | 49.64 | 30.7 / 29.2 / 14.7 | 62.0 | 27.67 | 30.8 from C7 | same |
| Upper trunk UPT (SUPR–XYPH) | 15.45 | 15.96 | 20.77 | 74.6 / 50.2 / 71.8 | 14.4 | **10.04** | 3.0 below SUPR | 0.1155 / 0.0523 / 0.1070 |
| UPT alt. (CERV–XYPH) | 15.45 | 15.96 | 50.50 | 46.6 / 31.4 / 44.9 | 23.0 | 10.04 | 11.6 below C7 | same |
| Middle trunk MPT (XYPH–OMPH) | 14.65 | 16.33 | 45.12 | 43.3 / 35.4 / 41.5 | 20.7 | **9.52** | 9.3 below XYPH | 0.0766 / 0.0512 / 0.0703 |
| Lower trunk LPT (OMPH–MIDH) | 12.47 | 11.17 | 49.20 | 43.3 / 40.2 / 44.4 | 18.3 | **8.11** | 9.0 below OMPH | 0.0509 / 0.0439 / 0.0536 |
| Upper arm (SJC–EJC) | 2.55 | 2.71 | 57.54 | 27.8 / 26.0 / 14.8 | 27.7 | **1.66** | 16.0 | 0.0099 / 0.0086 / 0.0028 |
| Forearm (EJC–WJC) | 1.38 | 1.62 | 45.59 | 26.1 / 25.7 / 9.4 | 26.7 | **0.90** | 12.2 | 0.0043 / 0.0042 / 0.00056 |
| Hand (WJC–MET3) | 0.56 | 0.61 | 74.74 | 53.1 / 45.4 / 33.5 | 7.9 | **0.36** | 5.9 | 0.0006 / 0.0005 / 0.00025 |
| Hand alt. (WJC–DAC3) | 0.56 | 0.61 | 34.27 | 24.4 / 20.8 / 15.4 | 17.1 | 0.36 | 5.9 | same |
| Thigh (HJC–KJC) | 14.78 | 14.16 | 36.12 | 36.9 / 36.4 / 16.2 | 37.2 | **9.61** | 13.4 | 0.1807 / 0.1759 / 0.0348 |
| Shank (KJC–LMAL) | 4.81 | 4.33 | 44.16 | 27.1 / 26.7 / 9.3 | 43.6 | **3.13** | 19.3 | 0.0437 / 0.0424 / 0.0051 |
| Shank alt. (KJC–AJC) | 4.81 | 4.33 | 43.52 | 26.7 / 26.3 / 9.2 | 44.3 | 3.13 | 19.3 | same |
| Foot (HEEL–TTIP) | 1.29 | 1.37 | 40.14 | 29.9 / 27.9 / 13.9 | 23.0 | **0.84** | 9.2 from heel | 0.0040 / 0.0035 / 0.00086 |

- Female mass fractions sum to 0.9999 (head 6.68 + trunk 42.57 + 2 × arm 4.49 + 2 × leg 20.88) [C]; UPT + MPT + LPT = 42.57 % = trunk [C].
- Male comparison (de Leva) [V]: thigh 14.16 % (F 14.78), shank 4.33 % (F 4.81), lower trunk 11.17 % (F 12.47), middle trunk 16.33 % (F 14.65), forearm 1.62 % (F 1.38), hand 0.61 % (F 0.56) — [Duarte notebook](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)
- Dempster (1955) as adapted by Winter (2009), male cadavers, mass fractions [V]: hand 0.006, forearm 0.016, upper arm 0.028, foot 0.0145, leg (shank) 0.0465, thigh 0.100, head-neck 0.081, thorax 0.216, abdomen 0.139, pelvis 0.142, trunk 0.497; CoM from proximal: hand 0.506, forearm 0.430, upper arm 0.436, foot 0.50, leg 0.433, thigh 0.433; Rg about CoM: hand 0.297, forearm 0.303, upper arm 0.322, foot 0.475, leg 0.302, thigh 0.323 — [Duarte notebook, "Dempster's model adapted by Winter"](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb). For 65 kg these give thigh 6.50 kg, trunk 32.3 kg, head-neck 5.27 kg [C] — i.e. very different from de Leva female (thigh 9.61 kg).
- Dumas R, Chèze L, Verriest J-P (2007) "Adjustments to McConville et al. and Young et al. body segment inertial parameters", *J Biomech* 40(3):543–553, DOI 10.1016/j.jbiomech.2006.02.013: re-expresses male (McConville 1980) and **female (Young 1983)** BSIP in ISB-recommended segment coordinate systems (joint-centre based, full inertia tensors incl. products of inertia) [S] — [HAL record](https://hal.archives-ouvertes.fr/hal-01977176); [scilit](https://www.scilit.net/publications/8235d188ccfbc29fd8bb834176737746)
- Dumas 2007 adjusted only a single **torso** segment even though McConville and Young gave separate thorax and abdomen data [S] — [Taylor & Francis follow-up (Int Biomech 2015)](https://informahealthcare.com/doi/abs/10.1080/23335432.2015.1112244)
- A corrigendum to Dumas 2007 corrects the Head Vertex position, which changes the head & neck SCS and segment length — use the corrected head values [S] — [HAL corrigendum record](https://hal.archives-ouvertes.fr/hal-01311016)
- A 2015 follow-up proposed an updated torso adjustment using a Kriging interpolation of the thoracic joint centre [S] — [Int Biomech 2015](https://informahealthcare.com/doi/abs/10.1080/23335432.2015.1112244)
- Dumas 2007 female mass fractions [R — verify]: head & neck 6.7 %, torso 30.4 %, pelvis 14.6 %, arm 2.2 %, forearm 1.3 %, hand 0.5 %, thigh 14.6 %, leg 4.5 %, foot 1.0 % (sums to 99.9 %) — [Dumas 2007](https://doi.org/10.1016/j.jbiomech.2006.02.013)

### Inferences
- **Mapping de Leva's trunk thirds onto the game spine** (anterior landmarks used as level markers): LPT (OMPH→MIDH, 8.11 kg, includes pelvis and lower abdomen) → pelvis root + lumbar bone; MPT (XYPH→OMPH, 9.52 kg) → lower thoracic bone (≈T10–L2 region, abdomen); UPT (SUPR/CERV→XYPH, 10.04 kg, includes shoulder-girdle soft tissue, breasts and scapulae) → upper thoracic/chest bone. Neck mass is inside de Leva's head+neck segment (4.34 kg); if a separate neck bone needs mass, a split of ~1.0 kg neck / ~3.3 kg head is a reasonable engineering guess (unsourced).
- Clavicle bones carry no separate mass in either table (included in UPT / upper trunk); give them zero or token mass.
- For a 2D side-view flip, the **sagittal radius of gyration** column is the relevant one; I_sag values above can be summed with the parallel-axis theorem about the whole-body CoM to get angular momentum.
- Because Dumas splits torso/pelvis differently (torso 30.4 % + pelvis 14.6 % ≈ de Leva trunk 42.6 % + some thigh mass), do not mix Dumas and de Leva segments in one model.

### Gaps
- Actual Dumas 2007 female tables (CoM vectors, tensor entries) were not obtained (paywalled; no reproduction found). Dumas & Wojtusch (2018) handbook chapter ("Estimation of the body segment inertial parameters for the rigid body biomechanical models used in motion analysis", *Handbook of Human Motion*, Springer) reproduces them but was not accessible.
- No female-specific per-vertebral-region mass data beyond de Leva's three trunk segments.

---

## 3. Spine: regional lengths and regional ROM (flexion/extension, lateral bending, axial rotation)

### Takeaway
Regional spine ROM (healthy adults, approximate): cervical flexion ~70°/extension ~80°/lateral 15–30°/rotation ~50°; thoracic flexion ~30°/extension ~40°/lateral ~30°/rotation ~30°; lumbar flexion ~45°/extension ~45°/lateral ~20°/rotation ~10°; whole spine axial rotation ~90–95° — most axial rotation is thoracic, most sagittal motion is lower thoracic + lumbar. No source for regional spine *lengths* as fractions of stature was found; use de Leva trunk thirds instead.

### Cited Findings
- Regional totals [V] (chapter on spine kinematics, Springer *Spinal Anatomy: Modern Concepts* 2020 per page tags; primary source of the totals not stated on the page) — [Musculoskeletal Key, "…of the Spine"](https://musculoskeletalkey.com/of-the-spine/):

| Region | Flexion | Extension | Lateral bending | Axial rotation |
|---|---|---|---|---|
| Cervical | ~70° | ~80° | 15–30° | ~50° |
| Thoracic | ~30° | ~40° | ~30° | ~30° |
| Lumbar | ~45° | ~45° | ~20° | ~10° |
| Whole spine | 145–150° | ~165° | 65–80° | 90–95° |

- Thoracic totals from different authors [V] (same page, Table 1): White & Panjabi flex-ext 62°, lateral inclination 36°, unilateral rotation 32.5°; Louis 50/20/35; Vanneuville 64/35.5/36; Castaing 70/30/30; Kapandji 70/–/37 — [Musculoskeletal Key](https://musculoskeletalkey.com/of-the-spine/)
- Upper cervical, White & Panjabi values [V]: O–C1 flex-ext 25°, lateral 8°, rotation 0°; C1–C2 flex-ext 25°, lateral 0°, axial rotation 47° (page labels it as total) — [Musculoskeletal Key](https://musculoskeletalkey.com/of-the-spine/)
- Lower cervical flex-ext per level, White & Panjabi [V]: C2–C3 8°, C3–C4 13°, C4–C5 12°, C5–C6 17°, C6–C7 16°, C7–T1 9° (sum 75° [C]); C5–C6 most mobile — [Musculoskeletal Key](https://musculoskeletalkey.com/of-the-spine/)
- Thoracic flex-ext per level (White & Panjabi range, representative): T1–T5 2–5 (4°); T6 2–7 (5°); T7–T9 3–8 (6°); T10 4–14 (9°); T11–T12 6–20 (12°) [S]; L1–L2 flex+ext 12.0° per White & Panjabi [S] — primary: White AA, Panjabi MM (1978) "The basic kinematics of the human spine", *Spine* 3(1):12–20 — [DOI](https://doi.org/10.1097/00007632-197803000-00003)
- AAOS clinical norms (Greene & Heckman 1994, *The Clinical Measurement of Joint Motion*, AAOS) [R]: cervical flexion 45°, extension 45°, lateral flexion 45° each side, rotation 60° each side; thoracolumbar flexion 80°, extension 25°, lateral flexion 35°, rotation 45° each side.

### Inferences
- **Proposed split for the game's 3-bone spine + neck + head joint** (degrees, per side where ±; derived from the tables above, flagged as engineering choices):
  - Head joint (O–C1 + C1–C2): flex/ext ±25° (50° total), lateral ±5–8°, axial rotation ±40–45° (C1–C2 dominates rotation).
  - Neck bone (C2–T1): flexion ~35°, extension ~40° (sum ≈ 75°), lateral ±20°, rotation ±15–20°.
  - Upper thoracic/chest bone (≈T1–T7): flexion ~8°, extension ~10°, lateral ±12°, rotation ±15° (W&P per-level flex-ext is small in upper thoracic, ~4°/level).
  - Lower thoracic bone (≈T7–L1): flexion ~20°, extension ~25°, lateral ±15°, rotation ±12° (W&P: T10–T12 levels 9–12° each — ~70 % of thoracic flex-ext happens below T6 [C from S]).
  - Lumbar bone (L1–S1): flexion ~45°, extension ~30–45°, lateral ±15–20°, rotation ±5°.
  - Totals: thoracolumbar rotation ≈ ±32° (matches W&P thoracic 32.5° + lumbar ~5°), flexion ≈ 73° (AAOS thoracolumbar 80°).
- Females generally show greater mobility (section 6), so the upper ends of these ranges suit an athletic female; gymnasts/dancers exceed them, especially lumbar extension.
- Spine region lengths: in the absence of a sourced fraction, use de Leva LPT (18.3 cm) ≈ lumbar, MPT (20.7 cm) ≈ lower thoracic, UPT CERV–XYPH (23.0 cm) ≈ upper thoracic as bone lengths along the trunk axis.

### Gaps
- No peer-reviewed source fetched for cervical/thoracic/lumbar **lengths** as fractions of stature or trunk length.
- White & Panjabi per-level lumbar lateral bending/axial rotation and thoracic lateral/rotation values not verified (primary not accessible).
- A search snippet stated that ~80 % of trunk axial rotation originates in the thoracic spine (lumbar facet orientation restricts rotation), but the source page could not be identified — unverified, though consistent with the regional totals above (thoracic ~30° vs lumbar ~10°).
- No sex-specific regional spine ROM obtained (a 2021 study of 100 volunteers — 46 M, 54 F — on thoracolumbar ROM by age/sex exists in *J Clin Neurosci* vol. 90, but values were not retrieved).
- The Musculoskeletal Key regional totals do not state whether lateral bending/rotation are per side or total; AAOS values are per side.

---

## 4. Shoulder girdle: clavicle length, sternoclavicular ROM, scapulohumeral rhythm, procedural clavicle drive

### Takeaway
Bone-pin data (Ludewig et al. 2009) show that from arm-at-side to maximal elevation the clavicle **retracts ~16°, elevates ~6° and rotates posteriorly ~31°** at the SC joint while the scapula rotates upward ~39°; glenohumeral : scapular upward rotation ≈ **2.1–2.4 : 1** (Inman's classic ~2:1). Adult female clavicle length ≈ **131–137 mm** (males ≈ 142–153 mm).

### Cited Findings
- Ludewig PM, Phadke V, Braman JP, Hassett DR, Cieminski CJ, LaPrade RF (2009) "Motion of the shoulder complex during multiplanar humeral elevation", *J Bone Joint Surg Am* 91(2):378–389; 12 asymptomatic adults (7 men, 5 women, 22–41 y), bone-pin electromagnetic tracking [V] — [PMC2657311](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311)
- Rest → peak humeral elevation, averaged over flexion, scapular-plane and coronal abduction [V] — [PMC2657311](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311):

| Joint / DOF | Rest | Peak | Change |
|---|---|---|---|
| SC retraction | 23° | 39° | +16° |
| SC elevation | 11° | 17° | +6° |
| SC posterior axial rotation | 0° | 31° | +31° |
| AC internal rotation | 57° | 65° | +8° |
| AC upward rotation | 5° | 16° | +11° |
| AC posterior tilt | −4° | 15° | +19° |
| Scapulothoracic internal rotation | 37° | 35° | −2° |
| Scapulothoracic upward rotation | 11° | 50° | +39° |
| Scapulothoracic posterior tilt | −13° | 8° | +21° |
| Glenohumeral elevation | 0° | ~85° | ~+85° |

- Plane differences [V]: clavicular retraction differs by up to 15° between flexion and abduction (mid-range); clavicular elevation in abduction exceeds flexion by ~4°; GH elevation in abduction ~4° less than in flexion — [PMC2657311](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311)
- Scapulohumeral rhythm (GH : scapular upward rotation) [V]: abduction 2.1:1, flexion 2.4:1, scapular-plane abduction 2.2:1 — [PMC2657311](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311). Classic source: Inman VT, Saunders JB, Abbott LC (1944) "Observations on the function of the shoulder joint", *J Bone Joint Surg* 26(1):1–30 — overall 2:1 ratio with an initial "setting phase" (~first 30° abduction / 60° flexion) of variable scapular motion [R].
- Female clavicle length (osteometric/CT) [S]: Cleveland collection dry bone (Rios et al.) F 136 ± 8.5 mm vs M 152 ± 6.1 mm; cadaver (Huang et al.) F 137.3 ± 10.2 mm vs M 152.6; Indian CT F 135.5 ± 10.3 vs M 149.7 ± 9.6 mm; Karnataka dry bones F right 131.7 ± 12.2 mm vs M 142.1 ± 11.7 mm; Haryanvi MDCT F 131.0 ± 8.4 (R) / 132.9 ± 8.8 (L) vs M 145.1 / 147.6 mm (values came from a combined search summary; the exact mapping of each study to the URLs below was not verified) — [PMC7609512 table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC7609512/table/Tab2); [PMC7609512 table 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC7609512/table/Tab3); [IJMTFM download](https://journals.sbmu.ac.ir/ijmtfm/article/download/52713/37793/277630)

### Inferences
- **Clavicle bone length for a 175 cm female**: average female stature in these samples is ~160–165 cm, so scaling suggests ≈ 140–148 mm bony length; the *rig* bone from the SC joint to the glenohumeral centre must be a few cm longer than the bony clavicle (acromion → GH centre offset), i.e. ~16–18 cm from sternal notch to each GH centre (unsourced estimate; cross-check against your shoulder width).
- **Procedural clavicle driven by humerothoracic elevation θ** (0° arm at side, ~170° full), using Ludewig's rest→peak deltas distributed with a "setting phase":
  - For θ < 30°: clavicle ≈ rest pose (retraction 23°, elevation 11° relative to thorax).
  - For 30° ≤ θ ≤ θmax: let t = (θ − 30)/(θmax − 30); clavicle elevation += 6°·t, retraction += 16°·t, posterior axial rotation += 31°·t; if the scapula is not a separate bone, fold the scapular upward rotation (+39°·t) into raising the GH centre (the clavicle-elevation-only motion raises the lateral end only ~1.4 cm for a 14 cm clavicle [C], which will look too stiff; artists commonly exaggerate).
  - GH joint then supplies the remainder: θ_GH ≈ θ − θ_scap with θ_scap ≈ θ/3 (2:1 rhythm), so the GH elevation limit should be ~110–120° when the girdle is animated, versus ~172° total humerothoracic flexion (Soucie, section 6).
  - Shrugs/reaches: active SC elevation well beyond 6° (literature commonly cites ~30–45° max, depression ~5–10°, protraction/retraction ~15–30° each way, posterior rotation up to ~40–50°) — these maxima are **not sourced** in this session; treat as artistic limits.

### Gaps
- No female-specific SC kinematics (Ludewig's sample was mixed sex, n = 12).
- Explicit SC joint maximal ROM (elevation/depression, protraction/retraction, axial rotation limits) not verified from a fetched source.
- Biacromial / inter-SJC width for females not obtained (section 5).

---

## 5. Hip joint centre location, inter-HJC distance, biacromial width (female)

### Takeaway
Modern regression (Hara et al. 2016, MRI-based) locates each HJC from leg length alone, and found **no benefit from sex-specific equations**; for a 175 cm female (leg length ≈ 0.92 m) this predicts HJC ≈ 47 mm posterior, 81 mm inferior, 87 mm lateral of the mid-ASIS point → **inter-HJC ≈ 17.4 cm**. Female biacromial breadth was not obtained from a fetched source.

### Cited Findings
- Hara R, McGinley J, Briggs C, Baker R, Sangeux M (2016) "Predicting the location of the hip joint centres, impact of age group and sex", *Sci Rep* 6:37707, DOI 10.1038/srep37707 [V] — [PMC5121588](https://pmc.ncbi.nlm.nih.gov/articles/PMC5121588/)
- Leg-length-only equations (mm, pelvic frame from mid-ASIS) [V]: HJC_X = 11 − 0.063·LL (MAE 5.2 mm); HJC_Y = 8 + 0.086·LL (MAE 4.4 mm); HJC_Z = −9 − 0.078·LL (MAE 3.8 mm) — [PMC5121588](https://pmc.ncbi.nlm.nih.gov/articles/PMC5121588/)
- "Statistical analysis did not support differentiating the equations according to sex"; adding sex-specific intercepts reduced LOOCV error by ≤ 0.2 mm [V] — [PMC5121588](https://pmc.ncbi.nlm.nih.gov/articles/PMC5121588/)
- Mean absolute errors [V]: Harrington et al. 5.6/4.3/4.0 mm; Bell et al. 8.1/6.1/10.9 mm; Davis et al. 9.7/12.2/11.2 mm — [PMC5121588](https://pmc.ncbi.nlm.nih.gov/articles/PMC5121588/)
- Harrington ME, Zavatsky AB, Lawson SEM, Yuan Z, Theologis TN (2007) "Prediction of the hip joint centre in adults, children, and patients with cerebral palsy based on magnetic resonance imaging", *J Biomech* 40(3):595–602, DOI 10.1016/j.jbiomech.2006.02.003: pelvic depth best predicts the AP coordinate; pelvic width and leg length the others; single-variable form drops leg length and pelvic depth from ML and SI equations [S] — [Oxford NDORMS record](https://www.ndorms.ox.ac.uk/publications/64367)
- Harrington equations [R]: x (AP) = −0.24·PD − 9.9 mm; y (SI) = −0.30·PW − 10.9 mm; z (ML) = 0.33·PW + 7.3 mm (PW = inter-ASIS width, PD = ASIS–PSIS depth; origin mid-ASIS, ISB pelvic frame) — [DOI](https://doi.org/10.1016/j.jbiomech.2006.02.003)
- Bell AL, Pedersen DR, Brand RA (1990) "A comparison of the accuracy of several hip center location prediction methods", *J Biomech* 23(6):617–621: HJC at 30 % of inter-ASIS width distal, 14 % posterior, 36 % lateral of the mid-ASIS point [R] — [DOI](https://doi.org/10.1016/0021-9290(90)90054-7)
- ANSUR II (2012) female dataset includes biacromial breadth and hip breadth variables; female working database n = 1,986; summary statistics in Gordon et al. (2014) NATICK/TR-15/007 [S] — [DTIC ADA611869](https://apps.dtic.mil/sti/pdfs/ADA611869.pdf); [Penn State OpenLab ANSUR II](https://www.openlab.psu.edu/ansur2/)

### Inferences
- For a 175 cm female, LL (ASIS → medial malleolus) ≈ 0.52–0.53 H ≈ 0.91–0.93 m (estimate from D&C hip height 0.530 H). Hara: HJC_X ≈ −47 mm (posterior), HJC_Z ≈ −81 mm (inferior), HJC_Y ≈ +87 mm (lateral) → **inter-HJC ≈ 174 mm** [C].
- Cross-check: with an assumed female inter-ASIS width of ~240 mm (unsourced), Harrington ML gives 2 × (0.33·240 + 7.3) ≈ 173 mm and Bell gives 0.72 × 240 ≈ 173 mm — all three agree on **~17–18 cm** inter-HJC.
- de Leva's trunk ends at MIDH (midpoint of the HJCs) — put the pelvis root bone there; thighs start ±8.7 cm laterally.
- Biacromial breadth: D&C "shoulder width" 0.259 H = 45.3 cm [R] is likely closer to bideltoid (outer shoulder) than biacromial; an inter-GH-centre width of ~32–36 cm is a reasonable rig value for a 175 cm female (unsourced estimate, consistent with 2 × 16–18 cm in section 4).

### Gaps
- ANSUR II female biacromial breadth, hip breadth and inter-ASIS means were not extracted (444-page report / CSV not opened).
- Hara's axis convention (sign of X/Y/Z) taken from context; verify against the paper's Methods.
- No fetched source for female inter-ASIS width.

---

## 6. Joint ROM norms per joint and DOF (with sex differences)

### Takeaway
The CDC/Soucie et al. (2011) goniometric reference values (> 600 healthy subjects, 2–69 y) give female-specific means for ages 20–44: hip flexion 134°, hip extension 18°, knee flexion 142°, ankle dorsiflexion 14° / plantarflexion 62°, shoulder flexion 172°, elbow flexion 150° with 4.7° hyperextension, pronation 82° / supination 91°. **Females have greater mobility in nearly all joints**, most clearly in ankle plantarflexion and forearm pronation/supination. Other DOFs (abduction, rotations, wrist, toes, neck) rely on AAOS norms, which are not sex-specific.

### Cited Findings
- Soucie JM et al. (2011) "Range of motion measurements: reference values and a database for comparison studies", *Haemophilia* 17(3):500–507 (PMID 21070485); CDC Joint Range of Motion Study: > 600 people without conditions affecting joint mobility, Nov 2003 – Jul 2006, elbow/shoulder/hip/knee/ankle [V] — [CDC Joint ROM Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html); [PubMed 21070485](https://pubmed.ncbi.nlm.nih.gov/21070485/)
- Female subjects had greater joint mobility in all age groups in nearly all joints; the sex difference was most obvious in ankle plantarflexion and elbow pronation/supination; ROM decreased with age [S] — [CDC Joint ROM Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html)
- AAOS-based secondary tables (weak sources, partially conflicting) [S]: wrist flexion 80°, extension 70°, radial deviation 20°, ulnar deviation 30° (Physio-pedia lists ulnar 20° — conflict); hip abduction 45° (another AAOS-based table: 40°); hip medial rotation 45°; ankle inversion 35°, eversion 15°; first MTP extension 70° (from a combined search summary; which of the two URLs holds which value was not verified) — [knowt AAOS flashcards](https://knowt.com/flashcards/8fba0a68-4bf9-41bb-b455-d9780d98461b); [PMC9218764 table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC9218764/table/T1)

**Table 6 — ROM by joint and DOF (degrees).** Soucie values are means (95 % CI), ages 20–44 [V]. AAOS = Greene & Heckman 1994 / AAOS 1965 norms as commonly reproduced [R] unless tagged [S].

| Joint | DOF | Female 20–44 (Soucie) [V] | Male 20–44 (Soucie) [V] | AAOS / other norm |
|---|---|---|---|---|
| Hip | Flexion | 133.8 (132.5–135.1) | 130.4 (129.0–131.8) | 120 [R] |
| Hip | Extension | 18.1 (17.0–19.2) | 17.4 (16.3–18.5) | 30 [R] |
| Hip | Abduction | — | — | 45 [S] (40 in one table [S]) |
| Hip | Adduction | — | — | 30 [R] |
| Hip | Internal rotation | — | — | 45 [S] |
| Hip | External rotation | — | — | 45 [R] |
| Knee | Flexion | 141.9 (140.9–142.9) | 137.7 (136.5–138.9) | 135 [R] |
| Knee | Extension (hyperextension beyond 0) | 1.6 (1.1–2.1) | 1.0 (0.6–1.4) | 0–10 [R] |
| Ankle | Dorsiflexion | 13.8 (12.9–14.7) | 12.7 (11.6–13.8) | 20 [R] |
| Ankle | Plantarflexion | 62.1 (60.6–63.6) | 54.6 (53.2–56.0) | 50 [R] |
| Subtalar | Inversion / eversion | — | — | 35 / 15 [S] |
| 1st MTP | Extension / flexion | — | — | 70 [S] / 45 [R] |
| Shoulder | Flexion (humerothoracic) | 172.0 (170.9–173.1) | 168.8 (167.3–170.3) | 180 [R] |
| Shoulder | Extension | — | — | 60 [R] |
| Shoulder | Abduction | — | — | 180 [R] |
| Shoulder | Internal / external rotation | — | — | 70 / 90 [R] |
| Elbow | Flexion | 150.0 (149.1–150.9) | 144.6 (143.6–145.6) | 150 [R] |
| Elbow | Extension (hyperextension) | 4.7 (3.9–5.5) | 0.8 (0.1–1.5) | 0 [R] |
| Forearm | Pronation | 82.0 (81.0–83.0) | 76.9 (75.6–78.2) | 80 [R] |
| Forearm | Supination | 90.6 (89.2–92.0) | 85.0 (83.8–86.2) | 80 [R] |
| Wrist | Flexion / extension | — | — | 80 / 70 [S] |
| Wrist | Radial / ulnar deviation | — | — | 20 / 30 [S] (ulnar 20 in Physio-pedia [S]) |
| Neck (cervical) | Flex / ext / lat. flex / rotation | — | — | 45 / 45 / 45 / 60 [R] (see section 3 for kinematic totals) |
| Thoracolumbar | Flex / ext / lat. flex / rotation | — | — | 80 / 25 / 35 / 45 [R] |

### Inferences
- **Suggested joint limits for the athletic 175 cm female character** (female means rounded up slightly for athleticism; still anatomically plausible):
  - Hip: flexion 0→135° (knee bent; with the knee straight, hamstrings limit hip flexion — a straight-leg limit of ~90–100° for an athletic female is an unsourced estimate), extension −20°, abduction 45–50°, adduction 30°, IR 40°, ER 45–50°.
  - Knee: 0 (allow −2° hyperextension) → 145° flexion; small axial rotation only when flexed (~±15–20°, unsourced).
  - Ankle: dorsiflexion 15–20°, plantarflexion 60°; inversion 30°, eversion 15°.
  - Toes (MTP): extension 70° (needed for push-off and landing), flexion 40°.
  - Shoulder (humerothoracic): flexion 175°, extension 60°, abduction 175°, IR 70°, ER 90°; if the clavicle/scapula are animated (section 4), limit the GH joint to ~2/3 of these elevations.
  - Elbow: −5° (hyperextension) → 150°; forearm pronation 80°, supination 90°.
  - Wrist: flexion 75–80°, extension 70°, radial deviation 20°, ulnar deviation 30° (ulnar deviation is important for bat swings).
  - Neck/spine: see section 3 split.
- Soucie's hip extension (18°) is much lower than the AAOS 30°; Soucie's ankle dorsiflexion (14°) is lower than AAOS 20° and was measured with a specific protocol (likely knee extended) — prefer the female Soucie means where available.

### Gaps
- Soucie et al. did not report hip abduction/adduction/rotations, shoulder extension/abduction/rotations, wrist, neck or toes; no female-specific values for those DOFs were verified.
- Roaas & Andersson (1982, *Acta Orthop Scand* 53:205–208; hip/knee/ankle ROM in 210 males aged 30–40) is male-only and was not fetched.
- The AAOS primary booklet was not accessible; the [S] sources are a flashcard site and a secondary table (weak).
- Physio-pedia's normative table returned HTTP 403.

---

## 7. Athletic female body composition — does it change mass distribution?

### Takeaway
Evidence is **weak**: no fetched source gives limb-mass fractions specific to female athletes. De Leva's female table already comes from a small sample (15) of young women, and a female-specific DXA-validated geometric model exists (2018), but no athlete-vs-non-athlete female segment-fraction comparison was found.

### Cited Findings
- Zatsiorsky's model (basis of de Leva) used 15 young women [V] — [Duarte notebook](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb); the women were reportedly physical-education students [R].
- A 2018 *J Appl Biomech* study validated (against DXA) a geometric-solids model for female body segment inertial parameters, developed because female-specific BSIP models are lacking [S] — [Penn State Pure record](https://pure.psu.edu/en/publications/a-dual-x-ray-absorptiometry-validated-geometric-model-for-the-cal/); [Aberystwyth record](https://research.aber.ac.uk/en/publications/a-dual-x-ray-absorptiometry-validated-geometric-model-for-the-cal/)
- A 2023 comparison found Dumas & Wojtusch (2018) and de Leva (1996) adult tables closest to Jensen (1986) when applied to children, and the relative difference was higher for female data [S] — [Int Biomech (Dec 2023), DOAJ](https://doaj.org/article/302b7dd1c7f94f938cf05dd0efae96af)
- Female vs male differences inside de Leva [V]: females have larger thigh (14.78 vs 14.16 %), shank (4.81 vs 4.33 %) and lower-trunk (12.47 vs 11.17 %) fractions, smaller middle-trunk (14.65 vs 16.33 %), forearm (1.38 vs 1.62 %) and hand (0.56 vs 0.61 %) fractions — [Duarte notebook](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)

### Inferences
- For an athletic female (~65 kg at 175 cm, BMI 21.2 [C]), de Leva's female sample (61.9 kg at 173.5 cm, BMI 20.6 [R]) is already a close anthropometric match, so de Leva female fractions can be used unadjusted. Any athlete-specific shift (slightly more upper-limb and thigh muscle, less trunk fat) is likely within ±10–15 % per segment — negligible for a platformer's flip dynamics compared with the props (section 8).

### Gaps
- No fetched data on segment mass fractions in female athletes (e.g., DXA regional lean mass converted to segment fractions). Flag as weak.

---

## 8. Hand grip point and prop inertia (baseball bat ~84 cm / 0.9 kg; glass bottle ~1 kg)

### Takeaway
Measured adult bats (Russell 2010): a 34-in ash bat of 0.885 kg has its balance point 57.9 cm from the knob and I ≈ 0.206 kg·m² about the standard 6-in (15.2 cm) grip pivot → **I_cm ≈ 0.045 kg·m², I_knob ≈ 0.34 kg·m²**; 33-in (83.8 cm) metal/composite bats of ~0.88–0.89 kg have I_cm ≈ 0.058–0.060 kg·m², balance point 50.5–51.8 cm. No literature found for the bottle or for the exact grip point within the hand; engineering estimates are given.

### Cited Findings
- Swing weight = moment of inertia about a pivot 6 in (15.2 cm) from the knob end, measured as a physical pendulum, T = 2π√(I/(m g d)); balance point from two scales at 6 in and 24 in; standard ASTM F2398-04 [V] — [Russell D (2010) "Swing weights of baseball and softball bats", *The Physics Teacher* 48:471–474](https://www.acs.psu.edu/drussell/bats/Papers/TPT-October2010.pdf)
- Measured adult baseball bats (Table II) [V] — [Russell 2010](https://www.acs.psu.edu/drussell/bats/Papers/TPT-October2010.pdf); SI conversions and I_cm / I_knob via parallel-axis theorem [C]:

| Bat | Length | Mass | Balance point from knob | I about 6-in pivot | **I about CoM** [C] | **I about knob** [C] | Rg about CoM [C] |
|---|---|---|---|---|---|---|---|
| B1 MLB-quality ash (wood) | 34 in = 86.4 cm | 31.2 oz = 0.885 kg | 22.8 in = 57.9 cm (0.671 L) | 11239 oz·in² = 0.206 kg·m² | 0.0445 kg·m² | 0.341 kg·m² | 22.4 cm |
| B5 aluminum | 33 in = 83.8 cm | 31.4 oz = 0.890 kg | 19.9 in = 50.5 cm (0.603 L) | 9325 oz·in² = 0.171 kg·m² | 0.0596 kg·m² | 0.287 kg·m² | 25.9 cm |
| B6 composite | 33 in = 83.8 cm | 31.0 oz = 0.879 kg | 20.4 in = 51.8 cm (0.618 L) | 9590 oz·in² = 0.175 kg·m² | 0.0578 kg·m² | 0.294 kg·m² | 25.7 cm |

- Other adult bats in the same table [V]: B2 ash replica 36.5 oz, BP 22.4 in, 12283 oz·in²; B3 (3-in knob) 37.3 oz, BP 20.3 in, 11836; B4 bamboo/aluminum 31.9 oz, BP 21.2 in, 10127; B7 aluminum with knob damper 30.5 oz, BP 19.3 in, 8664. Russell notes B1's MOI is "pretty typical for adult wood baseball bats of this length"; NCAA requires bat weight (oz) ≥ length (in) − 3 and a minimum MOI [V] — [Russell 2010](https://www.acs.psu.edu/drussell/bats/Papers/TPT-October2010.pdf)
- Field studies of swing speed place the effective swing pivot ~2.5 in beyond the knob and ~1.5 in off the bat axis; the ASA standard computes swing speed about a pivot 2 in beyond the handle end; swing speed depends more on MOI than on mass [V] — [Russell, bat-moi page](https://www.acs.psu.edu/drussell/bats/bat-moi.html)
- MOI about the knob is roughly 50 % larger than about the 6-in point [S] — [WSU Sports Science Lab glossary](https://ssl.wsu.edu/glossary/mass-moment-of-inertia/); computed ratio for the bats above is 1.66–1.68 [C].
- Primary bat-swing literature cited by Russell [V citations]: Fleisig G, Zheng N, Stodden D, Andrews J (2002) "Relationship between bat mass properties and bat velocity", *Sports Eng* 5(1):1–8; Koenig K et al. (2004) "The influence of moment-of-inertia on baseball/softball bat swing speed", *Sports Eng* 7(2):105–118; Greenwald, Penna, Crisco (2001) *J Appl Biomech* 17:241–252; Cross R, Bower R (2006) "Effects of swing-weight on swing speed and racket power", *J Sports Sci* 24(1):23–30; Bahill AT (2004) *IEEE Trans SMC-A* 34(2):197–204 — [Russell 2010 references](https://www.acs.psu.edu/drussell/bats/Papers/TPT-October2010.pdf)
- de Leva female hand [V fractions, R lengths]: wrist (WJC) → 3rd metacarpal head (MET3) 7.9 cm; WJC → fingertip ≈ 17.1 cm; hand CoM 74.74 % of WJC–MET3 = 5.9 cm distal of the wrist centre (extended hand) — [Duarte notebook / de Leva](https://github.com/demotu/BMC/blob/master/notebooks/BodySegmentParameters.ipynb)

### Inferences
- **84 cm / 0.9 kg wood bat for the game:** scale B1 to 33 in at equal mass: balance point ≈ 0.671 × 83.8 ≈ 56 cm from the knob; I_cm ≈ 0.0445 × (33/34)² ≈ 0.042 kg·m²; I_knob ≈ I_cm + m·d² ≈ 0.042 + 0.9 × 0.56² ≈ 0.32 kg·m². A metal bat of the same length/mass: balance ≈ 51 cm, I_cm ≈ 0.058 kg·m², I_knob ≈ 0.29 kg·m².
- **Bat attachment:** right hand gripping just above the knob (bottom-hand position) → bat local origin at the knob, bat axis through the palm grip axis; the 6-in point is roughly where the second hand would sit in a two-handed grip.
- **Grip point within the hand segment (unsourced engineering estimate):** in a power grip the handle axis runs obliquely across the palm, roughly at the level of the metacarpal heads (≈ 0.8–1.0 × WJC–MET3 ≈ 6.5–8 cm distal of the wrist centre for this character) and ~2–3 cm palmar of the metacarpal plane; i.e. close to de Leva's hand CoM (5.9 cm) but slightly distal and palmar. The handle axis is tilted ~ 20–30° from perpendicular to the forearm toward ulnar deviation.
- **Bottle (no literature found):** treat a 1 kg full glass bottle (~30 cm tall, ~8 cm diameter) as a solid cylinder: I_transverse,cm = m(3r² + h²)/12 ≈ 0.0079 kg·m², I_long ≈ m r²/2 ≈ 0.0008 kg·m² [C]; CoM ≈ 11–13 cm above the base when full (glass base thicker, neck empty — estimate); gripped at the neck ≈ 15 cm from the CoM → I about grip ≈ 0.0079 + 1 × 0.15² ≈ 0.030 kg·m². If the liquid is free to slosh, it lags rotation, effectively reducing the bottle's contribution during fast flips.
- **Effect on flips:** bat (0.9 kg) + bottle (1 kg) ≈ 2.9 % of body mass but held at arm's length: at ~1 m from the whole-body CoM the bat adds ~0.9 kg·m² (plus I_cm), comparable to the whole trunk's sagittal I about its own CoM (1.005 kg·m² [C]) — props materially change whole-body CoM and angular momentum and should be included in the summation.

### Gaps
- No peer-reviewed source fetched for the grip-axis location within the hand or for hand-to-handle offset during batting.
- Fleisig et al. 2002 / Koenig 2004 / Crisco 2002 bat data not opened (only cited via Russell).
- No literature on glass bottle inertia; the numbers above are physics estimates.
