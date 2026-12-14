# ANSUR II (2012) female body dimensions, with values for a 175 cm character

**Sources.**
- Gordon C.C. et al. (2014), *2012 Anthropometric Survey of U.S. Army Personnel: Methods and Summary Statistics*, NATICK/TR-15/007 (DTIC ADA611869). The DTIC PDF (https://apps.dtic.mil/sti/pdfs/ADA611869.pdf) returned HTTP 403 to automated fetches. I read the same report, 444 pages, at the copy hosted by Penn State OpenLab: https://tools.openlab.psu.edu/publicData/ANSURII-TR15-007.pdf (linked from https://www.openlab.psu.edu/ansur2/). Each measured dimension has a description and percentiles page, followed by a summary-statistics page with the mean and SD. The table below cites the printed page and the PDF page of that summary page. The report prints values in cm; I converted them to mm (×10).
- Public dataset: `ANSUR_II_FEMALE_Public.csv`, n = 1986 women, from https://tools.openlab.psu.edu/publicData/ANSUR_II_FEMALE_Public.csv. The report's statistics come from the same "working database": n = 1986, a stratified random sample matched to the Army's age, race and component distribution in 2011 (report p.33). I recomputed every mean and SD below from the CSV, and all 43 rows match the report to 0.1 mm.

**Tags.** [V] = read from the report (and confirmed against the CSV). [D] = proportional scaling to 175 cm, which is our assumption. [C] = I computed it from the CSV.

**Stature (female): mean 1628.5 mm, SD 64.2 mm, n = 1986** [V] (report p.194, PDF p.204).
**Scale factor = 1750 / 1628.5 = 1.0746.**

The last column, "regression @175 [C]", is the female mean predicted at stature 1750 mm by an ordinary least-squares fit on stature over all 1986 women. Within the population, widths and girths correlate only weakly with stature (r = 0.16–0.57). Proportional scaling therefore makes a tall woman's girths about 1–5 % too large. The head is the worst case: proportional scaling gives a head breadth of 159 mm, about 2 SD above the female mean. As a check, the mean of the 146 women measuring 1720–1780 mm in stature (their mean stature is 1743 mm) is within 7 mm of the regression value on every row.

| Measurement | ANSUR II name | Female mean mm | SD mm | Report page printed / PDF | Tag | @175 cm proportional [D] cm | @175 cm regression [C] cm |
|---|---|---|---|---|---|---|---|
| Stature | `stature` | 1628.5 | 64.2 | 194 / 204 | [V] | 175.0 | 175.0 |
| Biacromial breadth | `biacromialbreadth` | 365.3 | 18.3 | 60 / 70 | [V] | 39.3 | 38.5 |
| Bideltoid breadth | `bideltoidbreadth` | 450.3 | 28.7 | 66 / 76 | [V] | 48.4 | 47.0 |
| Chest breadth | `chestbreadth` | 269.3 | 18.6 | 90 / 100 | [V] | 28.9 | 28.2 |
| Chest depth | `chestdepth` | 247.4 | 27.3 | 94 / 104 | [V] | 26.6 | 25.9 |
| Chest circumference | `chestcircumference` | 946.9 | 82.7 | 92 / 102 | [V] | 101.8 | 98.7 |
| Waist breadth (omphalion) | `waistbreadth` | 299.9 | 33.0 | 216 / 226 | [V] | 32.2 | 31.7 |
| Waist depth (omphalion) | `waistdepth` | 213.0 | 31.4 | 220 / 230 | [V] | 22.9 | 22.2 |
| Waist circumference (omphalion) | `waistcircumference` | 860.9 | 99.9 | 218 / 228 | [V] | 92.5 | 90.4 |
| Hip breadth, standing | `hipbreadth` | 353.8 | 26.7 | 144 / 154 | [V] | 38.0 | 37.3 |
| Hip breadth, sitting | `hipbreadthsitting` | 399.0 | 32.7 | 146 / 156 | [V] | 42.9 | 42.2 |
| Bicristal breadth (bony, extra) | `bicristalbreadth` | 273.3 | 22.3 | 64 / 74 | [V] | 29.4 | 29.0 |
| Buttock depth | `buttockdepth` | 232.9 | 24.3 | 78 / 88 | [V] | 25.0 | 24.4 |
| Buttock circumference | `buttockcircumference` | 1021.2 | 75.9 | 76 / 86 | [V] | 109.7 | 107.6 |
| Neck circumference | `neckcircumference` | 329.8 | 19.2 | 168 / 178 | [V] | 35.4 | 34.1 |
| Neck circumference, base | `neckcircumferencebase` | 371.2 | 19.7 | 170 / 180 | [V] | 39.9 | 38.6 |
| Head breadth | `headbreadth` | 147.8 | 5.2 | 134 / 144 | [V] | 15.9 | 14.9 |
| Head length | `headlength` | 189.8 | 7.4 | 138 / 148 | [V] | 20.4 | 19.5 |
| Head circumference | `headcircumference` | 561.1 | 19.4 | 136 / 146 | [V] | 60.3 | 57.3 |
| Biceps circumference, flexed | `bicepscircumferenceflexed` | 305.6 | 30.8 | 62 / 72 | [V] | 32.8 | 32.0 |
| Forearm circumference, flexed | `forearmcircumferenceflexed` | 264.1 | 18.5 | 120 / 130 | [V] | 28.4 | 27.7 |
| Wrist circumference | `wristcircumference` | 154.8 | 7.8 | 228 / 238 | [V] | 16.6 | 16.3 |
| Thigh circumference | `thighcircumference` | 616.1 | 55.8 | 200 / 210 | [V] | 66.2 | 65.0 |
| Lower thigh circumference | `lowerthighcircumference` | 400.7 | 35.2 | 164 / 174 | [V] | 43.1 | 42.2 |
| Calf circumference | `calfcircumference` | 373.3 | 28.5 | 86 / 96 | [V] | 40.1 | 39.2 |
| Ankle circumference | `anklecircumference` | 215.7 | 14.9 | 52 / 62 | [V] | 23.2 | 22.6 |
| Foot length | `footlength` | 246.3 | 12.4 | 116 / 126 | [V] | 26.5 | 26.3 |
| Foot breadth, horizontal | `footbreadthhorizontal` | 92.7 | 4.8 | 114 / 124 | [V] | 10.0 | 9.6 |
| Heel breadth | `heelbreadth` | 67.2 | 5.2 | 142 / 152 | [V] | 7.2 | 7.0 |
| Bimalleolar breadth (extra) | `bimalleolarbreadth` | 67.0 | 3.5 | 68 / 78 | [V] | 7.2 | 7.1 |
| Lateral malleolus height | `lateralmalleolusheight` | 62.7 | 5.1 | 162 / 172 | [V] | 6.7 | 6.7 |
| Hand length | `handlength` | 181.1 | 10.1 | 132 / 142 | [V] | 19.5 | 19.3 |
| Hand breadth | `handbreadth` | 78.2 | 3.8 | 128 / 138 | [V] | 8.4 | 8.2 |
| Hand circumference | `handcircumference` | 186.6 | 8.8 | 130 / 140 | [V] | 20.1 | 19.4 |
| Palm length | `palmlength` | 108.7 | 5.9 | 174 / 184 | [V] | 11.7 | 11.5 |
| Acromial (shoulder) height | `acromialheight` | 1335.1 | 58.1 | 48 / 58 | [V] | 143.5 | 144.2 |
| Cervicale (C7) height | `cervicaleheight` | 1395.7 | 59.5 | 88 / 98 | [V] | 150.0 | 150.7 |
| Chest height | `chestheight` | 1171.6 | 55.5 | 96 / 106 | [V] | 125.9 | 126.8 |
| Iliocristale (iliac crest) height | `iliocristaleheight` | 995.7 | 49.7 | 148 / 158 | [V] | 107.0 | 108.2 |
| Waist height (omphalion) | `waistheightomphalion` | 980.1 | 50.0 | 224 / 234 | [V] | 105.3 | 106.6 |
| Trochanterion height (extra) | `trochanterionheight` | 845.4 | 44.7 | 210 / 220 | [V] | 90.8 | 91.8 |
| Crotch height | `crotchheight` | 782.3 | 44.6 | 98 / 108 | [V] | 84.1 | 85.4 |
| Knee height, midpatella | `kneeheightmidpatella` | 449.0 | 26.0 | 156 / 166 | [V] | 48.2 | 49.1 |

**How ANSUR II defines these dimensions** (from the report's measurement descriptions; these affect how the numbers map onto a mesh):
- **Waist:** every waist dimension is taken at **omphalion (the navel)**, not at the natural (narrowest) waist. A narrowest-waist value is not in ANSUR II.
- **Chest:** chest dimensions are taken at "chest point, anterior", the most protruding point of the chest, which for women is bust level. Chest breadth is measured with the tissue compressed.
- **Hips:** hip breadth is measured across the lateral buttock landmarks, which is soft tissue. Bicristal breadth is the bony iliac-crest width, measured with the tissue compressed.
- **Thighs:** thigh circumference is taken at the gluteal furrow, perpendicular to the thigh axis. Lower thigh circumference is taken at the suprapatella landmark.
- **Lower leg:** ankle circumference is the minimum circumference. Calf circumference is the maximum.
- **Arms:** biceps and forearm circumferences are taken flexed: upper arm horizontal, elbow at 90°, fist clenched.
- **Foot:** foot breadth is measured with a Brannock device.
- **Head:** head breadth, length and circumference include braids or cornrows for some women. The report found no difference in the means.

**What is not in ANSUR II:**
- No relaxed upper-arm circumference. The only upper-arm girth is biceps circumference, flexed.
- No knee circumference. The closest measure is lower thigh circumference, taken at the suprapatella.
- No natural-waist dimensions, for the reason given above.
