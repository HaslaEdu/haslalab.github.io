# Difficulty labels for the daily problems (daily-difficulty-v2)

You are labelling how hard physics problems are, on one fixed scale, for a practice app. Work only from the files named
here. Do not search the web. Do not change any file other than the result files described in "Output".

## What to do

1. The owner tells you which batch to do (for example `batch-03`). Read
   `tools/problem-bank/difficulty-batches/<batch>.jsonl`. Each line is one problem: `id`, `source`/`track` (where it
   comes from), `levels` (L1 AP · Physics Bowl · F=ma, L2 JEE, L3 olympiad, L4 university), `answer_type` (`mc`
   multiple choice, `numeric` a number entered as the answer, `written` a full solution handed in as a photo or a
   drawing and marked against a rubric), `prior_step` (the bank's current
   guess), `text` (the statement; Korean or English; LaTeX in `$…$`), `choices`, `figures` (paths of figure images
   in this repository).
2. For **every** problem in the batch, make **three independent judgments** (see "Three judgments").
3. Write the result file (see "Output"), one line per problem, in the same order as the batch.
4. At the end, say how many problems you labelled and list any you could not (they will keep their current prior).

Figures: if a problem has `figures` and the statement depends on the figure, open the image file(s) and look at them.
If you cannot open or read a figure, judge from the text and add the flag `"fig_unseen"` (see "Figures" below).

## How an answer is scored in the app (what your label must predict)

The rating moves from the **outcome** of one attempt, a number S from 0 to 1:

- `written`: the learner photographs their working on paper, or draws it on the screen with a pen or finger, and
  hands it in. There is **no typing** of the solution. The pages are read, the learner checks the reading, and the
  working is marked against a rubric of 3-6 criteria (setup and principle, derivation, computation, final answer with
  unit, presentation; or the official part-by-part scheme for competition problems). **S = points awarded / total
  points**: partial credit counts. A correct setup with an algebra slip still earns a good share of the marks.
- `mc`: one choice, checked at once. S = 1 or 0. A learner who guesses among k choices is right 1/k of the time.
- `numeric`: a number (with its unit where asked) entered as the final answer, checked against the official value
  with a small tolerance. S = 1 or 0. No partial credit and no guessing.

Your label is about this outcome, not about whether a perfect solution is likely.

## The scale

One Elo scale for problems and students: a problem at step *s* has rating **R = 1000 + 100·s**. One step is 100 Elo.
**The step of a problem is the level at which a typical learner scores about 50 % of the rubric** (for `written`), or
answers correctly about half the time (for `mc` and `numeric`). Steps may be decimals (one decimal place). Use
2.0–9.5 for almost everything; 1.0–1.9 and 9.6–10.0 only for truly extreme problems.

| step | who solves it about half the time | typical problems |
|---|---|---|
| 2 | a student who has just met the topic (high-school intro) | one formula, one substitution: AP Physics 1 easiest multiple choice, Korean 물리학 I/II easy items (1–5번) |
| 3 | a solid high-school student | one idea plus a short calculation, or a reading-the-graph question: AP Physics 1/2 typical MC, Physics Bowl early items |
| 4 | a strong high-school student | two linked ideas or a ratio argument; Korean 물리학 II mid items, AP Physics C easy, F=ma early items |
| 5 | an F=ma / JEE Main median candidate | multi-step mechanics or circuits, a trap or two; F=ma middle, JEE Main typical, AP C free response parts |
| 6 | a strong F=ma qualifier, JEE Advanced level | non-routine setup, calculus or a clever frame; F=ma hardest, JEE Advanced, Korean 물리학 II killer items, USAPhO easiest |
| 7 | a USAPhO / national olympiad medallist-level student | a full olympiad problem part needing a model; USAPhO typical, Online PhO open-round, Eötvös |
| 8 | an IPhO-team-level student | long olympiad problems with modelling and approximation; USAPhO hard, WoPhO, OPhO hard, BAUPC typical |
| 9 | an IPhO/EuPhO medallist | the hardest olympiad problems: EuPhO, Physics Cup, BAUPC hardest, research-like insight |

What makes a problem harder (score these as sub-scores, then decide the step as a whole):

- **concept** (1–5): depth of the physics. 1 a single textbook law; 3 two laws combined or a non-obvious principle;
  5 a subtle idea (a conserved quantity nobody mentions, a clever reference frame, a limit that must be argued).
- **computation** (1–5): mathematical load. 1 arithmetic; 3 algebra with several unknowns or a simple integral or
  derivative; 5 differential equations, series, careful approximations or heavy integrals.
- **steps** (integer 1–15): the number of distinct reasoning or calculation steps in a clean solution.
- **traps** (1–5): how likely a capable student makes a plausible mistake (sign, units, a hidden force, a tempting wrong
  choice). 1 none; 5 the obvious approach is wrong.
- **minutes** (integer 1–90): the time a student at the problem's own step needs for a complete answer.

### Partial credit (`written`)

Because S is the share of the rubric, a learner reaches 50 % before they can finish the problem. Ask: at which level
does a typical learner get the setup and roughly half of the derivation and computation right? That is the step.
Long multi-part competition problems are one attempt marked over all parts: their early parts are usually routine and
earn marks at a lower level, so the step is roughly that of the harder middle parts, **not** the hardest final part.
A short problem whose single idea is either seen or not (little to earn without it) gets little help from partial
credit: rate it close to the level that finds the idea. Flag `"multi_part"` when the parts differ a lot.

### Answer type

- `mc`: the guessing floor (1/k) and elimination lift weak learners, so the 50 % point is reached a little earlier
  than for the same physics asked as a number. Apply a **small** offset only: about 0.2–0.5 step below the same problem
  as `numeric`; never more than 0.5, and less for hard problems where guessing is the only help. A tempting wrong
  choice (a designed trap) can cancel the offset.
- `numeric`: all or nothing; a sign, unit or factor-of-2 slip scores 0. Traps weigh more here than in `written`.
- `written`: see partial credit. Clear handwriting is not your concern; a solution that needs a diagram (free-body
  diagram, ray diagram, circuit, graph sketch) is fine on paper or on the drawing pad.

### Figures

Learners see every figure. If the figure carries data the text does not (a graph to read, a geometry, a circuit), the
problem is as hard as with the figure: open it. If you could not see a figure that matters, judge from the text, add
`"fig_unseen"`, and let your three judgments differ honestly rather than agree on a guess (the import treats a wide
spread as an uncertain label). If the figure only illustrates the text, no flag.

### Time

The app shows a pace clock (about 1.5 minutes at step 2, 4 minutes at step 6, 8 minutes at step 10) but never stops
the learner. Still, a problem whose clean solution takes much longer than a practice sitting (over 30–40 minutes) is
harder in practice: learners stop early and hand in partial work, which lowers S. Give `sub.minutes` as the time a
learner at the problem's own step needs for a complete answer, and let a very long problem's `p_median` fall.

**p_median**: the **median score fraction** (0.05–0.95) for the median student of the problem's own level (from
`levels`: L1 for AP / F=ma / Korean exams, L2 JEE, L3 olympiad, L4 university); if several levels are listed, use the
lowest. For `written` it is the expected share of the rubric (partial credit counts); for `mc` and `numeric` it
is the chance of a correct answer (for `mc` including lucky guesses).

## Anchors from this bank

These are problems from this same bank at the step they currently sit at. Use them to keep the scale steady: a problem
clearly harder than a step's anchors belongs above that step. The anchors' steps are the bank's own estimates, not
perfect; if an anchor shows up in your batch, judge it afresh like any other problem.

### Step 2 (R = 1200)

- `kr-kice-mock_evaluation-2024-06-g3-physics2-01` (2024년 6월 평가원 모의평가 물리학Ⅱ 1번; mc; has a figure): 그림은 모눈종이에 힘 −→ F1 , −→F2 를 나타낸 것이다. −→ F1 +−→ F2 의 크기는? [그림: 1번 문항 도식] Choices: 3N | 4N | 5N | 6N | 7N
- `kr-sen-education_office-2025-10-g3-physics2-12` (2025년 10월 전국연합학력평가 물리학Ⅱ 12번; mc; has a figure): 그림과 같이 초점 거리가 f인 볼록 렌즈의 중심으로부터 $3f$ 만큼 떨어진 지점에 크기가 h인 실상이 생겼다. 물체와 렌즈 사이의 거리 a와 물체의 크기 H로 옳은 것은? $a$ $H$ $a$ $H$ [그림: 12번 문항 도식] Choices: $\frac{2}{3}$ f $\frac{2}{9}$ $h$ | $\frac{2}{3}$ f $\frac{h}{2}$ | $\frac{3}{2}$ f $\frac{2}{9}$ $h$ | $\frac{3}{2}$ f $\frac{h}{2}$ | $3f$ $h$
- `kr-sen-education_office-2020-10-g3-physics1-03` (2020년 10월 전국연합학력평가 물리학Ⅰ 3번; mc; has a figure): 그림은 초일 때 진동수가 0 f이고 진폭이 1 인 두 파동이 줄 cm 을 따라 서로 반대 방향으로 진행하는 모습을 나타낸 것이다. 두 파동의 속력은 같고 줄 위의 점 는 초일 때 처음으로 변 , p 5 위의 크기가 2 가 된다 cm . f는 점 ? [3 ] [그림: 3번 문항 도식] Choices: $\frac{1}{20}$ Hz | $\frac{1}{10}$ Hz | $\frac{1}{8}$ Hz | $\frac{1}{4}$ Hz | $\frac{1}{2}$ Hz
- `kr-kice-mock_evaluation-2025-09-g3-physics1-05` (2025년 9월 평가원 모의평가 물리학Ⅰ 5번; mc; has a figure): 그림 (가)와 (나)는 같은 속력으로 진행하는 파동 A와 B의 어느 지점에서의 변위를 각각 시간에 따라 나타낸 것이다. A, B의 파장을 각각 $\lambda_{\mathrm{A}},\lambda_{\mathrm{B}}$ 라 할 때, $\frac{\lambda_{\mathrm{A}}}{\lambda_{\mathrm{B}}}$ 는? [그림: 5번 문항 도식] Choices: $\frac{1}{3}$ | $\frac{2}{3}$ | 1 | $\frac{4}{3}$ | $\frac{5}{3}$
- `kr-sen-education_office-2024-10-g3-physics2-14` (2024년 10월 전국연합학력평가 물리학Ⅱ 14번; mc; has a figure): 그림 (가)와 같이 간격이 $d_{1}$인 이중 슬릿에 파장이 $\lambda_{1}$인 단색 광을 비추었더니 스크린에 이웃한 밝은 무늬의 간격 Δx가 a인 간섭무늬가 생겼다. 그림 (나)는 (가)에서 단색광의 파장이 $\lambda_{1}$ 또는 $\lambda_{2}$인 빛을 이중 슬릿에 비출 때 Δx를 슬릿의 간격 d에 따 라 나타낸 것이다. (가) (나) $\lambda_{2}$는? [그림: 14번 문항 도식] [그림: 14번 문항 도식] Choices: $\frac{9}{16}$ $\lambda_{1}$ | $\frac{3}{4}$ $\lambda_{1}$ | $\frac{4}{3}$ $\lambda_{1}$ | $\frac{16}{9}$ $\lambda_{1}$ | $2\lambda_{1}$
- `kr-kice-mock_evaluation-2023-08-g3-physics2-09` (2023년 8월 평가원 모의평가 물리학Ⅱ 9번; mc; has a figure): 그림과 같이 금속 A, B를 연결하여 만든 원통형 저항 X, Y를 전압이 일정한 전원에 연결하여 회로를 구성하였다. 표는 X, Y를 이루는 A, B의 단면적과 길이를 나타낸 것이고, A, B의 비저항은 각각 $\rho_{0},2\rho_{0}$ 이다. X와 Y에서 소비되는 전력은 각각 $P_{\mathrm{X}},P_{\mathrm{Y}}$ 이다. 저항 단면적 A의 길이 B의 길이 X $S$$L$ $4L$ Y $2S$ $4L$$L$ $P_{\mathrm{X}}:P_{\mathrm{Y}}$ 는? [3점] [그림: 9번 문항 도식] Choices: $1:3$ | $1:2$ | $1:1$ | $3:2$ | $2:1$

### Step 3 (R = 1300)

- `ap1-u3-002` (AP Physics 1; mc): A 1200 kg car speeds up from 10 m/s to 20 m/s. How much net work is done on the car? Choices: 60 kJ | 180 kJ | 240 kJ | 360 kJ
- `kr-kice-csat-2021-12-g3-physics2-16` (2021학년도 대학수학능력시험 물리학Ⅱ 16번; mc; has a figure): 그림과 같이 저항값이 R인 저항 4개와 전압이 V 인 전원을 연결하여 회로를 구성하였다. 전류계에 측정되는 전류의 세기는 I 이다. I 는? [그림: 16번 문항 도식] Choices: $\frac{V}{R}$ | $\frac{4V}{3R}$ | $\frac{5V}{3R}$ | $\frac{2V}{R}$ | $\frac{7V}{3R}$
- `ap2-u15-006` (AP Physics 2; mc): A nucleus of uranium-238, ${}^{238}_{92}\text{U}$, undergoes alpha decay. Which nucleus is produced? Choices: ${}^{234}_{92}\text{U}$ | ${}^{236}_{90}\text{Th}$ | ${}^{234}_{90}\text{Th}$ | ${}^{238}_{90}\text{Th}$
- `apcm-u7-001` (AP Physics C: Mechanics; mc): A 0.50 kg block on a frictionless horizontal surface is attached to a spring of constant 200 N/m and oscillates. What is the period of the motion? Choices: $0.314$ s | $0.050$ s | $0.628$ s | $0.157$ s
- `ap1-u7-001` (AP Physics 1; mc): A block oscillates on a spring with period $T$. If the block is replaced by one with four times the mass, what is the new period? Choices: $4T$ | $T$ | $T/2$ | $2T$
- `kr-sen-education_office-2020-10-g3-physics2-17` (2020년 10월 전국연합학력평가 물리학Ⅱ 17번; mc; has a figure): 그림은 전하량의 크기가 각각 $Q,$ 2Q인 점전하 를 A, B x축상 의 두 지점 $x=0,$ x = 3d에 각각 고정시켰을 때 와 에 의한 , A B 전기장을 전기력선으로 나타낸 것이다. x축상의 x = d에서 전기 장의 세기는 E0이다. x축상의 x = 2d에서 전기장의 세기는? [그림: 17번 문항 도식] Choices: $\frac{1}{2}$ E0 | $E_0$ | $\frac{5}{4}$ E0 | $\frac{3}{2}$ E0 | $\frac{7}{2}$ E0
- `ap2-u9-004` (AP Physics 2; mc): Samples of helium (molar mass 4.0 g/mol) and oxygen gas (O$_2$, molar mass 32 g/mol) are in thermal equilibrium at the same temperature. Which statement is correct? Choices: The helium molecules have the greater average kinetic energy and the greater rms speed. | The molecules have the same average translational kinetic energy, and the helium rms speed is about 2.8 times the oxygen rms speed. | The molecules have the same average translational kinetic energy, and the helium rms speed is 8 times the oxygen rms speed. | The molecules have the same rms speed and the same average kinetic en…

### Step 4 (R = 1400)

- `kr-kice-mock_evaluation-2021-06-g3-physics2-17` (2021년 6월 평가원 모의평가 물리학Ⅱ 17번; mc; has a figure): 그림과 같이 저항값이 R 인 저항 5개와 전압이 V 인 전원으로 회로를 구성하였다. 회로상의 점 p에 흐르는 전류의 세기는? [그림: 17번 문항 도식] Choices: $\frac{3V}{4R}$ | $\frac{5V}{8R}$ | $\frac{V}{2R}$ | $\frac{3V}{8R}$ | $\frac{V}{4R}$
- `ap2-u11-004` (AP Physics 2; mc): A 10 Ω resistor R$_1$ and a 30 Ω resistor R$_2$ are connected in parallel across an ideal 12 V battery. Which statement is correct? Choices: R$_1$ carries three times the current of R$_2$ and dissipates three times as much power. | R$_1$ and R$_2$ carry the same current, so R$_2$ dissipates more power. | The potential difference across R$_2$ is three times that across R$_1$. | R$_1$ carries one third the current of R$_2$ and dissipates one third the power.
- `ap1-u4-003` (AP Physics 1; mc): A 2.0 kg cart moving at 6.0 m/s collides with a 4.0 kg cart at rest. They stick together. What is their common speed just after the collision? Choices: 1.0 m/s | 2.0 m/s | 3.0 m/s | 4.0 m/s
- `apcm-u3-001` (AP Physics C: Mechanics; mc): A force $F(x)=3x^2-2x$ (newtons, $x$ in meters) acts on a particle along the $x$-axis. How much work does this force do as the particle moves from $x=1.0$ m to $x=3.0$ m? Choices: $18$ J | $22$ J | $42$ J | $26$ J
- `kr-sen-education_office-2023-03-g3-physics1-07` (2023년 3월 전국연합학력평가 물리학Ⅰ 7번; mc; has a figure): 그림은 직선상에서 운동하는 질 량이 5 kg인 물체의 속력을 시간에 따라 나타낸 것이다. 0초일 때와 $t_{0}$ 초일 때 물체의 위치는 같고, 운 동 방향은 서로 반대이다. 0초에서 $t_{0}$ 초까지 물체가 받은 평균 힘의 크기는? (단, 물체의 크기는 무시한다.) [3점] [그림: 7번 문항 도식] Choices: 2 N | 4 N | 6 N | 8 N | 10 N
- `ap2-u15-005` (AP Physics 2; numeric): A radioactive isotope has a half-life of 8.0 days. A sample initially contains 2.40 g of the isotope. How many grams of the isotope remain after 20 days?
- `ap1-u8-003` (AP Physics 1; mc): A uniform block of density 800 kg/m$^3$ floats in fresh water (density 1000 kg/m$^3$). What fraction of the block's volume is below the water surface? Choices: 0.20 | 0.64 | 0.80 | 1.25

### Step 5 (R = 1500)

- `kr-kice-mock_evaluation-2024-06-g3-physics2-07` (2024년 6월 평가원 모의평가 물리학Ⅱ 7번; mc; has a figure): 그림과 같이 저항값이 R인 저항 6개와 전압이 V인 전원으로 회로를 구성하였다. 회로상의 점 p에 흐르는 전류의 세기는? [그림: 7번 문항 도식] Choices: $\frac{4V}{11R}$ | $\frac{5V}{11R}$ | $\frac{6V}{11R}$ | $\frac{7V}{11R}$ | $\frac{8V}{11R}$
- `jeem-u10-001` (JEE Main; mc): A simple pendulum has period $T$ in a stationary lift. The lift now accelerates upward at $g/3$. The new period is: Choices: $\dfrac{2}{\sqrt3}T$ | $\dfrac{3}{4}T$ | $\dfrac{T}{\sqrt3}$ | $\dfrac{\sqrt3}{2}T$
- `apcm-u1-005` (AP Physics C: Mechanics; mc): A particle moving along a line has velocity $v(t)=3t^2-12t$ in m/s. What total distance does it travel between $t=0$ and $t=5$ s? Choices: $25$ m | $39$ m | $7$ m | $57$ m
- `ap1-u2-005` (AP Physics 1; mc): A block slides down a rough incline of angle $\theta$ at constant speed. Which expression gives the coefficient of kinetic friction $\mu_k$? Choices: $1/\tan\theta$ | $\sin\theta$ | $\tan\theta$ | $\cos\theta$
- `ap2-u13-004` (AP Physics 2; mc): A concave spherical mirror has a focal length of 15 cm. A small object is placed 10 cm in front of it. Which description of the image is correct? Choices: Virtual, upright, located 30 cm behind the mirror, and 3.0 times the object height. | Real, inverted, located 6.0 cm in front of the mirror, and 0.60 times the object height. | Real, inverted, located 30 cm in front of the mirror, and 3.0 times the object height. | No image forms because the reflected rays are parallel.
- `fma-u6-002` (F=ma; mc): A comet orbits the Sun with its closest approach at 0.5 AU and its farthest distance at 7.5 AU. Using Earth's orbit (1 AU, 1 year) as the reference, what is the comet's period? Choices: 16 years | 20.5 years | 8 years | 2 years | 4 years
- `kr-goe-education_office-2023-05-g3-physics2-13` (2023년 5월 전국연합학력평가 물리학Ⅱ 13번; mc; has a figure): 그림과 같이 원뿔의 꼭짓점과 실로 연결된 질량이 m인 물체가 원뿔의 바깥 면을 따라 등속 원운동을 한다. 실이 원뿔의 중심축과 이루는 각은 60°이다. 물체에 작용하는 구심력의 크기는 원뿔의 바깥 면이 물체에 작용하는 힘의 크기와 같다. 물체에 작용하는 구심력의 크기는? (단, 중력 가속도는 g이고, 물체의 크기, 실의 질량, 마찰은 무시한다.) [3점] [그림: 13번 문항 도식] Choices: $\frac{1}{4}$ $mg$ | $\frac{1}{3}$ $mg$ | $\frac{1}{2}$ $mg$ | − $\sqrt{3}$ 1 $mg$ | − $\sqrt{2}$ 1 $mg$

### Step 6 (R = 1600)

- `jeem-u19-002` (JEE Main; mc): The current gain of a transistor in common-base mode is $\alpha=0.98$. Its current gain $\beta$ in common-emitter mode is: Choices: 98 | 49 | 0.02 | 50
- `kr-kice-csat-2024-11-g3-physics2-16` (2024학년도 대학수학능력시험 물리학Ⅱ 16번; mc; has a figure): 그림과 같이 저항값이 각각 $R,$ 2R인 저항을 연결하였다. 표는 단자 a, b, c 중 두 단자를 전압이 V인 전원 장치에 연결하여 회로를 구성하였을 때, 회로의 소비 전력을 나타낸 것이다. $\frac{P}{P_{0}}$ 는? [3점] [그림: 16번 문항 도식] Choices: $\frac{1}{2}$ | $\frac{2}{3}$ | $\frac{4}{5}$ | 1 | $\frac{4}{3}$
- `fma-u5-001` (F=ma; mc): A solid uniform sphere rolls without slipping down an incline whose slope has $\sin\theta=0.60$. Take $g=10\ \text{m/s}^2$. What is the acceleration of its center? Choices: 6.0 m/s$^2$ | 3.0 m/s$^2$ | 2.5 m/s$^2$ | 4.3 m/s$^2$ | 4.0 m/s$^2$
- `apcm-u5-003` (AP Physics C: Mechanics; mc): A uniform solid cylinder rolls without slipping down a rough incline of angle $\theta$. What is the minimum coefficient of static friction needed to prevent slipping? Choices: $\tan\theta$ | $\tfrac13\tan\theta$ | $\tfrac23\tan\theta$ | $\tfrac12\tan\theta$
- `usapho-u2-001` (USAPhO; numeric): A solid marble of radius $r=5.0$ cm rolls without slipping near the bottom of a spherical bowl of radius $R=50$ cm. Find the period of small oscillations about the lowest point, in s.
- `ap1-u2-006` (AP Physics 1; numeric): A 5.0 kg block is pulled up a $37^\circ$ incline by a force parallel to the incline. The coefficient of kinetic friction is 0.30 and the block accelerates up the incline at 1.5 m/s$^2$. Use $g=9.8$ m/s$^2$. What is the magnitude of the pulling force? Answer in newtons.
- `ap2-u11-006` (AP Physics 2; mc): An ideal battery is connected across a series combination of resistors R$_1$ and R$_2$. A third resistor R$_3$ is then connected in parallel with R$_2$ (its two ends are attached to the two ends of R$_2$). Compared with before R$_3$ was added, what happens to the current through the battery and the current through R$_2$? Choices: The battery current increases and the current through R$_2$ increases. | The battery current decreases and the current through R$_2$ decreases. | The battery current is unchanged and the current through R$_2$ decreases. | The battery current increases and the current through R$_2$ decreases.

### Step 7 (R = 1700)

- `eotvos-2015-T~2` (Eötvös Competition (Hungary) 2015 · 2; written; has a figure): 사진 속 얇은 렌즈의 초점 거리. 사진에 보이는 얇은 렌즈의 지름은 $4{,}00\,\mathrm{cm}$이고, 렌즈와 줄자 사이의 거리는 $5{,}0\,\mathrm{cm}$이다. 렌즈의 초점 거리는 얼마인가?
- `opho-2021-T~2` (Online Physics Olympiad (OPhO) 2021 · 2; written): 저항기 퍼즐. 직렬과 병렬 연결만을 포함하는 어떤 배열로 배치했을 때 등가 저항이 $\frac{7}{6}\,\Omega$이 되도록 하려면, $1\,\Omega$ 저항기가 최소 몇 개 필요한가?
- `jeem-u1-002` (JEE Main; mc): A length is constructed from the gravitational constant $G$, Planck's constant $h$ and the speed of light $c$ as $L\propto G^{x}h^{y}c^{z}$. The exponents $(x,y,z)$ are: Choices: $(\tfrac12,\tfrac12,-\tfrac32)$ | $(\tfrac12,\tfrac12,-\tfrac12)$ | $(-\tfrac12,\tfrac12,\tfrac32)$ | $(1,1,-3)$
- `fma-u5-005` (F=ma; mc): A solid uniform sphere slides at 7.0 m/s along a smooth floor with no spin, then enters a rough region where friction eventually makes it roll without slipping. What is its center-of-mass speed once it rolls without slipping? Choices: 3.5 m/s | 6.0 m/s | 4.7 m/s | 5.0 m/s | 7.0 m/s
- `apcm-u3-006` (AP Physics C: Mechanics; numeric): A small block sits at the top of a fixed, frictionless hemisphere of radius 1.5 m and is given a negligible nudge so it slides off. Using $g=9.8$ m/s$^2$, find its speed at the instant it leaves the surface of the hemisphere. Answer in m/s.
- `usapho-u6-003` (USAPhO; numeric): A proton beam strikes protons at rest in a hydrogen target. What is the minimum kinetic energy of a beam proton for the reaction $p+p\to p+p+\pi^0$ to be possible? Use $m_pc^2=938.27$ MeV and $m_{\pi^0}c^2=134.98$ MeV. Give the answer in MeV.
- `eotvos-2005-T~2` (Eötvös Competition (Hungary) 2005 · 2; written; has a figure): 삼각 격자에 의한 회절 무늬. 불투명한 판에 그림 5와 같은 '삼각 격자' 배열로 작은 구멍들이 뚫려 있다. 이 판에 파장이 $\lambda$인 단색 레이저 빛을 수직으로 비춘다. 격자 상수는 $d=100\,\lambda$이다. 그림 5 격자에서 $3\,\mathrm{m}$ 떨어진 곳에 놓은 스크린에서 어떤 회절 무늬를 관찰할 수 있는지 (크기와 함께 수평 방향과 연직 방향을 표시하여) 대략적으로 그려라!

### Step 8 (R = 1800)

- `opho-2025-T~9` (Online Physics Olympiad (OPhO) 2025 · 9; written): 병 묘기 2. 병을 비튼 직후, 물병의 안쪽 벽에 물방울이 맺힌다. 이 물방울이 맺히도록 하는 공기의 최소 상대 습도를 구하여라.
- `baupc-1999-T~2` (Berkeley Undergraduate Physics Competition (BAUPC) 1999 · 2; written): 구르는 바퀴의 사진. 바큇살이 있는 바퀴가 땅 위를 구른다. 정지한 카메라가 그 바퀴의 사진을 찍는다. 카메라의 노출 시간이 0이 아니기 때문에, 바큇살은 일반적으로 흐릿하게 찍힌다. 사진에서 바큇살이 흐릿하게 찍히지 않는 위치는 어디인가?
- `eotvos-1949-T~4` (Eötvös Competition (Hungary) 1949 · 4; written): 벽에 튕기는 고무공. 수평한 바닥을 향해 연직선과 $\alpha$ 각을 이루는 방향으로 $c$의 속력으로 고무공을 던진다. 공은 튀어 올라, 충돌 지점에서 $s$만큼 떨어진 연직 벽에 부딪히고, 거기서 튕겨 나와 처음의 수평 바닥에 닿는다. 공기 저항을 무시할 수 있고 모든 충돌이 완전 탄성이라고 가정할 때, 공은 벽으로부터 얼마나 떨어진 곳에 다시 땅에 닿는가? $\alpha=30^\circ$, $s=150\,\mathrm{cm}$, $c=10\,\mathrm{m/sec}$로 계산하여라.
- `apcm-u6-003` (AP Physics C: Mechanics; numeric): A uniform rod (mass 1.2 kg, length 0.90 m) hangs at rest from a frictionless pivot at its top end. A 0.020 kg bullet moving horizontally at 60 m/s strikes the free bottom end and embeds there. Treat the bullet as a point mass. Using $g=9.8$ m/s$^2$, find the maximum angle the rod swings from the vertical. Answer in degrees.
- `usapho-u2-005` (USAPhO; numeric): A uniform thin rod of length $1.5$ m stands vertically on a perfectly frictionless horizontal ice surface and is given a negligible nudge so that it falls over. The lower end slides freely on the ice and never leaves it. Find the speed of the rod's upper end just as the rod becomes horizontal (just before it strikes the ice), in m/s.
- `wopho-2013-T2~T2` (World Physics Olympiad (WoPhO) 2013 · T2; written; has a figure): 두 공 물체. 반지름이 각각 $R_1=2.00\,\mathrm{cm}$, $R_2=4.00\,\mathrm{cm}$인 균일한 공 1과 공 2가 밀도 $\rho=1.50\times10^3\,\mathrm{kg/m^3}$인 같은 재료로 만들어져 있다. 두 공은 그림 1과 같이 단단히 붙어 하나의 강체를 이룬다. 이 문제에서는 두 공 물체라 부르는 이 강체의 여러 가지 운동을 살펴본다. 그림 1: 평평한 수평면 위에 정지해 있는 두 공 물체. 파트 A A1 두 공 물체의 질량 중심에서 공 1의 중심까지의 거리 $x_0$을 구하여라. (0.4점) A2 두 공의 중심을 지나는 축에 대한 두 공 물체의 관성 모멘트 $I_\parallel$를 구하여라. (0.6점) A3 질량 중심을 지나고 두 공의 중심을 잇는 선에 수직인 축에 대한 두 공 물체의 관성…
- `opho-2024-T~25` (Online Physics Olympiad (OPhO) 2024 · 25; written): 세는 문제. 균일한 차가운 중성자 빔(질량 $m=1.67\times10^{-27}\,\mathrm{kg}$, 속력 $v=0.66\,\mathrm{m/s}$)이 너비 $d=0.5\,\mathrm{mm}$인 얇은 슬릿(slit)을 통과한다. 너비 $w=3\,\mathrm{cm}$인 검출기가 슬릿으로부터 거리 $r=15\,\mathrm{m}$ 떨어진 곳에 놓여 있다. 슬릿을 통과한 중성자 중 실제로 검출기에 기록되는 비율(백분율)을 구하라.

### Step 9 (R = 1900)

- `baupc-1998-T~4` (Berkeley Undergraduate Physics Competition (BAUPC) 1998 · 4; written): 정이십면체의 등가 저항. 정이십면체(icosahedron)의 각 모서리는 $1\,\Omega$짜리 저항이다. 인접한 두 꼭짓점 사이의 등가 저항을 구하라. (정이십면체는 20개의 정삼각형으로 이루어진다. 꼭짓점 12개와 모서리 30개를 가지며, 각 꼭짓점에서 5개의 모서리가 만난다.)
- `wopho-2013-T6~6` (World Physics Olympiad (WoPhO) 2013 · 6; written; has a figure): 정십이면체 축전기 회로. 정십이면체의 모서리가 전기 저항을 무시할 수 있는 도선으로 만들어져 있다. 각 도선에는 전기 용량이 $C$인 축전기가 하나씩 들어 있다(그림 참고). 꼭짓점 $A$와 그 이웃 꼭짓점 셋 $B$, $D$, $E$를 표시하자. 도선 $AB$와 $AD$를 떼어 낸다. 꼭짓점 $B$와 $E$ 사이의 전기 용량은 얼마인가?
- `physcup-2021-T2~2` (Physics Cup 2021 · 2; written): 혜성의 궤도. 출제: Thomas Foster (옥스퍼드 대학교). 궤도의 서로 다른 두 점에서 혜성의 속도가 $\vec v_1$와 $\vec v_2$이다. 다음이 성립할 때: (i) $\vec v_1$와 $\vec v_2$가 서로 수직이고 (ii) $|\vec v_1|=2|\vec v_2|$, 궤도의 이심률의 가능한 가장 작은 값은 얼마인가?
- `eupho-2023-T2~T2` (European Physics Olympiad (EuPhO) 2023 · T2; written; has a figure): 두 평면 사이의 벽돌. 무중력 상태에서 작은 벽돌이 두 평행한 평면 사이에 끼어 있다. 평면들은 $z$축에 수직이다. 아래쪽 평면은 $x$축을 따라 일정한 속도 $u_1$으로 움직이고, 위쪽 평면은 $y$축을 따라 일정한 속도 $u_2$로 움직인다. 처음에 벽돌은 정지해 있다. 벽돌과 각 평면 사이의 운동 마찰 계수는 동일하다. a) (4점) $u_1=u_2$일 때, 충분히 긴 시간이 지난 후 벽돌의 속력 $v_\infty$를 구하시오. b) (6점) $u_1\neq u_2$일 때, 충분히 긴 시간이 지난 후 벽돌의 속력 $v_\infty$를 구하시오.
- `baupc-2004-T~6` (Berkeley Undergraduate Physics Competition (BAUPC) 2004 · 6; written; has a figure): 무한히 쌓인 원기둥과 널빤지. 아래 그림에 나타낸, 동일한 무거운 원기둥들과 질량이 없는 널빤지들로 이루어진 무한히 높은 계를 생각하자. 원기둥의 관성 모멘트는 $I=MR^2/2$이다. 각 층마다 두 개의 원기둥이 있고, 층의 수는 무한하다. 원기둥들은 널빤지에 대해 미끄러지지 않지만, 맨 아래 널빤지는 탁자 위를 자유롭게 미끄러질 수 있다. 맨 아래 널빤지를 잡아당겨 수평 방향으로 가속도 $a$로 가속시킨다면, 맨 아래 줄 원기둥들의 수평 가속도는 얼마인가?
- `wopho-2012-T7~7` (World Physics Olympiad (WoPhO) 2012 · 7; written; has a figure): 떨어지는 공 자석. 질량 $m$, 반지름 $a$인 속이 찬 공 자석(영구 자화 $M_0$이 고르다)을 금속 전도관 위에서 떨어뜨린다. 관의 안쪽 반지름은 $a$보다 아주 조금 크고, 관의 두께는 $\Delta\ll a$이다. 금속의 전도도를 $\sigma$, 중력 가속도를 $g$로 나타낸다. 공 자석을 가만히 놓으면 떨어지기 시작하여 결국 어떤 종단 속도에 이른다. 자세한 사항은 아래 모식도에 있으며, 단순화를 위한 가정은 다음과 같다. - 공기 마찰과 공과 관 사이의 마찰은 무시한다. - 간단히 하려고, 공의 자화는 연직 아래 방향이고 공은 떨어지는 동안 회전하지 않는다고 가정해도 된다. (a). 공 자석에 작용하는 자기 제동력을 주어진 양과 관련 물리 상수로 계산하여라. (b). 자석 공의 종단 속도를 계산하여라. (c). 자석 공이 종…
- `physcup-2018-T2~2` (Physics Cup 2018 · 2; written): 가속하는 우주선에서 쫓는 미사일. 우주선이 (승객이 느끼는) 일정한 가속도 $g$로 직선을 따라 나아간다. 어느 순간 우주선이 운동 방향으로 미사일 두 개를 쏘는데, 하나는 속력 $v$(빛의 속력 $c$와 견줄 만하다), 다른 하나는 속력 $2v$이다(이것은 우주선 좌표계에서의 속력이다). 첫째 미사일을 따라잡는 때와 둘째 미사일을 따라잡는 때 사이의 우주선 안 고유 시간 간격을 구하여라.

## Three judgments

For each problem, judge it three times, independently:

1. **Judgment A, the solver**: sketch the solution path (in your head, not in the output) and count the steps; rate from that.
2. **Judgment B, the examiner**: compare the problem with the anchors and the table; where would it sit in a real exam paper?
3. **Judgment C, the student**: think about what a student at the candidate step would find hard (traps, setup, time),
   and how many of the rubric's marks they would still collect (for `written`) or how guessing helps (for `mc`).

Do not copy one judgment into the next; if they differ, keep them different. The label is the median of the three
(the import script computes it); the spread between them tells us how sure the label is.

## Output

Write `tools/problem-bank/difficulty-results/<batch>.jsonl` (create the folder if needed), one JSON object per line,
one line per problem, same order as the batch, nothing else in the file (no Markdown, no comments):

```json
{"id":"<id from the batch>","judgments":[{"step":5.5,"p_median":0.55,"sub":{"concept":3,"computation":2,"steps":4,"traps":3,"minutes":6}},{"step":5.0,"p_median":0.6,"sub":{"concept":3,"computation":2,"steps":4,"traps":2,"minutes":5}},{"step":6.0,"p_median":0.5,"sub":{"concept":3,"computation":3,"steps":5,"traps":3,"minutes":7}}],"reason":"Energy conservation with a moving incline; the normal force does work in the ground frame, a common trap.","flags":[]}
```

- `id`: exactly as in the batch. Every id of the batch once; no ids from elsewhere.
- `judgments`: exactly three objects. `step` a number 1.0–10.0 with at most one decimal (the level scoring about
  50 %); `p_median` 0.05–0.95 (the median score fraction at the problem's own level);
  `sub.concept`, `sub.computation`, `sub.traps` integers 1–5; `sub.steps` integer 1–15; `sub.minutes` integer 1–90.
- `reason`: one or two sentences in English: what drives the difficulty (and, for `written`, where the partial
  marks come from). No solution, no final answer.
- `flags`: any of `"fig_unseen"` (a figure mattered but you could not see it), `"unclear"` (the statement is
  incomplete or garbled), `"multi_part"` (several parts of quite different difficulty), `"answer_in_text"`
  (the statement gives the answer away). Empty list if none.

If you stop part way, the lines already written are kept; the import script reports the missing ids.
