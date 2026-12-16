# Sources used by the implementation

Which scientific source each part of the player animation code uses. **Only sources whose numbers, algorithms or
rules are actually in the code are listed**; the wider literature is in [research_report.md](research_report.md) and
[notes/](notes/). Keep this file current: add a source when code starts using it, remove it when the code stops.

Tags: **[M]** measured / stated in the source, **[D]** our derivation from it (scaling, geometry, estimate),
**[W]** weak (secondary copy, preprint, textbook, thesis, small sample). Status: **in use** or **in development** (code
not yet committed or not yet passing its checks).

## Skeleton: `src/actor/rig.js` (`DEFAULT`, `selfTest`) - in use

| Source | Used for | Where |
|---|---|---|
| Gordon et al. 2014 (ANSUR II) | Joint heights between landmarks at 175 cm (regression): ankle 6.7 (lateral malleolus), knee 48.1 (mid-patella - 1 [D]), hip 91.8 (trochanterion [D]), C7 150.7, shoulder 141.2 (acromion - 3 [D]) -> thigh 43.7, shank 41.4, trunk 58.9, neck + head 24.3; foot length 26.3, foot / heel / bimalleolar breadths; limbs drawn as sections from girths (biceps, forearm, wrist, thigh at the gluteal furrow, above the knee, calf, ankle) and the deltoid reach from the bideltoid breadth, hand breadth; torso sections (hip, waist, bust, acromion breadths and depths); head breadth and length [M] (section positions, face, palm thickness [D]) | `DEFAULT.bones` lengths, `limbs`, `radii`, `torso`, `head`, `foot`, `toes`; landmark self test |
| de Leva 1996 | Segment mass fractions and centres of mass (female) [M]; arm lengths (upper arm 27.7, forearm 26.7, wrist to 3rd knuckle 7.9) [M, lengths W]; the trunk split into lower / middle / upper thirds [D] | `DEFAULT.bones` `mass`, `com`, arm `at` / `to` |
| Hara et al. 2016 | Hip joint centres 17.4 cm apart (leg-length equations) [D] | `thigh.at` (±8.7 cm) |
| Soucie et al. 2011 | Female joint ranges of motion: hip, knee, ankle, shoulder, elbow, forearm [M] | `dof` limits |
| White & Panjabi 1978 | Spine range of motion per region, split across the rig's spine joints [W, D] | `spine1`-`3`, `neck`, `head` limits |
| Ludewig et al. 2009 | Clavicle follows arm elevation: from 30 deg, +6 deg elevation (x3 for the missing scapula [D]) and 16 deg retraction up to full elevation [M] | `DEFAULT.rhythm`, `fk` |
| Russell 2010 | Bat balance point (56 cm, scaled from a 34-in ash bat [D]) | `DEFAULT.props.bat.com` |
| Gordon et al. 2014 (ANSUR II); de Leva 1996 | The empty hand (the user, 2026-12-16: no more bottle in the left hand): hand length 19.3, palm length 11.5, breadth 8.2 cm at 175 cm [M]; wrist to the 3rd knuckle 7.9, to the fingertip 17.1 [M] -> the fingers 9.2 cm, split 4.5 / 2.6 / 2.1 cm (proximal, middle, distal) and their half thicknesses [D] | `DEFAULT.fingers`, `fingerTip`, project.js `openHand` |
| Lee & Jung 2014 | Resting fingers and wrist (Vicon, 25 markers): the resting wrist extended ~16 deg with the shoulder at 0; the PIP the most flexed finger joint [S, abstract only - the full text was not reachable] -> the empty hand's wrist -16 deg in the standing pose, the fingers' resting flexion MCP 25, PIP 40, DIP 15 deg [D] | `POSES.stand` `hand_L`, `DEFAULT.fingers.rest` |
| (method) | Hand-held items generic (the user, 2026-12-16: the bottle's carrying kept for any item): `ITEMS` (the bottle 30 cm, 1 kg, its I a solid cylinder 0.0079 kg m^2 [D]), `hold` puts one in a hand, mirrored for the left; an empty hand's fingers bent by `pose.curl` (1 at rest, 0 flat), its fingertip a point and a collision sphere (`bodySpheres`), its knuckles as thick as the open palm (1.8 cm, the fist's 3.1) [D] | `ITEMS`, `hold`, `held`, `fk` (`curl`, `fingertip_*`), motion.js `bodySpheres` |

## Rotations and joint limits: `src/actor/math.js`, `src/actor/rig.js` - in use

| Source | Used for | Where |
|---|---|---|
| Shoemake 1985 | Quaternion slerp | `Q.slerp` |
| Grassia 1998 | Exponential map (rotation vectors) for joint parameters; swing limited by an ellipse, twist separately | `Q.exp`, `Q.log`, `paramsToQuat`, `clampParams` |
| Dobrowolski 2015 | Swing-twist decomposition [W, preprint] | `Q.swingTwist`, `Q.twistAngle` |

## Projection and depth order: `src/actor/project.js` - in use

| Source | Used for | Where |
|---|---|---|
| McCann & Pollard 2009 | Layer order decided locally where parts overlap, not by one global order (our reduction: z at the overlap point, topological sort, hysteresis [D]) | `project` depth order |

## Inverse kinematics: `src/actor/ik.js` - in use

| Source | Used for | Where |
|---|---|---|
| Tolani, Goswami & Badler 2000 | Analytic two-bone limb IK (law of cosines) steered by a pole / swivel direction [M via survey, construction W] | `twoBone` |
| (method) | A leg to a shoe-tip target (`legToTip`, the wall slide and the aerial near a wall): the knee's plane from the thigh's own bend side (its local x, as `ik.twoBone` builds it) - the knee's offset off the hip-ankle line turned at random for a straight leg, the knee 14 cm in a frame; the foot's pitch searched to 0.1 deg (by 2 deg the foot stepped as the target moved: at 1/10 the 90th percentile 5 100 -> 1 800 m/s^2); or the foot's world rotation given (`footR`) and only the knee solved [D] | `motion.js` (`kneeDir`, `legToTip`) |

## Idle, phase 2a: `src/actor/motion.js` (`IDLE`, `idle`) - in use

| Source | Used for | Where |
|---|---|---|
| Winter 1995 | Mechanisms: ankle strategy for antero-posterior sway (inverted pendulum about the ankles), hip load / unload for medio-lateral shifts [S] | `idle` sway and weight shift |
| Santos & Duarte 2016 (public data set) | Sway: centre-of-mass rms 4.7 mm for women >= 168 cm -> 0.28 deg; frequencies 0.20 Hz median, 80 % below 0.47 Hz [our computation from the data] | `IDLE.sway` |
| Duarte & Zatsiorsky 2000 | About two postural changes per minute in prolonged standing -> 30 s interval [M] | `IDLE.shift.interval` |
| Duarte & Zatsiorsky 1999 | Medio-lateral centre-of-pressure shifts of ~22 mm -> pelvis shift [M] | `IDLE.shift.pelvis` |
| Prado-Rico & Duarte 2019 | Two preferred load modes, ~50/50 and ~90/10 (hip-shot), women more asymmetric -> levels and their shares [M, D] | `IDLE.shift.levels` |
| Mendes et al. 2020 | Women at rest: 16.7 breaths/min, inspiratory duty cycle 0.41; more upper rib cage breathing than men [M] | `IDLE.breath.rateRest`, `inspShare`, `chestAP` |
| Blackie et al. 1991 | 36 breaths/min at the end of maximal exercise [M] | `IDLE.breath.rateMax` |
| Kaneko & Horie 2012 | Quiet breathing moves the chest wall less than a third of deep breathing -> depth x3 after exertion [M abstract, D] | `IDLE.breath.depthMax` |
| Takashima et al. 2017 | Chest wall per tidal breath: upper chest 1.9 mm, lower rib cage 2.8 mm, lateral 1.0 mm [M, seated men] | `IDLE.breath.chestAP`, `chestLat` |
| Attali et al. 2019 | Thoracic kyphosis -5 deg at maximal inspiration -> ~1 deg per quiet breath [M, D] | `IDLE.breath.spineExt` |
| Glaister et al. 2012 | Ventilation recovery time constant ~92 s after a sprint [M] | `IDLE.recovery.tau` |

## Gait, phase 2b: `src/actor/motion.js` (`GAIT`, `gaitParams`, `gait`, `gaitStart`) - in development (walking passes all its self tests; open: running toe dips 0.33-0.37 cm at 3.5-6 m/s, the walking centre-of-mass bob at 1.6 m/s, 7.7 vs 4.8 cm)

| Source | Used for | Where |
|---|---|---|
| Bruderlin & Calvert 1989 | Walking step frequency from speed and stature (sf = sqrt(60 v / (0.004 H))) [M] | `GAIT.walk.k`, `gaitParams` |
| (method) | The stance angles at contact, mid-stance and toe-off (measured at one speed per gait) are scaled in the thigh, with the knee flexion kept, so that the leg's excursion plus the foot's roll covers the measured stance share x the stride; the pelvis height follows the stance leg's angles [D] | `gait` |
| Johansen 2009 | Phase driven by the distance travelled; the next footprint re-predicted from the current velocity every frame until the foot lands; pelvis height limited by the stance leg's reach [M, thesis] | `gait` |
| Thorstensson & Roberthson 1987; Hreljac 1993; Kram, Domingo & Ferris 1997 | Walk -> run at 2.1 m/s, back at 1.9 m/s (Froude ~0.5) [M] | `GAIT.switchUp`, `switchDown` |
| Cavanagh & Kram 1989 | Running stride frequency ~1.40 Hz at 3.2-4.1 m/s [W, secondary] | `GAIT.run.freq` |
| Nilsson & Thorstensson 1987 | Stride frequency ~1.95 Hz at 8 m/s [M] | `GAIT.run.freq` |
| Weyand et al. 2010 | Ground contact 0.11 s at top speed -> stride frequency 2.17 Hz at 9.5 m/s [M, D] | `GAIT.run.freq` |
| Novacheck 1998 | Joint angles at contact and at peak swing knee flexion (walk 1.2, run 3.2, sprint 3.9 m/s), stance shares 0.39 / 0.365, pelvic tilt (walk ~11, run ~17-22, sprint ~19-24 deg) and its wave ranges, ankle plantarflexion at toe-off, heel contact at 3.2 / forefoot at 3.9 m/s [M, digitised] | `GAIT.*.ic`, `swingPeak`, `run.duty`, `tilt`, `swingPlantar`, `strikePitch` |
| Moissenet et al. 2019 | Walking key angles of a woman as functions of speed (regressions): hip at foot strike 27.7 + 6.8 / (m/s), hip at foot off -4.6 - 9.9, knee at foot off 34.8 - 4.1, swing knee peak 55.3 + 7.2 at 72.6 % - 2.5, foot off (stance share) 62.3 % - 7.3, mid-stance hip 3.2; foot flat at 6.2 %; peak hip extension -11.7 - 5.7 -> hip extension limit 25 [M, D] | `GAIT.walk.moissenet`, `walkAngles`, `gaitParams`, `GAIT.walk.heelRocker`, `rig.js` thigh limit |
| Chatzilazaridis et al. 2024 | Female sprinters at 7.8 m/s: leg 14 deg ahead and knee 31 deg at touchdown, swing knee 146 deg, 0.11 s contacts at 4.0 steps/s [M] | `GAIT.run.ic`, `swingPeak`, `run.duty` |
| Altman & Davis 2012 | Foot strike angle: rearfoot strike > 8 deg; women 20-29 y land walking at 20 deg and leave at ~70 deg [M, via the note] | `GAIT.*.strikePitch`, `walk.toeOffPitch` |
| Lake & Smith 2016 | Sprint first-MTP (toe) range 38-47 deg [M] | `GAIT.run.toeMax` |
| Kovše et al. 2025 | Female running pelvis: rotation range 14.2-17.0 deg, obliquity ~14-16.5 -> amplitudes [M] | `GAIT.run.pelvisYaw`, `obliquity` |
| Schache et al. 2002 | The lumbar spine counteracts pelvic obliquity and tilt (r = -0.84) [M] | `gait` spine side bend, lumbar tilt |
| Yang 2012 (thesis; Yang et al. 2013) | Women's walking pelvis rotation range 11 deg at 0.40 m/s, 19 at 1.47 -> amplitudes 5.5 -> 9.5 [M, W thesis] | `GAIT.walk.pelvisYaw` |
| Huthwelker et al. 2023 | Pelvis rotation most forward on the leading side at ~4 % of the cycle; spinal counter-rotation mostly mid / upper thoracic [M] | `GAIT.walk.yawPhase`, `gait` twist split |
| Smith, Lelas & Kerrigan 2002 | Women's pelvic obliquity range 9.4 deg -> amplitude 4.7 [M, W abstract] | `GAIT.walk.obliquity` |
| Molina-Rueda et al. 2014 | The trailing side drops in loading response (0-10 % of the cycle) [M] | `GAIT.walk.oblPhase` |
| Chung et al. 2010 | Thorax rotation 6.9 deg in space, 13.7 relative to the pelvis at 1.2 m/s -> thorax in space ~0.37 x the pelvis, opposite [M, D] | `GAIT.walk.thoraxSpace`, `gait` twist |
| Kahn et al. 2019 | Women walking 1.27 m/s overground: shoulder flexion mean 4, range 24.5; elbow mean 12, range 28 [M] | `GAIT.walk.armMean`, `armAmp`, `elbow`, `elbowAmp` |
| Kim et al. 2025 | Shoulder swing range +6 deg per m/s (25 -> 30 from 1.17 to 2.0 m/s, men) [M] | `GAIT.walk.armAmp` (speed slope) |
| Wagenaar & van Emmerik 2000 | Arms swing 1:1 with the stride above 0.8 m/s [M] | `gait` arm swing |
| Clark, Meng & Stearne 2020 | Running knee drive: peak thigh flexion 0.102 v + 0.273 rad (40 runners, 20 F); women 53.2 deg at 7.06, 60.6 at 8.06 m/s; peak ~75-80 % of the stride [M] -> swing keys at 7.8 and 9.5 m/s [D] | `GAIT.run.swingKeys` |
| Yegian et al. 2019 | Running elbow mean 92 deg; the arm most forward at the other foot's contact; the elbow starts to extend there [M] | `GAIT.run.elbow`, `elbowAmp`, `gait` arm phase |
| Macadam et al. 2018 (review): Mann & Herman 1985, Lockie et al. 2003 | Shoulder range ~50 deg at 4-6 m/s (acceleration), 118-135 at ~10 m/s; elbow range 67-84 at top speed [W, via review] -> amplitude tables [D] | `GAIT.run.armAmp`, `elbowAmp` |
| Otsuka et al. 2016 | Standing start: arm swing +45 / -51 deg (centred a little behind); first-stance centre-of-mass lean 25.5 deg vs atan(a / g) 27 [M] | `GAIT.run.armMean`, `GAIT.accTrunk` |
| Pontzer et al. 2009 | Running shoulder-girdle yaw 23.75 deg at 3 m/s, 17.5 with 1.2 kg per arm (-26 %: +0.075 kg m^2 per arm at the elbow cut the arm's swing); head yaw 6.1 deg (0.26 x the shoulders); shoulders ~74-94 deg behind the pelvis [M] -> the thorax yaw +-11.9 deg with free arms, +-8.75 with both loaded, in between by each hand's load; an item's arm swing share 1 / (1 + dI / (3 x 0.2 kg m^2)), dI = m x 0.44^2 + I_item (the arm's own I ~0.2, the grip 0.44 m from the shoulder; the bottle 0.75, the bat 0.62 -> 0.6), taking back 0.4 of the loss with the drive at speed; an empty hand swings freely (the user, 2026-12-16) [D] | `GAIT.load`, `GAIT.batArm`, `armShare`, `thoraxYaw`, `thoraxPhase`, `headShare` |
| Novacheck 1998 (running pelvis) | The swing side of the pelvis most forward at mid-swing; the opposite shoulder forward when the swing leg is most forward [M] | `GAIT.run.yawPhase`, `thoraxPhase` |
| Saunders et al. 2005 | Peak lumbo-pelvic rotation before foot strike in running [W, abstract] | `GAIT.run.yawPhase` |
| Folland et al. 2017 | Running trunk 10.3 deg more flexed than standing at 2.8-3.3 m/s (97 runners, 47 F), trunk pitch range 5.5 deg [M] | `GAIT.run.lean`, `trunkWave` |
| Paradisis et al. 2019; Nagahara et al. 2014 | Top-speed trunk lean 9-11 deg at contact, 6-7 at toe-off; upper trunk 14, lower 5 [M] -> 9 [D]; the trunk 45-73 deg in the first steps from blocks [M] | `GAIT.run.lean`, `GAIT.accTrunk` |
| (method) | The running swing's late keys move with the stance-scaled contact pose; a 6 cm clearance over the second half of the running swing, gone at contact (the foot comes down instead of skimming the ground); the trunk lean through a critically damped spring and at most 30 deg running (a trunk-only lean of 49 read as folding into the ground) [D] | `modeSetup` keys, `GAIT.run.clear`, `GAIT.leanFwd`, `leanOmega` |
| Cejudo-Alba et al. 2026 | Women's running vertical oscillation 8.25 / 6.97 / 5.60 cm at 2.49 / 3.25 / 3.81 m/s [M] | gait self test reference (`GAIT.run.bob`) |
| Kugler & Janshen 2010 | Push direction vs body lean r = 0.93 -> lean = atan(filtered acceleration / g) [M, D] | `gait` lean |
| Orendurff et al. 2004 | Walking centre-of-mass bob 2.7 cm at 0.7 m/s, 4.8 cm at 1.6 m/s [M] | gait self test |
| Perry & Burnfield 2010 | Heel, ankle and forefoot rockers of the stance phase [W, textbook] | `gait` `stanceFoot` |
| Novacheck 1998 (dorsiflexion) | The heel rises when the ankle reaches its stance dorsiflexion peak: walking +12 to +14.7 -> 15, running +29.8 -> 30; the ankle limit is 30 (loaded, knee flexed) [M] | `GAIT.*.dfMax`, `rig.js` foot limit |
| (method) | Seen slowed down (2026-12-15): the push-off's heel rise for a foot out of reach comes in over the tenth of the stance before its half (it jumped 16 -> 37 deg there); a start from standing lifts the foot behind from its drawn angles (the leg, the ankle, the toes) - it started from the gait's own toe-off, 19-24 cm away [D] | `gait` push-off, `gaitStart` (`stand`) |
| (method) | Seen slowed down (2026-12-14): the pelvis lowered to reach a foot, and the height a trailing leg held it at, are let go by critically damped springs (`GAIT.lowerOmega` 40/s) when that leg lifts off - they jumped 6.5 cm in a frame at every toe-off of a walk [D] | `gait` `lowerToReach`, `hwOff` |
| (method) | A start from a drawn pose (a landing, a start from standing): the pelvis's angles from that pose into the gait's over 0.2 s, before the legs are solved, so a planted foot stays where it is - the back aerial lands upright and a sprint's pelvis is ~19 deg forward, 7 oblique, 12 turned: the head moved 30 cm in a frame (the landing off a chimney into a run 112 000 -> 51 000 m/s^2 at 1/10) [D] | `GAIT.pelvisIn`, `gaitStart`, `gait` |

The hip extension limit is 25 deg (not Soucie's passive 18.1): Moissenet's female walking hip extension of -11.7 deg (lab)
at 1.4 m/s, -5.7 per m/s, with the ~11 deg pelvic offset gives ~23 deg from standing [D from M] - `rig.js` thigh limit.

## Terrain, phase 2c: `src/actor/motion.js` (`GAIT.foothold`, `footholdAt`, `envelopeAt`, `gait`) - in development

The gait asks the level one generic question, `input.ground(x, yNear)` (the top of the ground below x, or none), so it
works on any terrain the game supplies. The rules below are mostly our own [D]; only the ground alignment and the
footprint prediction come from a source. Checked on synthetic ground (`quality.js` `TERRAINS`: steps, slopes up to 25
deg, bumps, gaps) at 1.4-9 m/s: penetration up to 2.7 cm, pops up to 2.9 cm.

| Source | Used for | Where |
|---|---|---|
| Johansen 2009 | Feet aligned with the ground below them; the next footprint re-predicted every frame from the current speed [M, thesis] | `footholdAt`, `gait` swing |
| (method) | Footprint search (shifts up to +-20 cm) for heel and ball on the ground, slope at most 25 deg (the ankle's 30 deg dorsiflexion minus a margin), nothing under the foot above its line, toes supported; the swing floor as an envelope of the ground (k = 1.2 per cm, +-24 cm) so risers and edges become steep ramps; the support level as the line between the planted foot and the next footprint, followed by a critically damped spring with the line's slope fed forward; the swing foot dorsiflexes before it is lifted [D] | `GAIT.foothold`, `envelopeAt`, `gait` |
| (method) | The swing floor's envelope is continuous: the window's two ends count too, the ground there between the grid's points (the least of a continuous function over a moving interval is continuous; with the grid's points only, each that came into reach on ground steeper than k raised the floor at once). The swing's toes-up for clearance: the floor over the ankle's angle is one hump - toes up lower it while a point ahead of the ankle holds it, raise it when the heel does -, its top found by golden section instead of taken at the limit (over level ground before a 68 deg slope the foot snapped to 28 deg and its ankle rose 1.8 cm in a frame as the path dipped 0.1 cm under the floor) [D] | `envelopeAt`, `clearSwing` |
| (method) | A swing ankle raised over the floor after the IK keeps the foot's pitch from the swing's own place: the ankle takes the shank's turn, within its range (the leg nearly straight behind, 0.8 cm up turned the shank 5 deg; the ankle's turn held to its rate - 1 deg a frame at 1/10 - the toes went down with the shank and the ground pushed the ankle up again: 0.8 cm became 8 in a frame, the knee 4 cm, after the climb's top) [D] | `gait` (the swing feet after the IK) |
| Novacheck 1998 (dorsiflexion), rig foot limit | A heel rise also when the footprint's slope adds to the shank's inclination; an early toe-off when even the full push-off would over-dorsiflex the ankle [M, D] | `gait` `heelRise`, push-off |

## Game integration: `src/playground.js` (`animate`, `groundAt`; first in the rock-terrain demo's `app.js`) - in development

| Source | Used for | Where |
|---|---|---|
| Khobkhun & Thanakamchokchai 2023 | Women's standing 180 deg turns: head first, thorax +20 ms, pelvis +70-105 ms, feet +165-190 ms -> the head, neck and chest lead the body's turn (the shares and limits are ours) [M, D] | `animate` turn lead |
| (method) | Stopping: a foot in the air, or a planted foot more than 20 cm from the standing position, steps there (0.28 s, one after the other, overlapping 40 %) [D] | `animate` settling steps |
| (method) | Slow motion (rates 1/4, 1/10): the speed that picks the generator is measured from the drawn (interpolated) position, and the generators get the velocity interpolated between physics steps - from the physics box, most slowed frames have no step, and the mode flapped gait/idle 548 times in 3 s [D] | `animate` (`moved`, `rvx`, `rvy`) |
| (method) | Walk <-> climb (the user, 2026-12-15: no special slow-downs near slopes, only the hand-over smooth - `climbDecel`, `CLIMB_IN` / `p.ccs` and the ledge bridge `BRIDGE` removed): the climb's speed across is the rhythm's times the slope's cosine, its mean eased to the set one at the ground's acceleration both ways; the climb starts the frame the physics climbs (it had waited for the slope at the feet - the physics climbed first, slower, and the gait's foot was pulled back 24 cm); off it into the gait from the climb's own feet: the one standing - or done with its swing, waiting over the top - stands on, at the point of the stance its ankle's place to the hip gives (from the contact's `ahead` to the toe-off, duty x the stride), the other's swing goes on (from the standing feet the planted foot slid 30 cm back over 0.2 s and, left behind, lifted early: both feet in the air, the pelvis dropped 2.6 cm at the next contact); with both in mid-swing still from the standing feet (a foot 13 cm above the ground taken as standing pulled the pelvis 15 cm down in 10 ms) [D] | `step`, `animate` (the climb's exit), `gaitStart` (`planted`) |
| (method) | The ground for the climb averaged over 1.5 units (`surfaceSmooth`): the 2 cm occupancy cells make a 60 deg slope a staircase of 4 cm steps [D] | `surfaceSmooth` |
| (method) | A hand-over blend (`ubBlend`) starts from the last pose without the turn's lead in it (the lead is added after the blend: it doubled in the blend's first frame - a wall caught mid-turn, the chest 8.5 deg in a frame) [D] | `animate` (`ACT.leadAdd`) |
| (method) | The climb's speed it came with is the one the keys ask for - the walk's, or above the climb's the climb's - not the one she has (the user, 2026-12-16: walking to a slope's top she stopped and would not walk on): starting from a stand at a slope's foot or over its top it was 0, and where the ground under her is level (kA 0) the target with it; she stood in the climb pressing the keys [D] | `step` (`p.cin`) |
| (method) | The Crawler level (the user, 2026-12-16): walls, chimneys and rooms for the Crawler with her obstacles on the same ground - a house with a trapdoor up to an attic, a 2.56 m well (a 1.6 m one jammed the 2.1 m Crawler), a wall-jump chimney, a hall of shafts, steep ground, an overhang (a 45 deg slope over a half-round hollow), a cave with a chimney up out of it, a platform, stairs, a pit - the level helpers (`rect`, `stairs`, `stairsDown`, `overhang`) shared by the levels [D] | `crawlerLevel`, `#level3` |

## Jumps, landing, roll, phase 3: `src/actor/motion.js` (`AIR`, `air`, `LAND`, `landing`, `ROLL`, `roll`) - in use

Full tables in [notes/jumps_acrobatics_kinematics.md](notes/jumps_acrobatics_kinematics.md) (JAK) and
[notes/aerial_landing.md](notes/aerial_landing.md) (AL). The flight's shapes (tuck, fall, the arms up when falling),
the slide down a slope and the roll's keys past the feet phase have no source [D].

| Source | Used for | Where |
|---|---|---|
| Majkowska & Faloutsos 2007 | Take-off and landing poses barely change with effort, only the timing: adapt a jump by retiming it [M via AL 2] | `air` schedule (tExt, tLand) |
| (method, AL 2) | The game's impact speed maps to a real drop height with the same fall time, h = 4.905 (v / g)^2 m [D] | `landing` |
| Mkaouer et al. 2014; Prassas et al. 2012 | Back tuck take-off: hips fully extended (179-186 deg incl), arms high (shoulder 115-162); flight 0.49-0.63 s [M] | `AIR.legs.ext`, `AIR.arms.ext`, `AIR.flip` |
| Panoutsakopoulos 2025 | Running take-off (women's high jump): the swing knee 77 deg incl (~103 flexion) at take-off [M] | `AIR.legs.extLead` |
| Mancini et al. 2022 | Landing initial contact: hip 26-52, knee 22-28, ankle plantarflexed 16-19 deg; trunk 6-22 deg forward [M] | `AIR.legs.land`, `AIR.lean.land` |
| Verniba et al. 2017; Pollard et al. 2010; Mancini et al. 2022 | Peak knee flexion vs drop height: step-offs 0.22-0.44 m natural 51-67 deg; female drops 0.31-0.53 m 80-100 [M] | `LAND.knee` |
| Dai et al. 2020 | Parkour landings 0.9-2.7 m: squat knee peaks 116-134 deg; contact to deepest 170-225 ms stiff, 290-380 ms squat; rolls keep the horizontal speed, feet -> hands -> back, hip flexed 36-67 at contact, knee to 115-121, ankle dorsiflexed 33-37 [M] | `LAND.knee`, `LAND.tPeak`, `ROLL` |
| Puddle & Maulder 2013; Ha, Ye & Liu 2012; Croft & Bertram 2017 | A roll in the direction of travel from ~0.75 m equivalent drop with horizontal speed; rolls get likelier with height [M, D] | `ROLL.h`, `ROLL.v` |
| Groen et al. 2007 | Rolling after impact lowers it; the arm is not needed -> she rolls over the shoulder holding the bat (and then the bottle) [S, abstract] | `roll` |
| (method) | The wall slide's entry (`WALL.enter`, 0.15 s): the shoe tips from where the last pose had them (relative to the box) to their places on the wall, on its open side all the way; the foot's pitch, the toes and the knee's plane (from the knee's own direction) blended in; the pelvis's angles and the root's place relative to the box too; a turn left from the air goes on to upright in the slide itself - out of the aerial a leg went through the wall, and the catch moved the hands 16 cm in a frame (the chimney's catches 66 000 -> 14 000 m/s^2 at 1/10, 10 800 -> 2 300 at 1/4) [D] | `wall` (`st.prev`, `st.from`), `legToTip` (`pole0`, `w`) |
| (method) | Into the air (a jump, off a wall) the pelvis blends from the last pose with the limbs and the spine, and the root keeps its place relative to the box along it too (off a wall the pelvis turned 6 deg in a frame, the hands 9 cm) [D] | `airStart`, `air` |

## Front aerial (key C, for testing) and the back aerial off a wall jump, phase 3: `src/actor/motion.js` (`CART`, `cartStart`, `cartwheel`) - in development

A walkover in the air without the hands (the user, 2026-12-15: the legs straight, the arms bent in, in the profile -
not the first try, a cartwheel turned a quarter toward the viewer). The identifiers keep the first try's name.

| Source | Used for | Where |
|---|---|---|
| Prassas et al. 2012 | Front aerial walkover (1 elite gymnast): the thighs 145 deg apart at the take-off, 116 at the landing; the knees straight at the take-off, ~21 deg flexed at the landing; flight 0.34 s [M via JAK 5] - here the hip's range gives ~120 deg in the flight, the back arched along the kick leg | `CART.legs` (`lead`, `back`, `landKick`), `CART.arch` |
| (method) | The turn about the lateral axis (pose.spin, as the salto's), planned on the predicted landing to be round at it (slow - fast - slow; `T2` 0.03 s left, ~1 deg): a landing at 340 deg with the rest turned on top of the gait turned the body about the pelvis and moved the planted foot 45 cm [D] | `cartwheel` (`st.s`), `CART.T2` |
| (method) | The foot ahead pushes off, the one behind kicks up and lands first, down under her (the body brought down onto it, at most 25 cm - placed by the centre of mass it hung 19 cm up); the other comes down to a running knee drive (GAIT's swing keys: thigh 59-66 deg at 7.8-9.5 m/s, knee ~70). It ends at that landing - the drawn box down too, a physics step behind - and the gait starts as from a jump: the kick foot half way through its stance (`at` 0.5), the other leg's swing going on from its knee drive (`gaitStart` `foot`, `swingU`: the swing's keys from there). Tried first: the aerial went on through the walkout (the kick foot pinned, the body down onto the lead foot), but the gait could not start from where the lead foot came down - it slid 30 cm or the legs jumped 37 cm [D] | `cartwheel`, `gaitStart`, `gait` (`f.u0`), `playground.js` |
| (method) | Toward the landing the pelvis and the trunk go back to the take-off's (the run's lean and pelvic tilt - the gait's at the landing: blended afterwards, the pelvis carried the legs and the planted foot moved 34 cm), the hips flexed by as much as the pelvis leans (it carries the legs: the kick foot had landed 47 cm behind the hips); not before the split (at the take-off the drawn box is still down and the landing looked immediate: 35 000 m/s^2 at 1/4) [D] | `cartwheel` |
| (method) | Its start blends every joint from the last pose over 0.08 s - the pelvis, the hands, the clavicles and the toes too (left out, the head moved 22 cm and a foot 29 cm in the first frame: 20 000 -> 4 100 m/s^2 at 1/4) [D] | `cartStart`, `CART_REST` |
| (method) | Its end: the kick foot's contact - the drawn box down too (it is up to a physics step behind) or 12 ms on the ground; the ground under the box's middle (rough ground: not where she stands) kept it going on the ground up to 0.15 s, skating (the user) - now 1 frame at 1x, 3 at 1/4. The kick foot reaches the drawn box's bottom [D] | `cartwheel` (`contact`, `inp.lag`) |
| (method) | The kick foot flat on the ground for the landing (its ankle by the secant, to the ground's slope between heel and ball), as the next generator stands it: landing on its toes (45 deg), the idle put the sole down at once - the ankle and the pelvis 10 cm lower in a frame (1/10: 43 000 -> 23 500 m/s^2) [D] | `cartwheel` (`wLand`) |
| (method) | Landing in place: the leg up at its knee drive steps down onto its place in 0.22 s (set at once, 22 000 m/s^2 at 1/4), the pelvis carried from the aerial's height; a start from it takes the feet as drawn, and the swing starts where the foot is drawn - in the middle of a turn the leg's angles lost the foot's place, 37 cm in a frame (`f.loW`, gone by half the swing) [D] | `playground.js` (cart exit, `ACT.lastFeet`), `gaitStart`, `gait` (`f.loW`) |
| (method) | Off a wall jump (the user: backward, turning the other way - to catch the other wall): from the wall she faces, the turn backward away from it, a half twist about the body's long axis at its top (upside down: 30-70 % of the turn) to face the way she flies. The turn is in the picture's plane (`pose.wspin`, before the yaw in the rig) while the yaw twists her; with the twist at the top the legs come round as in the front aerial - the leg extended behind lands first, the other ends at the knee drive - so the same legs, the flexed one leading over the top from the wall. No source on the twist's timing [D] | `CART.twist`, `cartStart` (`back`), `cartwheel`, `rig.js` (`wspin`), `spinOf` |
| (method) | Planned on the wall across too (`wallT`: when the box, flying on ballistic, would have a wall beside it): the turn done by then, upright and facing it. Sooner than `tFlip` (0.4 s, a chimney: 0.2 s) no aerial - the plain wall jump, turning to face it: mid-turn, head first, she reached the wall and the turn unwound (22 000 -> 10 000 m/s^2 at 1/4) [D] | `CART.tFlip`, `playground.js` (`wallAhead`) |
| (method) | Its end in the air (`tMax` 0.6 s, a wall across): the air's fall takes over only with the landing at least `AIR.tLand[0]` away - else the aerial lands itself (0.04 s before a landing the air's feet came down unprepared: 83 000 m/s^2 at 1/4); its landing legs come in whenever the landing nears, not only when planned on it (gated, they came in at once: 65 000 -> 15 800; the run's aerial 10 300 -> 5 200 at 1/4, 59 000 -> 29 000 at 1/10) [D] | `cartwheel` (`wLand`, `st.done`) |
| (method) | The predicted landing filtered (0.08 s, counting down meanwhile): over a chimney's tops it jumped between a top and the floor below (0.25 <-> 0.65 s frame to frame), the turn's rate with it: 168 000 m/s^2 at 1/4 [D] | `cartwheel` (`st.tl`) |
| (method) | The arms bent in to the body with the bat and the left hand (it held the bottle until 2026-12-16; the user: no hands yet - a support on the bat's fist later, for slow movement); no source [D] | `CART.arms` |
| (method) | A wall ahead (the box's side over its speed toward it, within 0.16 s; the wall measured at the pelvis's, the knees' and the tips' heights): the shoe tips to their wall-slide places, on its open side, by the same IK as the slide; the foot turned in the picture's plane toward the slide's pitch - by less as it points at the viewer, half way through the twist, where a pitch seen from the side means nothing - the knee's plane from its own. The weight eased in ~0.05 s and a foot's place kept past the wall's top (over the top it fell 0.13 -> 0 in a frame) - the split's leg went through the wall before the slide began (64 000 -> 9 000 m/s^2 at 1/4) [D] | `cartwheel` (`inp.wall`, `st.wW`, `st.wsx`) |
| (method) | Out of a wall on either side - the one she leaves too (the lead leg, up in front, went into it at the take-off): a shoe tip past a surface held on it, the foot's world rotation kept and only the knee solved; let go in ~0.05 s as the wall's top passes [D] | `cartwheel` (`inp.wallBack`, `st.push`), `legToTip` (`footR`) |
| (method) | The kick foot flat for the landing: a step between heel and ball steeper than a foothold's `maxSlope` (a platform's edge, the ball over the drop) is no slope - the higher side's surface is; the slope followed in 0.05 s; the secant takes a step only if it brings heel and ball nearer their line (probed past the ankle's range its slope was ~0: the foot turned 110 deg in a frame, the toes down, 0.05 s before the landing) [D] | `cartwheel` (`st.gk`) |

## Slope (the climb), phase 3: `src/actor/motion.js` (`SLOPE`, `slope`, `slopeStart`) - in development

One generator for any steep slope, every value a smooth function of the slope's angle (it replaced the first `climb`, a
lattice of holds, removed 2026-12-14). The body rides on the surface smoothed by a Gaussian; the feet are planted in the
world and swung to predicted holds; the right hand stabs the bat's knob into the slope as a dagger, the empty left hand
holds out for balance and on the steepest steps its palm on the slope (until 2026-12-16 it carried a bottle; an item in
it is still carried - `SLOPE.carry`). Most numbers are our own [D]; the sources give the shapes and the rules below. Measured (rate harness,
world joint accelerations): the climb's largest at 1x 1.2-1.9 thousand m/s^2, at 1/4 4.4-11 thousand (one event at the
top of the Test level's 60 deg slope).
With the playground's climb rhythm (`src/climbRhythm.js`, 2026-12-14) the phase runs on in time and the body's speed
follows it (a push per step); the generator then takes the phase, the cycle's length and the body's distance ahead from
the physics (`cyc`) instead of following the distance.
The whole body (`SLOPE.body`, 2026-12-14, the user: a relaxed climb, the trunk moving): the trunk pumps once a step with
the rhythm's push (flexed over the foot that touched down, upright in the push), the weight goes over the standing foot
(the pelvis drops on the swing side, the spine bends to the standing foot, the pelvis moves over it), the pelvis turns
with the legs and the chest against it and toward the reaching bat hand, the neck and head take most of it back (the
gaze up the slope) - the patterns of walking and stair ascent, all amplitudes [D]. The left arm (`SLOPE.carry` with an
item, `SLOPE.free` empty) hangs from the shoulder with the forearm forward (the elbow down, not back), swings with the
right leg (contralateral, as in walking), goes out and up as the holds get fewer and against the trunk's side bend, and
follows its place through an underdamped spring (with the bottle 2.6 Hz; empty 2.9 Hz - a hanging arm as a pendulum,
sqrt(m g d / I), its m d from 1.17 to 0.73 kg m and its I from 0.4 to 0.2 kg m^2 without the bottle; damping 0.55) - all
[D]. On the steepest (with the stab) the empty hand's palm steps on the slope with the right foot, the knob with the
left - the two diagonals of a crawl (the user, 2026-12-16) [D].
The limbs move her, they are not pulled along (2026-12-15, the user: the limbs were dragged). Measured before: low on
the slope the hips left a leg ~4 cm of room for a 56 cm stance, planted shoe tips slid up to 35 cm (50-67 cm in the
default course), and the knob - held from a shoulder 67-84 cm off the slope, the arm reaching 69 cm - slid 9-18 cm
through the air at the arm's full stretch. Now [all D]: the hips stand higher (`SLOPE.hip`: the leg's vertical ~85
cm, the hips about over the feet), a foot lands in the middle of the leg's room (`stanceUp`, `topGap`); the playground
shortens the cycle to the room (`ClimbRhythm.cycle(u, V, room)`; first at the same cadence, slower on the steepest -
1 m/s set: 60 deg 0.81 m/s, 68 deg 0.67 -, then, the user: the climbing speed could not be edited, the speed the one
set and the cadence quicker - on long slopes, 1 m/s set: 2.1 steps/s at 45-55 deg, 2.5 at 60, 3.0 at 68; 3 m/s: 5.4 to
7.9); a planted foot leaves before the body would drag it out of reach. The knob is stabbed only where the arm reaches the slope (`stabOn`: from 59 deg, off below 56, followed in
time; below she walks up with the bat at her chest), the spine leans into it 14 deg more (`body.stab`; not the pelvis:
its tilt is the legs' room), its hold within `handReach` of the arm's length from the shoulder, and it leaves at 0.96.
Measured: planted tips <= 1.7 cm on long 45-68 deg slopes (the first step from a run settles 5-6 cm into its hold),
the knob <= 0.6 cm. The legs' IK keeps the hip inside its swing ellipse (rig.js `clampParams`: flexion and abduction
together): deep in a step the knee went out past it, the fk drew the foot 14 cm short of where it was solved, and the
swing landed short - the knee is turned in toward the leg's plane until the hip allows it, the IK reports the foot as
drawn, and a swing lands once the foot is there (at most `landWait` 0.15 s) [D]. Measured at 0.5-3 m/s set: planted
tips <= 1.3 cm on long 45-68 deg slopes, <= 3 cm on the default course; the knob <= 0.9 cm.

| Source | Used for | Where |
|---|---|---|
| Flash & Hogan 1985 | Minimum-jerk paths (the quintic) for the swinging feet and the stabbing hand, between where they left and their predicted hold [M, model] | `mjS`, `mjB`, `mjV`, `swingAt`, the hand |
| Mountaineers / AAC snow climbing course material | Crampon technique by steepness: flat-footing (the whole sole on the slope) up to ~40-45 deg, front pointing (the shoe's front on the slope, the sole level) above -> the foot's pitch goes from flat to level between 40 and 55 deg [W, course material; D] | `SLOPE.pitch`, `target` |
| Seifert et al. 2014 | Ice climbing (7 experts, 7 beginners, 30 m icefall): tools and crampons placed in alternating upper/lower-limb patterns, experts varying them with the ice [M] -> one fixed pattern here: the stabbing hand moves with the opposite foot, a little ahead [D] | the hand's phase (`handLead`) |
| MacLellan et al. 2012 | Adults crawling on hands and feet at several speeds and inclines: interlimb coordination like other quadrupeds' [M, abstract] -> the right hand paired with the left foot [D] | the diagonal hand-foot pairing |
| Cavagna, Thys & Zamboni 1976 | Running: the forward speed falls after the touchdown and is won back in the push, fastest near the toe-off [M, general knowledge of the paper] -> the climb rhythm's default push through the stance, slowest at the touchdown | `src/climbRhythm.js` |
| McFadyen & Winter 1988 | Stair ascent: weight acceptance, then the pull-up in early single support raises the body [M, general knowledge of the paper] -> where to put the push when both feet are down part of the step | `src/climbRhythm.js` |
| von Mises distribution (the circular normal) | A smooth periodic pulse with one sharpness parameter and a closed-form mean (e^-k I0(k)) -> the push's shape, normalized so the average speed is exact | `src/climbRhythm.js` |
| Nicholas (soft IK) | Soft reach: a target nearer the leg's length than 6 cm comes in exponentially, so the knee straightens without a snap; we also apply it inside, to the knee's flexion limit (138 of 142 deg) [W, practitioner; D] | `softReach` |
| (method) | Critically damped springs for every target that can jump (the predicted hold's x, height and pitch, the arm's weight `kArm`, the pelvis lift); the swing waits where the hip cannot flex further (held in the world, let go by a spring); the knee's pole square to the hip-ankle line, kept from the last frame where the leg is folded; the swing leg's hip and knee approach their limits softly; the arms blended in joint angles (two rotations ~180 deg apart left the joint's range half way, and the range's clamp jumped); the left arm blended in place (wrist, elbow side) before its IK [D] | `slope` |
| (method) | The entry from walking (the user, 2026-12-15: going into the half squat the legs go on and the trunk waits - it is not lowered toward the folding legs): over `enterT` (0.3 s, kE a smoothstep) the pelvis, trunk and limbs from the last pose; the pelvis, where it was ahead up the slope or higher than the slope's own place, slows to a stop from its speed in ~`waitT` (0.3 s; at 0.12 it stopped in a stride) and waits there (a polynomial soft maximum, exactly the larger outside a band 20 cm across and 40 cm up, `waitK` - 3 cm wide, seen slowed down it went from waiting to climbing at 2 m/s in 0.05 s; the pelvis's bob kept through it; its own excess at the entry - 0.45 cm, a nearly straight knee bent 9 deg less, 3.4 cm in the first frame - carried away over kE) until the slope's place is past it; lowered while a swing near its end cannot reach its hold, at the rate of what it lacks (`waitDrop` 0.1 s - held up, a swing hung 9 cm above its hold for `landWait`, landed with its knee jumping 4.5 cm and left the next frame). The feet: their toes as drawn (`toeT` 0.2 s), the drawn ankle's offset from the climb's own (over kE), the soft reach and the swing leg's soft joint limits brought in over kE (the gait's planted leg, lifted at once where the climb's cycle has it in the air, was at its hip's extension: softened at once, the foot moved 5 cm), the swing's ground lift plain at its start (the softplus lifted a foot on the ground 1 cm in its first frame) [D] | `slope` (`placeRoot`, `toeOf`, `ankOffOf`, `softReach`, `legTo`, `swingAt`) |
| (method) | The walk and the climb as one rhythm (the user, 2026-12-15: into the climb and out of it smoothly, not fighting for balance - the entry did several meaningless frames): by the slope's angle under the body (kA, a smoothstep over `walkA` 8-30 deg; the physics reads the last frame's) the climb is the walk's or its own - the cycle's length, rate and stance share (the gait's own at the speed along the path, `gaitCycle`, blended with the climb rhythm's: at the entry the climb's cycle had a 26 % stance and flight phases; the walk's at the speed across the slope instead of along it, the cadence jumped 15 %), the rhythm's push, the pelvis's bob (the walk's highest in mid-stance, the climb's lowest), the swing's lift (`liftWalk`), the soft reach's band (`softWalk` 1 cm: the climb's 6 cm pulled the walk's nearly straight planted leg off its hold), the touchdown (the walk's half the stance and `walkAhead` ahead of the hip, measured across - along the slope from the foot point the first step landed 32 cm beyond the climb's own and the next beside it; the climb's in the leg's room) and the arms (the gait's swing under the climb's carry: the bat stood up at the chest at the first step). The leg's room shortens the blended cycle only as the climb comes in (over the first 0.3 of kA: a flat cap jumped the cadence 14 % in a frame). The pelvis no higher than the planted legs reach, softly (a softplus 1 cm wide, the leg's length less 0.7 of the band): in the walk always, in the climb only while one foot stands alone and near the walk (at kA 1 it sank the pelvis 31 cm mid-climb), easing back over 0.08 s; near the walk (kA < 0.9) a planted foot does not lift at its stance share while the other is still in the air (both were up: a leap) - in the climb itself such a foot was let go by its reach 12 % of the cycle late, a jerk at the knee; a planted foot out of reach (the drawn ankle's offset counted, the thresholds eased by kE and kA) leaves and the legs are solved again in the same frame (its toes on the hold, the pitch search moved the ankle 15 cm). Off the climb near the walk the gait goes on at the climb's phase and each swing's progress (`gaitStart` `phase`, `swing`); onto it the physics' climb clock runs at its rate from the entry's frame (set as the last step's and the next one's at once, the phase stood until the next step - 5 frames at 1/10 - and the feet started with a jerk) [D] | `SLOPE.walkA`, `slope` (kA, the reach drop, `placeRoot`), `gaitCycle`, playground `climbRate`, `climbCyc`, the climb's entry (`p.ra`), `gaitStart` (`phase`, `swing`) |
| (method) | The empty hand on the steepest (2026-12-16): the palm's steps as the knob's - one shared stepper (`handSteps`: the hold predicted for the touchdown and pulled within reach, a critically damped aim, a minimum-jerk path lifted by a bell, planted while down, let go as the shoulder goes out of reach); the palm laid flat (fingers up the slope, palm into it) by coordinate descent over the wrist's flexion and deviation and the forearm's twist within the joints' ranges and 900 deg/s (`layPalm`, the descent shared with the knob's `solveBat`: `descend`), its wrist 2.2 cm over the slope and 5.5 cm below the palm's middle (the hand's centre of mass 5.9 cm from the wrist, de Leva [M]); the fingers' curl down to 0.15 while it stands, out and back in across the swing; the trunk twists and the left clavicle rises and protracts with its reach as with the knob's, the other way. Slowed down (1/4 x, 1/10 x on a 65 deg slope, world accelerations): a hard reach clamp stopped the wrist dead as its target left reach (2000 m/s^2) - now a soft one, from 0.92 to 0.98 of the arm's length, shared with the knob (`withinReach`); a single elbow pole put the upper arm past the shoulder's elliptic range and the clamped arm left the wrist 11 cm behind (1600) - now `armToWrist` with the elbow out 1.2, as the knob's arm (a ladder of turn-outs 0.6 / 1.2 / 2 switched between them as the palm swung past the shoulder: 2500), biased toward the last frame's elbow, and the wrist kept softly no nearer the shoulder than 0.33 of the arm (13 cm asked the elbow for 155 deg, past its 150); the climb's surface sampled every 1/8 unit and now interpolated between (rounded, a moving hand stepped 1 cm every third frame at 1/10 x: 4300). After: climbing left 600 / 1200 m/s^2 at 1/4 / 1/10 (the bottle hand: 1000 / 4100), right - the far arm - 1500-2000 / 5500 (the bottle hand: 9600 / 60000; the knob's own 4800-7700 / 15000-60000, as before) [D] | `SLOPE.free`, `SLOPE.palm`, `slope` (`handSteps`, `layPalm`, `descend`, `withinReach`, `sf`), `armToWrist`, playground `animate` (the curl followed over 0.08 s) |
| (method) | The wall slide with an empty planted hand: the palm on the wall instead of the forearm - the wrist 2.2 cm off it, the fingers up, curled to 0.2, laid by `layPalm`; the free arm's forearm twisted out of the way only if its hand holds something [D] | `WALL.palm`, `WALL.curl`, `wall` |

Not used: Naderi et al. 2017 (climbing movements found by optimisation over holds) - an offline search, too slow per
frame and built for a wall with holds, not a continuous slope.

## The Crawler: `src/crawler/crawler.js` (`GAIT`, `gaitParams`, `FOOT`, `foothold`, `DRIVE`, `step`) - in development

The second player (Tab): a 195 kg quadruped robot on four sprawled spider legs, carried by its legs on floors, slopes,
walls and ceilings and steered by the keys (the user, 2026-12-15).

| Source | Used for | Where |
|---|---|---|
| Hildebrand 1965 | The lateral-sequence walk: the legs' offsets in the cycle (trailing left 0, leading left `lag`, the right ones half a cycle later) [M] | `offsets` |
| McGhee & Frank 1968 | The regular crawl: statically stable needs duty >= 0.75, and from 0.75 to 0.83 only the lateral sequence is; the support polygon (the sway toward the standing feet before a lift) [M] | `GAIT.dutyWalk`, the sway |
| Griffin et al. 2004 | The walk-trot change near Froude 0.35 (horses) [M] | `GAIT.frTrot`, `gaitParams` |
| Alexander 1976 | Stride length by dynamic similarity, lambda / h = 2.3 Fr^0.3 [M] | `GAIT.strideK`, `strideE` |
| Raibert 1986 | The neutral point: a swing lands half the stance's travel ahead of the leg's neutral place [M] | `aim` |
| Flash & Hogan 1985 | The minimum-jerk swing path [M] | the swing (`ease.mj`) |
| Kabsch 1976 | The body's place and roll: the weighted rigid fit of the legs' neutral feet onto the feet's support (in 2D) [M] | `Rock.actor.math.fit2`, the body |
| Bretl 2006 | A climbing body moves only within its holds' reach (the free-climbing robot's stances); our reduction: at least two standing legs within 0.92 of their reach [M, reduction D] | `DRIVE.keep`, the drive's clip |
| Hirose et al. 2009 | The sprawled leg of the TITAN walking robots: a hip yaw, the femur rising outward to the knee, the tibia falling to the foot [W, design] | `build`, `STANCE` |
| (method) | The procedural spiders' foothold casts (game practice): a ray down under the place, the line from the hip, an arc about the hip from the leg's way out round toward under the body - the level round a convex edge [W, practitioner] | `foothold`, `Rock.actor.surface.arc` |
| (method) | The legs' fold (femur less tibia, +10 cm): a foothold no nearer the hip where the foot comes down (+12 cm, the soft zone) and on its leg's side of the hip (a hind foot slid past a stair's step was put 35 cm before its hip); a standing leg nearing the fold lifts; a swinging foot nearing it is moved out in depth (the leg abducted, its drawn path kept) by a polynomial smooth max - pushed out in the plane, every way along a wall 15 cm from the hip turned over as the foot passed, 41-73 cm jumps. A swing's target re-aimed after 1/4 of it goes to a foothold more than 0.25 of the reach away only if its own is gone, follows the aim through two first-order filters (one stepped the foot's speed, 1 600 m/s^2 at 1/10), and settles onto the surface by the touchdown [D] | `foldR`, `outOfFold`, `aim(keep)`, `GAIT.jump`, the swing |

Measured (largest acceleration of any joint, m/s^2; IK miss; a foot inside the level): the Test level from the start
at 1 m/s, 15 s: 1x 297, 0 cm, 0.7 cm (before the fold rules 770, 8.4 cm, 8.4 cm); 1/10x 8 s: 573 (4 235). Flat at 1x
155-202, 1/4x 235. The room (floor -> wall -> ceiling -> round a slab's end): 1x 1 059, 5.8 cm (3 300-7 400 on the
way; 1 361 and 18 cm before the leg-carried body), 1/4x to the ceiling 1 761 (the knee at the floor -> wall corner,
the leg near folded). A ledge's face down 221, a well's wall down and back up 246, a 30 u chimney braced and climbed
2 016 (the knee), let go on a ceiling: falls and lands, 1 938 at the impact.

## Shared surface queries: `src/actor/surface.js` - in use

| Source | Used for | Where |
|---|---|---|
| (method) | The level as a 2D occupancy profile asked through solid(x, y): the surface along a line (0.5 u steps, halved four times - the playground's `surfaceAt` is it along the vertical), its normal from two side lines' chord and its bend (an edge, a step's corner), a ray, leaving the level, the arc cast (its radius to the arc's start checked: from under a slab the arc started over it and met its top) [D] | `line`, `along`, `ray`, `leave`, `arc`; her feet and climb, the Crawler's feet and case |

## Quality checks: `src/actor/quality.js` - in use

| Source | Used for | Where |
|---|---|---|
| Balasubramanian et al. 2012, 2015 | SPARC, the spectral arc length of a speed profile (fluidity); reaching ~ -1.6 [M] | `sparc` |
| Hogan & Sternad 2009 | LDLJ, the log dimensionless jerk (catches pops that SPARC does not) [M] | `ldlj` |
| (method) | Synthetic terrains and the terrain measures: penetration (the shorter of vertical and horizontal depth), hover of a planted pivot [D] | `TERRAINS`, `scenario` |

## Style layer: `src/actor/style.js` - in use

| Source | Used for | Where |
|---|---|---|
| Lasseter 1987 | Follow-through and overlapping action; exaggeration [principles] | `apply` springs, exaggeration |
| Neff & Fiume 2002, 2003 | Tension (low stiffness: lag and overshoot), succession (outer joints start later), amplitude edits; the spring frequencies, damping ratios and the 0.3 exaggeration are our choices [D] | `STYLE`, `apply` |

## The bat swing: `src/actor/swing.js` (`SWING`, `update`, `pose`, `bat`) - in development

An overlay over the generators' pose after the style layer: J / X swings, the arrows aim it, held longer it is stronger
(the user, 2026-12-16). It owns the trunk's and the pelvis's turn, the arms and the head; its weight fades it in and out.

| Source | Used for | Where |
|---|---|---|
| Milanovich & Nesbit 2014 | The female college softball swing: the centre of percussion 19.7 m/s at impact, the bat's swing velocity peaking at impact (29.6 rad/s), the grip's speed peaking 74 ms before it (6.16 m/s) and 3.59 m/s at it (the wrists release the bat); the bat's plane 5-18 deg and the grip's 16-24 deg below the horizontal, the bat in its plane from 70-95 deg before impact; the centre of percussion at 0.683 of the 0.838 m bat [M] | `SWING.wC` (the full charge's 1650 deg/s), `mB`, `mA`, `drop`, `cop`, the plane, the fitter's speed goal (17 m/s full) |
| Genevois et al. 2015 (review; Stepien et al. 2011, Fanchiang et al. 2013, Akutagawa & Kojima 2005, Reid & Elliott 2002 read through it) | One-handed against two-handed strokes: from the backswing's end to contact the shoulders turn 30-59 deg and the hips 19-33 one-handed, 71-85 and 43-59 two-handed (women: 59 / 33 against 85 / 43); the two-handed stroke's speed comes from the trunk's turn, the one-handed's from the arm's longer radius; the shoulders turned past the hips at the backswing's end [M, S] | `SWING.two` (a strong swing two-handed), the keys' `pel` and `ch` (the load's coil and the turn to contact) |
| Welch et al. 1995 (through its secondary summaries) | The pelvis's turn leading the batter's swing, ~714 deg/s just after the front foot's landing [S] | the pelvis's turn first in the strike |
| Fleisig et al. 2013 | Batting: the trunk's separation (the chest against the pelvis) peaks at 46 ± 9 deg, in the follow-through after contact [M, abstract] | `sep` (the separation's soft limit, 30·tanh), the keys' `ch - pel` within 45 |
| Putnam 1993 | Striking as a proximal-to-distal sequence: each segment starts and peaks after the one it hangs from, the last fastest at contact [S] | the strike's timing (pelvis 0.45, chest 0.55, hands 0.61 of the time to contact, the bat last) |
| Hubbard & Seng 1954 (through Schmidt & Lee) | An elite batter's swing ~160 ms from its start to contact [S] | `SWING.Tc` (0.1-0.3 s, from the arc and the speed) |
| notes/anthropometry.md section 8 | The batter's handle across the fingers' bases, 20-30 deg toward ulnar deviation [D] | `SWING.grip` (-50 deg: from the carry's palm grip to the finger grip as the swing comes in), `batGrip`'s `add` |
| Flash & Hogan 1985 | The minimum-jerk move: the pelvis's, the chest's, the weight's and the free hand's way in the strike, two overlapping ones each (load -> contact, contact -> finish), the pelvis's peaking at 0.45 of the time to contact, the chest's at 0.55 [M] | `strikeAt` (`seq`) |
| (method) | The swing's plane from the aim (psi: a batter's about her vertical axis near forward, an overhead one - a serve, a chop - in the picture's plane for up and down); its keys - six families by aim, each a load at no and at full charge, a contact and a finish one- and two-handed - fitted by simulating a full charge, a tap and half way at the family's aim and halfway to its neighbours: every frame within the joints' ranges, the bat clear of the head, the trunk and the legs, the bat's speed at contact near 17 / 13 / 9 m/s (full / half / tap) and the hands' under 8 m/s; the arms solved on the body at full weight and blended with the base joint by joint, so the way in and out is between two reachable poses; each arm's two free angles (the hand's roll about the handle, the elbow's swivel about the shoulder-wrist line, within 170 deg) searched from the last frame's for the least squares of the excess over the joints' ranges, no wider in a frame than 3600 deg/s allows and polished by Newton steps, so the answer is the same at 60, 120 and 600 frames a second (slowed down 1/10 x the sum of the excesses and the search's grid jerked the bat, 14 000 m/s^2); a frame longer than 1/120 s solved first for the targets on the way from the last frame's, at most 1/120 s apart (at 60 Hz the search from the last frame's alone crossed to another answer: the hand's roll 64 deg in a frame, the arm 10 deg past its range); the keys fitted again with the arms' error at contact in the goal (the air chop 4.3 -> 0.0 deg) and its largest excess weighed more (15.9 -> 7.5 deg) [D] | `planeOf`, `SWING.keys`, `keysFor`, `strikeAt`, `pose`, `holdArm` |
| (method) | In the air the body turned against an overhead swing (`airSpin`) is the body the arms are solved on too, through the way out (it was dropped from it as the recovery began: both arms over to another answer in a frame, 23 600 m/s^2 at 1/10 x) [D] | `pose` |

## The ball, its pitch, the hit and the prediction: `src/ball.js`, `src/playground.js` (THE BALL), `swing.look`

The Crawler pitches a ball in front of her (B); she hits it with the bat; winding up as it comes, the path a release
now would send it on is drawn with every bounce (the user, 2026-12-16).

| Source | Used for | Where |
|---|---|---|
| Nathan 2003 | The ball's speed off the bat: (1 + q) times the bat's at the impact point plus q times the pitch's, the collision efficiency q ~0.2 for a wood bat [S] | `Rock.ball.exit`, `BLS.q` |
| (method) | The ball: a 3.7 cm radius (a baseball's), stepped in pieces of at most 0.4 u (1.6 cm) so it cannot pass through a thin wall; the level probed at its leading point and, falling, its lowest; the surface's normal from the shared `surface.along`; the speed along the normal kept by e = 0.55 out, along the surface by 1 - mu; under 12 u/s out it rolls (slowed 40 u/s^2) and comes to rest [D] | `Rock.ball.step`, `BALL` |
| (method) | The pitch: ballistic from the top of the Crawler's body to a point `ahead` of her and `high` above her feet, where she will be T s later, refused past `maxDist`. By default the point is where the bat meets it in the strike forward, 0.65 m ahead and 0.95 m up, as measured at a hit (at 0.95 / 1.05 m a pitch from behind her went past 20 cm above the bat - it comes along with it) [D] | `throwBall`, `BLS` |
| (method) | The hit: each frame the barrel (40 cm from the knob to the end, `SWING.hit`) swept from the last frame's to this one's against the ball's way since then (7 samples, within 12 u of depth, the ball's radius + the barrel's + `reach`), once a strike; the ball off along the swing's aim lifted by `lift` x cos(aim), at the plan's speed of the centre of percussion with hers in it [D] | `ballsHit`, `sweepHit`, `launchDir` |
| (method) | The prediction: what the game will do with a release now - the next frame (as long as this one) sees the key up, takes its wind-up step and plans the strike from there (`swing.update` on a copy of the state); from then on frame by frame the plan's barrel (the drawn one within 0.1 u of it) against the ball where it will be drawn, the ball and she stepped ahead as the game steps them (her physics on a copy of her, the keys as they are: a jump's curve, a landing) and interpolated as drawn. Measured: standing, a pitch from ahead 22.2 m/s at (409, 539) predicted and hit, from behind 21.3 at (413, 535); running 27.9 at (510, 538); in a jump 20.6 / 20.5 at (417, 485) (predicting the strike from this frame instead - the release taken a frame later - missed by a frame's way, 4 u from behind, as much as the hit's reach) [D] | `ballsPredict`, `swing.strikePlan`, `swing.planBat`, `step(dt, P0)` |
| (method) | The seed pod (the user, 2026-12-16: the ball a little bigger - a seed pod): its length `size` (12 cm) the physics' circle; drawn as a husk 0.66 as wide, a seam and a stem, turning (`rot`, `w`: rolling as it rolls, half way to that at a bounce, thrown at 1 turn a second, off the bat at 2 rad/s per m/s up to 5 turns a second); the paths drawn no longer than `pathLen` (10 m - the user: about ten metres) [D] | `drawBalls`, `Rock.ball.step`, `BLS.size`, `BLS.pathLen` |
| (method) | The meet (the user, 2026-12-16: hittable as soon as it is in reach, not only in the ideal place; above it up, below it down, continuously): for the strike the next frames would start (`swing.releasePlan`, its time to contact) the pod is met where, from the plan's contact on, it is first as far from her shoulders as the centre of percussion at contact, in front of her - coming in, or going out (from behind, over her); nearer and coming in: at once - the strike waiting at its load for it (`SWING.wait` 0.3 s at most); the aim the one whose centre of percussion is at the pod's angle about her shoulders there, as drawn (secant steps from the last frame's; within the aims, on the ground no lower than the ground's); faded in by how far from there the pod is when the wait runs out (8 .. 32 u) and out behind her (100-130 deg); the aim's spring carries it to the bat. The hit: the plan's barrel as drawn - projected, at any depth (was: within 12 u of the walk line) - from the strike's weight 0.9 on (a tap's strike comes in by its wait and 0.35 of its time to contact); the way off it turned by the hit point's angle against the plan's contact (at most 25 deg). The prediction asks the next frames' meet as the game will, and also with the bat not wound up (a tap: pressed the next frame, released the one after). Measured (a 16 m pitch at 15 m/s; release scan in 50 ms steps): from ahead hits released 0.80-1.14 s (before 1.06-1.14), from behind 0.80-1.10 (before 1.06-1.14), every predicted hit as hit (within 0.1 m/s) [D] | `meetAim`, `MEET`, `ballsHit`, `ballsPredict`, `swing.releasePlan`, `swing.groundPlan`, `SWING.wait` |
| (method) | The look: the head on the nearest ball in the air - a yaw and a pitch shared by the neck (0.4) and the head (0.6), the head taking what the neck has no room for; Newton steps on the face's azimuth (the yaw) and elevation (the pitch) in the upper chest's frame, apart (solved together, an azimuth out of reach - a ball behind her - drove the pitch to its end); behind her round the side the head is turned to, from ahead toward the viewer; the face kept turned toward the viewer by the body's cheat; followed by a critically damped spring (4 Hz, at most 500 deg/s: a speed cap alone started and stopped it at once - the head 1030 against 430 m/s^2 at 1/10 x without a ball, 428 with the spring); in and out over 0.15 s [D] | `swing.look`, `LOOK` |

## References (only those used above)

- Alexander RMcN (1976). Estimates of speeds of dinosaurs. Nature 261:129-130. https://doi.org/10.1038/261129a0
- Altman AR, Davis IS (2012). A kinematic method for footstrike pattern detection in barefoot and shod runners. Gait Posture 35(2). https://doi.org/10.1016/j.gaitpost.2011.10.356 [as reported in notes/gait_joint_angles.md]
- Attali V et al. (2019). Front Physiol 10:441. https://doi.org/10.3389/fphys.2019.00441
- Balasubramanian S, Melendez-Calderon A, Burdet E (2012). A robust and sensitive metric for quantifying movement smoothness. IEEE Trans Biomed Eng 59(8). https://doi.org/10.1109/TBME.2011.2179545
- Balasubramanian S, Melendez-Calderon A, Roby-Brami A, Burdet E (2015). On the analysis of movement smoothness. J NeuroEng Rehabil 12:112. https://doi.org/10.1186/s12984-015-0090-9
- Blackie SP et al. (1991). Chest 100:136-142. https://doi.org/10.1378/chest.100.1.136
- Bretl T (2006). Motion planning of multi-limbed robots subject to equilibrium constraints: the free-climbing robot problem. Int J Robot Res 25(4):317-342. https://doi.org/10.1177/0278364906063979
- Bruderlin A, Calvert TW (1989). Goal-directed, dynamic animation of human walking. SIGGRAPH '89. https://www.cs.princeton.edu/courses/archive/spr01/cs598b/papers/bruderlin89.pdf
- Cavanagh PR, Kram R (1989). Stride length in distance running: velocity, body dimensions, and added mass effects. Med Sci Sports Exerc 21(4). https://vivo.colorado.edu/display/pubid_105215 [W]
- Cejudo-Alba R, Borras-Boix X, Albiach JP, Martinez-Gramage J (2026). Sex differences in speed-related running mechanics using IMU in runners. Transl Sports Med. https://doi.org/10.1155/tsm2/6892376
- Chatzilazaridis I et al. (2024). Effects of age and sex on the kinematics of the sprinting technique in the maximum velocity phase. Appl Sci 14(14):6057. https://doi.org/10.3390/app14146057
- Chung CY, Park MS, Lee SH, Kong SJ, Lee KM (2010). Kinematic aspects of trunk motion and gender effect in normal adults. J NeuroEng Rehabil 7:9. https://doi.org/10.1186/1743-0003-7-9
- Clark KP, Meng CR, Stearne DJ (2020). 'Whip from the hip': thigh angular motion, ground contact mechanics, and running speed. Biol Open 9:bio053546. https://doi.org/10.1242/bio.053546
- Croft JL, Bertram JEA (2017). Affordance boundaries are defined by dynamic capabilities of parkour athletes in dropping from various heights. Front Psychol 8:1571. https://doi.org/10.3389/fpsyg.2017.01571
- Dai B, Layer JS, Hinshaw TJ, Cook RF, Dufek JS (2020). Kinematic analyses of parkour landings from as high as 2.7 meters. J Hum Kinet 72:15-28. https://doi.org/10.2478/hukin-2019-0123
- de Leva P (1996). Adjustments to Zatsiorsky-Seluyanov's segment inertia parameters. J Biomech 29(9):1223-1230. https://doi.org/10.1016/0021-9290(95)00178-6
- Dobrowolski P (2015). Swing-twist decomposition in Clifford algebra. arXiv:1506.05481. https://arxiv.org/abs/1506.05481 [W]
- Duarte M, Zatsiorsky VM (1999). Patterns of center of pressure migration during prolonged unconstrained standing. Motor Control 3(1):12-27. https://doi.org/10.1123/mcj.3.1.12
- Duarte M, Zatsiorsky VM (2000). On the fractal properties of natural human standing. Neurosci Lett 283:173-176. https://doi.org/10.1016/S0304-3940(00)00960-5
- Flash T, Hogan N (1985). The coordination of arm movements: an experimentally confirmed mathematical model. J Neurosci 5(7):1688-1703. https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985
- Fleisig GS, Hsu WK, Fortenbaugh D, Cordover A, Press JM (2013). Trunk axial rotation in baseball pitching and batting. Sports Biomech 12(4):324-333. https://doi.org/10.1080/14763141.2013.838693 [abstract]
- Folland JP, Allen SJ, Black MI, Handsaker JC, Forrester SE (2017). Running technique is an important component of running economy and performance. Med Sci Sports Exerc 49(7):1412-1423. https://doi.org/10.1249/MSS.0000000000001245
- Genevois C, Reid M, Rogowski I, Crespo M (2015). Performance factors related to the different tennis backhand groundstrokes: a review. J Sports Sci Med 14(1):194-202. https://pmc.ncbi.nlm.nih.gov/articles/PMC4306773 (Stepien et al. 2011, Fanchiang et al. 2013, Akutagawa & Kojima 2005, Reid & Elliott 2002 read through it) [W, review]
- Glaister M, Pattison JR, Dancy B, McInnes G (2012). J Strength Cond Res 26:2850-2857. https://doi.org/10.1519/JSC.0b013e3182430198
- Gordon CC et al. (2014). 2012 Anthropometric Survey of U.S. Army Personnel: Methods and Summary Statistics. NATICK/TR-15/007. https://tools.openlab.psu.edu/publicData/ANSURII-TR15-007.pdf ; data https://tools.openlab.psu.edu/publicData/ANSUR_II_FEMALE_Public.csv
- Grassia FS (1998). Practical parameterization of rotations using the exponential map. J Graphics Tools 3(3). https://doi.org/10.1080/10867651.1998.10487493
- Griffin TM, Kram R, Wickler SJ, Hoyt DF (2004). Biomechanical and energetic determinants of the walk-trot transition in horses. J Exp Biol 207:4215-4223. https://doi.org/10.1242/jeb.01277
- Groen BE, Weerdesteyn V, Duysens J (2007). Martial arts fall techniques decrease the impact forces at the hip during sideways falling. J Biomech 40:458-462. https://doi.org/10.1016/j.jbiomech.2005.12.014 [S, abstract]
- Ha S, Ye Y, Liu CK (2012). Falling and landing motion control for character animation. ACM TOG 31(6). https://faculty.cc.gatech.edu/~sha9/projects/ha2012flm/index.html
- Hara R, McGinley J, Briggs C, Baker R, Sangeux M (2016). Predicting the location of the hip joint centres, impact of age group and sex. Sci Rep 6:37707. https://doi.org/10.1038/srep37707
- Hildebrand M (1965). Symmetrical gaits of horses. Science 150(3697):701-708. https://doi.org/10.1126/science.150.3697.701
- Hirose S, Fukuda Y, Yoneda K, Nagakubo A, Tsukagoshi H, Arikawa K, Endo G, Doi T, Hodoshima R (2009). Quadruped walking robots at Tokyo Institute of Technology. IEEE Robot Autom Mag 16(2):104-114. https://doi.org/10.1109/MRA.2009.932524 [W, design]
- Hogan N, Sternad D (2009). Sensitivity of smoothness measures to movement duration, amplitude, and arrests. J Mot Behav 41(6). https://doi.org/10.3200/35-09-004-RC
- Hreljac A (1993). Preferred and energetically optimal gait transition speeds in human locomotion. Med Sci Sports Exerc 25:1158-1162. https://doi.org/10.1249/00005768-199310000-00012
- Hubbard AW, Seng CN (1954). Visual movements of batters. Res Q 25(1):42-57. Read through Schmidt RA, Lee TD, Motor Control and Learning: A Behavioral Emphasis. Human Kinetics. [W, textbook]
- Huthwelker J, Konradi J, Wolf C, et al. (2023). Reference values and functional descriptions of transverse plane spinal dynamics during gait based on surface topography. Hum Mov Sci 88:103054. https://doi.org/10.1016/j.humov.2022.103054
- Johansen RS (2009). Automated Semi-Procedural Animation for Character Locomotion. MSc thesis, Aarhus University. http://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf [W, thesis]
- Kabsch W (1976). A solution for the best rotation to relate two sets of vectors. Acta Cryst A32:922-923. https://doi.org/10.1107/S0567739476001873
- Kahn MB, Clark RA, Williams G, et al. (2019). The nature and extent of upper limb associated reactions during walking in people with acquired brain injury. J NeuroEng Rehabil. https://doi.org/10.1186/s12984-019-0637-2
- Kaneko H, Horie J (2012). Breathing movements of the chest and abdominal wall in healthy subjects. Respir Care 57:1442-1451. https://doi.org/10.4187/respcare.01655
- Khobkhun F, Thanakamchokchai J (2023). Biological sex-related differences in whole-body coordination during standing turns in healthy young adults. Sci Rep. https://doi.org/10.1038/s41598-023-49201-2
- Kim, Hwang, Jung, Mo (2025). Kinematic analysis of dynamic coactivation during arm swing at the shoulder and elbow joints. Appl Sci 15(12):6593. https://doi.org/10.3390/app15126593
- Kovše et al. (2025). Pelvis kinematics of female recreational runners. Front Sports Act Living. https://doi.org/10.3389/fspor.2025.1721641
- Kram R, Domingo A, Ferris DP (1997). Effect of reduced gravity on the preferred walk-run transition speed. J Exp Biol 200:821. https://doi.org/10.1242/jeb.200.4.821
- Kugler F, Janshen L (2010). Body position determines propulsive forces in accelerated running. J Biomech 43(2):343-348. https://doi.org/10.1016/j.jbiomech.2009.07.041
- Lake MJ, Smith G (2016). The influence of sprint spike bending stiffness on sprinting performance and metatarsophalangeal joint function. Footwear Science 8(2):109-118. https://doi.org/10.1080/19424280.2016.1143038
- Lasseter J (1987). Principles of traditional animation applied to 3D computer animation. SIGGRAPH '87. https://doi.org/10.1145/37401.37407
- Lee KS, Jung MC (2014). Flexion and extension angles of resting fingers and wrist. Int J Occup Saf Ergon 20(1):91-101. https://doi.org/10.1080/10803548.2014.11077038 [S, abstract]
- Ludewig PM et al. (2009). Motion of the shoulder complex during multiplanar humeral elevation. J Bone Joint Surg Am 91(2):378-389. https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311
- Macadam P, Cronin JB, Uthoff AM, Johnston M, Knicker AJ (2018). Role of arm mechanics during sprint running: a review. Strength Cond J 40(5):14-23. https://doi.org/10.1519/SSC.0000000000000391 (Mann & Herman 1985, Lockie et al. 2003 read through it) [W, review]
- MacLellan MJ, Ivanenko YP, Cappellini G, Sylos Labini F, Lacquaniti F (2012). Features of hand-foot crawling behavior in human adults. J Neurophysiol 107(1):114-125. https://doi.org/10.1152/jn.00693.2011
- Majkowska A, Faloutsos P (2007). Flipping with physics: motion editing for acrobatics. SCA 2007. [via notes/aerial_landing.md]
- Mancini S, Dickin DC, Hankemeier D, Ashton C, Welch J, Wang H (2022). Effects of a soccer-specific vertical jump on lower extremity landing kinematics. Sports Med Health Sci 4(3):209-214. https://doi.org/10.1016/j.smhs.2022.07.003
- McCann J, Pollard N (2009). Local layering. ACM TOG 28(3). https://doi.org/10.1145/1531326.1531390
- McGhee RB, Frank AA (1968). On the stability properties of quadruped creeping gaits. Math Biosci 3:331-351. https://doi.org/10.1016/0025-5564(68)90090-4
- Mendes LPS et al. (2020). Braz J Phys Ther 24:240-248. https://doi.org/10.1016/j.bjpt.2019.02.007
- Milanovich M, Nesbit SM (2014). A three-dimensional kinematic and kinetic study of the college-level female softball swing. J Sports Sci Med 13(1):180-191. https://pmc.ncbi.nlm.nih.gov/articles/PMC3918556
- Mkaouer B, Jemni M, Amara S, Chaabene H, Padulo J, Tabka Z (2014). Effect of three technical arms swings on the elevation of the center of mass during a standing back somersault. J Hum Kinet 40:37-48. https://doi.org/10.2478/hukin-2014-0005
- Moissenet F, Leboeuf F, Armand S (2019). Lower limb sagittal gait kinematics can be predicted based on walking speed, gender, age and BMI. Sci Rep 9:9510. https://doi.org/10.1038/s41598-019-45397-4
- Molina-Rueda F et al. (2014). Thorax, pelvis and hip pattern in the frontal plane during walking in unilateral transtibial amputees. Braz J Phys Ther 18(3):252-258. https://doi.org/10.1590/bjpt-rbf.2014.0032
- Mountaineers / American Alpine Club. Snow climbing (course material). https://mountaineers.org/locations-lodges/kitsap-branch/committees/kitsap-climbing-committee/course-templates/intermediate-climbing-courses/intermediate-glacier-travel-seattle/course-materials/aac-snow-climbing.pdf [W]
- Nagahara R, Matsubayashi T, Matsuo A, Zushi K (2014). Kinematics of transition during human accelerated sprinting. Biol Open 3:689-699. https://doi.org/10.1242/bio.20148284
- Nathan AM (2003). Characterizing the performance of baseball bats. Am J Phys 71(2):134-143. https://doi.org/10.1119/1.1522699 [S]
- Neff M, Fiume E (2002). Modeling tension and relaxation for computer animation. SCA 2002. https://doi.org/10.1145/545261.545275
- Neff M, Fiume E (2003). Aesthetic edits for character animation. SCA 2003. https://www.cs.ucdavis.edu/~neff/papers/AestheticEdits.pdf
- Nicholas A (n.d.). Soft IK (Softimage rig, blog post). http://andynicholas.com/?p=88 - read through its ports: Lester Banks (2013), Maya Soft IK tool after Nicholas, https://lesterbanks.com/2013/12/maya-soft-ik-tool-helps-stop-snapping-ik-joint-chains-when-animating/ ; SideFX forum https://www.sidefx.com/forum/topic/42151/ [W, practitioner]
- Nilsson J, Thorstensson A (1987). Adaptability in frequency and amplitude of leg movements during human locomotion at different speeds. Acta Physiol Scand. https://doi.org/10.1111/j.1748-1716.1987.tb08045.x
- Novacheck TF (1998). The biomechanics of running. Gait Posture 7(1):77-95. https://doi.org/10.1016/S0966-6362(97)00038-6
- Orendurff MS et al. (2004). The effect of walking speed on center of mass displacement. J Rehabil Res Dev 41(6A). https://doi.org/10.1682/jrrd.2003.10.0150
- Otsuka M, Ito T, Honjo T, Isaka T (2016). Scapula behavior associates with fast sprinting in first accelerated running. SpringerPlus 5:682. https://doi.org/10.1186/s40064-016-2291-5
- Panoutsakopoulos V (2025). Sex differences in the high jump kinematics of U18 adolescent athletes. Appl Sci 15(17):9382. https://doi.org/10.3390/app15179382
- Paradisis GP, Bissas A, Pappas P, et al. (2019). Sprint mechanical differences at maximal running speed: effects of performance level. J Sports Sci 37(17):2026-2036. https://doi.org/10.1080/02640414.2019.1616958
- Perry J, Burnfield JM (2010). Gait Analysis: Normal and Pathological Function, 2nd ed. SLACK. [W, textbook]
- Pollard CD, Sigward SM, Powers CM (2010). Limited hip and knee flexion during landing is associated with increased frontal plane knee motion and moments. Clin Biomech 25(2):142. https://doi.org/10.1016/j.clinbiomech.2009.10.005
- Pontzer H, Holloway JH, Raichlen DA, Lieberman DE (2009). Control and function of arm swing in human walking and running. J Exp Biol 212:523-534. https://doi.org/10.1242/jeb.024927
- Prado-Rico JM, Duarte M (2019). Motor Control 23:553-565. https://doi.org/10.1123/mc.2018-0081
- Prassas S, Donti O, Donti A, Ariel G (2012). Technique variability of performance on rotational aerial skills in gymnastics. ISBS Proc 30:357-359. [W]
- Puddle DL, Maulder PS (2013). Ground reaction forces and loading rates associated with parkour and traditional drop landing techniques. J Sports Sci Med 12(1):122-129.
- Putnam CA (1993). Sequential motions of body segments in striking and throwing skills: descriptions and explanations. J Biomech 26 Suppl 1:125-135. https://doi.org/10.1016/0021-9290(93)90084-R [W, not reread]
- Raibert MH (1986). Legged Robots That Balance. MIT Press, Cambridge MA.
- Russell D (2010). Swing weights of baseball and softball bats. The Physics Teacher 48:471-474. https://www.acs.psu.edu/drussell/bats/Papers/TPT-October2010.pdf
- Santos DA, Duarte M (2016). A public data set of human balance evaluations. PeerJ 4:e2648. https://doi.org/10.7717/peerj.2648 ; data https://doi.org/10.13026/C2WW2W
- Saunders SW, Schache A, Rath D, Hodges PW (2005). Changes in three dimensional lumbo-pelvic kinematics and trunk muscle activity with speed and mode of locomotion. Clin Biomech 20:784-793. [W, abstract]
- Schache AG et al. (2002). Three-dimensional angular kinematics of the lumbar spine and pelvis during running. Hum Mov Sci 21. https://doi.org/10.1016/s0167-9457(02)00080-5
- Seifert L, Wattebled L, Herault R, Poizat G, Adé D, Gal-Petitfaux N, Davids K (2014). Neurobiological degeneracy and affordance perception support functional intra-individual variability of inter-limb coordination during ice climbing. PLoS ONE 9(2):e89865. https://doi.org/10.1371/journal.pone.0089865
- Shoemake K (1985). Animating rotation with quaternion curves. SIGGRAPH '85. https://doi.org/10.1145/325165.325242
- Smith LK, Lelas JL, Kerrigan DC (2002). Gender differences in pelvic motions and center of mass displacement during walking: stereotypes quantified. J Womens Health Gend Based Med 11(5):453-458. [W, abstract]
- Soucie JM et al. (2011). Range of motion measurements: reference values and a database for comparison studies. Haemophilia 17(3):500-507. https://pubmed.ncbi.nlm.nih.gov/21070485/
- Takashima S et al. (2017). J Phys Ther Sci 29:29-34. https://doi.org/10.1589/jpts.29.29
- Thorstensson A, Roberthson H (1987). Adaptations to changing speed in human locomotion: speed of transition between walking and running. Acta Physiol Scand 131. https://doi.org/10.1111/j.1748-1716.1987.tb08228.x
- Tolani D, Goswami A, Badler NI (2000). Real-time inverse kinematics techniques for anthropomorphic limbs. Graphical Models 62(5):353-388. https://doi.org/10.1006/gmod.2000.0528
- Verniba D, Vescovi JD, Hood DA, Gage WH (2017). The analysis of knee joint loading during drop landing from different heights and under different instruction sets in healthy males. Sports Med Open 3:6. https://doi.org/10.1186/s40798-016-0072-x
- Wagenaar RC, van Emmerik REA (2000). Resonant frequencies of arms and legs identify different walking patterns. J Biomech 33. https://doi.org/10.1016/s0021-9290(00)00020-8
- Welch CM, Banks SA, Cook FF, Draovitch P (1995). Hitting a baseball: a biomechanical description. J Orthop Sports Phys Ther 22(5):193-201. https://doi.org/10.2519/jospt.1995.22.5.193 [W, through secondary summaries]
- Weyand PG, Sandell RF, Prime DNL, Bundle MW (2010). The biological limits to running speed are imposed from the ground up. J Appl Physiol 108. https://doi.org/10.1152/japplphysiol.00947.2009
- White AA, Panjabi MM (1978). The basic kinematics of the human spine. Spine 3(1):12-20. https://doi.org/10.1097/00007632-197803000-00003 [W]
- Winter DA (1995). Human balance and posture control during standing and walking. Gait Posture 3:193-214. https://doi.org/10.1016/0966-6362(96)82849-9 [S]
- Yang Y-T (2012). The effect of walking speed on thorax, lumbar and pelvis movements during gait in women. PhD thesis, Waseda University; published as Yang, Yoshida, Hortobagyi, Suzuki (2013), J Appl Biomech 29(3):261-269. [W, thesis]
- Yegian AK, Tucker Y, Gillinov S, Lieberman DE (2019). Straight arm walking, bent arm running: gait-specific elbow angles. J Exp Biol 222:jeb197228. https://doi.org/10.1242/jeb.197228
