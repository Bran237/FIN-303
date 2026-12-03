// Problem statements are adapted from the supplied Chapter 9 and 10 screenshots.
const note = (num, title, notes, formulas, hw) => ({ num, title, notes, formulas, hw });
const problem = (id, title, q, parts) => ({ id, title, q, parts });
const part = (ask, f, rows, answer, l) => ({ ask, f, rows, ans: [ask, answer], l });
const step = (label, value) => [label, value];

const terms = [
  ['a. Proxy, proxy fight, takeover', 'A proxy authorizes someone to vote a shareholder’s shares. A proxy fight is a contest to collect enough proxy votes to influence corporate control. A takeover is the acquisition of control of a company.'],
  ['b. Preemptive right', 'The right, when granted, to buy a proportionate share of new issues and preserve ownership percentage.'],
  ['c. Classified stock, founders’ shares', 'Classified stock has distinct classes with different rights. Founders’ shares are a class issued to founders that can carry special voting rights.'],
  ['d. Marginal investor, intrinsic value, market price', 'The marginal investor’s buying and selling helps set the market price. Intrinsic value is an estimate based on expected cash flows and risk. Market price is the price at which the stock currently trades.'],
  ['e. Required, expected, and realized return', 'Required return compensates investors for risk. Expected return is the forecast based on price and anticipated cash flows. Realized return uses the dividend and price change that actually occurred.'],
  ['f. Capital gains yield, dividend yield, total return, growth', 'Capital gains yield is the expected change in price divided by initial price. Dividend yield is the next dividend divided by initial price. Their sum is expected total return. In the constant-growth model, capital gains yield equals the dividend growth rate g.'],
  ['g. Zero-growth stock', 'A stock expected to pay the same dividend forever. Its value is the annual dividend divided by the required return.'],
  ['h. Gordon model, nonconstant growth', 'The Gordon model discounts dividends growing forever at constant g, with r > g. Nonconstant growth calls for projecting individual dividends until a stable growth rate begins.'],
  ['i. Corporate valuation model', 'Discount operating free cash flows at WACC, add nonoperating assets, subtract debt and preferred claims, and divide common equity value by shares outstanding.'],
  ['j. Horizon date and horizon value', 'The horizon date is the end of the explicit forecast. Horizon value is the value at that date of cash flows beyond it.'],
  ['k. Preferred stock', 'A class with priority over common stock for dividends and liquidation proceeds, typically with a stated dividend. A perpetual fixed dividend is valued as a perpetuity.'],
];

const stockNotes = [
  note('9.1', 'Common stock ownership and voting', [terms[0][1], terms[1][1], terms[2][1]], [], ['st1|Voting and ownership|a,b,c']),
  note('9.2', 'Stock values and returns', [terms[3][1], terms[4][1], terms[5][1]], ['Expected return = D₁/P₀ + (P₁ − P₀)/P₀'], ['st1|Value and return|d,e,f', 'q93', 'q94']),
  note('9.3', 'Dividend discount models', ['Use the first dividend after the valuation date. Check that the required return exceeds perpetual growth. Project dividends year by year until stable growth begins.'], ['Dₜ = Dₜ₋₁(1 + gₜ)', 'Pₜ = Dₜ₊₁/(rₛ − g)', 'P₀ = PV of explicit dividends + PV of horizon value'], ['st1|Dividend models and horizon|g,h,j', 'p91', 'p92', 'p93', 'p94', 'p911', 'p912', 'p913']),
  note('9.4', 'Corporate valuation', [terms[8][1]], ['Operating value = FCF₁/(WACC − g) for constant growth', 'Price per share = (Operating value + nonoperating assets − debt − preferred stock) / common shares'], ['st1|Corporate valuation|i', 'p95']),
  note('9.5', 'Preferred stock', [terms[10][1]], ['Preferred share value = Dₚ/rₚ'], ['st1|Preferred stock|k']),
];

const stockProblems = [
  problem('p91', 'Problem 9-1 · Dividends per share', 'Weston just paid $1.00 per share. Dividends grow 12% for three years, then 5% annually. Find the next five dividends.', [
    part('Years 1–5', 'Dₜ = Dₜ₋₁(1 + gₜ)', [step('Apply 12% for years 1 through 3', '1.12, 1.2544, 1.404928'), step('Apply 5% to the preceding dividend in years 4 and 5', '1.4751744, 1.54893312')], '$1.12, $1.25, $1.40, $1.48, $1.55'),
  ]),
  problem('p92', 'Problem 9-2 · Constant-growth valuation', 'Tresnan expects D₁ = $1.80, perpetual growth of 4%, and a required return of 10%. Find the current price.', [
    part('Current price', 'P₀ = D₁/(rₛ − g)', [step('Divide $1.80 by 0.10 − 0.04', '$30.00')], '$30.00'),
  ]),
  problem('p93', 'Problem 9-3 · Price and required return', 'Holtzman trades at $38.00, just paid $2.00, and grows 5% annually. Find the price in one year and the required return.', [
    part('Price in one year', 'P₁ = P₀(1 + g)', [step('Grow the current price by 5%', '$38 × 1.05')], '$39.90'),
    part('Required return', 'rₛ = D₁/P₀ + g', [step('Grow the $2.00 dividend to $2.10'), step('Add $2.10/$38 and 5%')], '10.53%'),
  ]),
  problem('p94', 'Problem 9-4 · Nonconstant growth', 'Holt just paid $2.75. Dividends grow 18% for two years, then 6% forever. The required return is 12%.', [
    part('Horizon date', '', [step('The last year before stable growth is year 2')], 'End of year 2', 'a'),
    part('Horizon value', 'P₂ = D₃/(rₛ − g)', [step('Find D₂ and apply 6% growth to calculate D₃', '$3.8291 × 1.06'), step('Divide D₃ by 0.12 − 0.06')], '$67.65', 'b'),
    part('Current intrinsic value', 'P₀ = D₁/(1 + rₛ) + (D₂ + P₂)/(1 + rₛ)²', [step('Discount the year-1 dividend', '$3.245/1.12'), step('Discount the year-2 dividend and unrounded horizon value and add both present values')], '$59.88', 'c'),
  ]),
  problem('p95', 'Problem 9-5 · Corporate valuation', 'Scampini expects FCF₁ of $25 million and perpetual growth of 4%. WACC is 10%. It has no debt, preferred stock, or nonoperating assets, and 40 million common shares.', [
    part('Value per share', 'Value per share = [FCF₁/(WACC − g)]/shares', [step('Find operating value', '$25 million/0.06 = $416.6667 million'), step('Divide by 40 million shares')], '$10.42'),
  ]),
  problem('p911', 'Problem 9-11 · Future stock price', 'A stock expects D₁ = $2.75 and 5% perpetual growth. The required return is 15%. Find the price in four years.', [
    part('Year-4 price', 'P₄ = D₅/(rₛ − g)', [step('Grow D₁ four times to find D₅', '$2.75 × 1.05⁴'), step('Divide by 0.10')], '$33.43'),
  ]),
  problem('p912', 'Problem 9-12 · Gordon model limits', 'Mather just paid $1.25 and has an 8% required return. Consider perpetual growth rates of −2%, 0%, 3%, 5%, 8%, and 12%.', [
    part('Values at −2%, 0%, 3%, and 5%', 'P₀ = D₀(1 + g)/(rₛ − g)', [step('For each growth rate, grow $1.25 once and divide by 0.08 − g')], '$12.25, $15.63, $25.75, $43.75', 'a'),
    part('Values at 8% and 12%', '', [step('At 8%, the denominator is zero. At 12%, the algebraic shortcut yields −$35.00, but the dividend present-value series diverges in both cases.')], 'No finite Gordon value in either case', 'b'),
    part('Can growth exceed the required return?', '', [step('A firm can grow faster for a finite period. Use a separate stable phase whose perpetual growth is below the required return.')], 'Temporarily, yes. For a finite perpetual valuation, g must be below rₛ.', 'c'),
  ]),
  problem('p913', 'Problem 9-13 · Implied growth and future price', 'Justus expects D₁ = $2.25 and has beta 0.9. The risk-free rate is 4.9%, the market risk premium is 5%, and the equilibrium price is $46.00. Find the expected price in three years.', [
    part('Year-3 price', 'rₛ = rRF + β(RPM), g = rₛ − D₁/P₀, P₃ = P₀(1 + g)³', [step('Use CAPM to find the required return', '4.9% + 0.9 × 5% = 9.4%'), step('Subtract the dividend yield to find growth', '9.4% − $2.25/$46 ≈ 4.5087%'), step('Compound $46 for three years using unrounded growth')], '$52.51'),
  ]),
];

const costNotes = [
  note('10.1', 'After-tax cost of debt', ['Use the current yield investors require on new debt. Multiply by one minus the marginal tax rate when interest is deductible.'], ['After-tax debt cost = rᵈ(1 − T)'], ['p101']),
  note('10.2', 'Cost of preferred stock', ['For perpetual preferred stock, divide the annual preferred dividend by net issue proceeds per share.'], ['rₚ = Dₚ / net proceeds per share'], ['p102']),
  note('10.3', 'Cost of common equity and flotation', ['Retained earnings have an opportunity cost. Estimate it with the dividend growth model or CAPM. Use net proceeds in the dividend yield when the question specifies flotation costs for a new issue.'], ['rₛ = D₁/P₀ + g', 'rₑ = D₁/[P₀(1 − F)] + g', 'rₛ = rRF + β(RPM)'], ['p103', 'p104', 'p108']),
  note('10.4', 'Weighted average cost of capital', ['Use target capital structure weights and the after-tax cost of debt. Include only the sources of financing in the target mix.'], ['WACC = wᵈrᵈ(1 − T) + wₚrₚ + wₛrₛ'], ['p103', 'p108']),
];

const costProblems = [
  problem('p101', 'Problem 10-1 · After-tax cost of debt', 'Holmes has outstanding bonds with an 8% coupon and 10% yield to maturity. New bonds would yield about 10%. The marginal tax rate is 25%.', [
    part('After-tax cost of debt', 'rᵈ(1 − T)', [step('Use the expected yield on new debt and apply the tax adjustment', '10% × 0.75')], '7.50%'),
  ]),
  problem('p102', 'Problem 10-2 · Cost of preferred stock', 'Torch can issue perpetual preferred stock at $57 per share and pay $6 annually per share.', [
    part('Cost of preferred stock', 'rₚ = Dₚ/Pₚ', [step('Divide the annual dividend by proceeds per share', '$6/$57')], '10.53%'),
  ]),
  problem('p103', 'Problem 10-3 · Cost of common equity', 'Pearson targets 30% debt and 70% common equity, with no preferred. Its bond yield is 9%, its tax rate is 25%, and its WACC is 10.50%.', [
    part('Cost of common equity', 'rₛ = [WACC − wᵈrᵈ(1 − T)]/wₛ', [step('Find weighted after-tax debt cost', '0.30 × 9% × 0.75 = 2.025%'), step('Subtract from WACC and divide by the equity weight', '(10.50% − 2.025%)/0.70')], '12.11%'),
  ]),
  problem('p104', 'Problem 10-4 · Equity with and without flotation', 'Jarett & Sons trades at $30 per share, expects D₁ = $1.00, and grows 4% per year. A new issue would incur 10% flotation costs.', [
    part('Cost using retained earnings', 'rₛ = D₁/P₀ + g', [step('Add the dividend yield and growth', '$1/$30 + 4%')], '7.33%', 'a'),
    part('Cost of new equity', 'rₑ = D₁/[P₀(1 − F)] + g', [step('Compute net proceeds', '$30 × 0.90 = $27'), step('Add the dividend yield on net proceeds and growth', '$1/$27 + 4%')], '7.70%', 'b'),
  ]),
  problem('p108', 'Problem 10-8 · Common equity cost and WACC', 'Palencia targets 35% debt and 65% common equity. Before-tax debt costs 8%, the marginal tax rate is 25%, P₀ is $22, and D₀ is $2.25 with 5% perpetual growth.', [
    part('Cost of common equity', 'rₛ = D₀(1 + g)/P₀ + g', [step('Grow the dividend one year', '$2.25 × 1.05 = $2.3625'), step('Divide by price and add growth', '$2.3625/$22 + 5%')], '15.74%'),
    part('WACC', 'WACC = wᵈrᵈ(1 − T) + wₛrₛ', [step('Find after-tax debt cost', '8% × 0.75 = 6%'), step('Weight both costs using unrounded equity cost', '0.35 × 6% + 0.65 × 15.738636…%')], '12.33%'),
  ]),
];

const stockQuestions = [
  {
    id: 'q93', title: 'Question 9-3 · Payout and return',
    q: 'How can a decision to pay more dividends and retain less earnings change the split between dividend yield and capital gains yield?',
    body: '<p>A higher payout increases the dividend relative to what it would otherwise be. Retaining less can reduce reinvestment and expected growth, lowering capital gains yield. The change in dividend yield also depends on how the stock price responds.</p>',
  },
  {
    id: 'q94', title: 'Question 9-4 · Holding periods and value',
    q: 'Two investors agree on GE’s next dividend, dividend growth, and risk. One plans to hold for two years and the other for ten. Should they pay the same price?',
    body: '<p>Yes, if they also use the same required return and value the resale price consistently. Each discounts the dividends through their sale date plus the resale price, which reflects dividends after that date. Both calculations then produce the same present value.</p>',
  },
];

function buildChapter({ id, title, notebook, homework, homeworkConcept = [], st1, quiz, mistakes, diffs }) {
  return {
    id, title, notebook, homework, homeworkConcept, st1,
    st1q: st1 && Object.fromEntries(st1.map(([term]) => [term[0], term.slice(3)])),
    summary: '<p>Study notes based on the supplied textbook screenshots.</p>' + notebook.map(section =>
      '<h2>' + section.title + '</h2><ul>' + section.notes.map(text => '<li>' + text + '</li>').join('') + '</ul>' +
      section.formulas.map(formula => '<div class="formula">' + formula + '</div>').join('')).join(''),
    calcNote: 'Use decimals in the formulas and keep intermediate values unrounded.',
    cards: [
      ...(st1 || []).map(([term, definition]) => ({ k: 'term', f: term.slice(3), b: definition })),
      ...notebook.flatMap(section => section.formulas.map(formula => ({ k: 'formula', f: 'Complete: ' + formula.split(' = ')[0] + ' = ?', b: formula }))),
    ],
    quiz,
    exam: {
      concepts: notebook.map(section => section.title),
      formulas: notebook.flatMap(section => section.formulas.map(formula => [formula, section.title])),
      mistakes, diffs,
      selftest: quiz.map((_, index) => index),
      checklist: notebook.map(section => section.title),
    },
  };
}

export const SUPPLEMENTAL_CHAPTERS = [
  buildChapter({
    id: 'ch9', title: 'Chapter 9: Stocks and Their Valuation',
    notebook: stockNotes, homework: stockProblems, homeworkConcept: stockQuestions, st1: terms,
    quiz: [
      { q: 'Which dividend goes into the Gordon model for P₄?', o: ['D₄', 'D₅', 'D₁', 'D₀'], a: 1, e: 'Use the first dividend after the valuation date.' },
      { q: 'What condition gives a finite value in the perpetual dividend growth model?', o: ['g = rₛ', 'g > rₛ', 'g < rₛ', 'g must equal zero'], a: 2, e: 'Discounted dividends converge when the required return exceeds growth.' },
      { q: 'At what rate do you discount operating free cash flows?', o: ['WACC', 'Dividend yield', 'Cost of preferred stock', 'Growth rate'], a: 0, e: 'Operating free cash flows are available to all capital providers.' },
      { q: 'What do you discount at the end of the explicit dividend forecast?', o: ['Only the horizon value', 'Only the last forecast dividend', 'The last dividend plus horizon value', 'All forecast dividends as one amount'], a: 2, e: 'The last explicit dividend and the horizon value occur on the same date.' },
    ],
    mistakes: ['Using D₀ instead of D₁ for today’s stock value.', 'Leaving the horizon value undiscounted.', 'Applying the Gordon model when g ≥ rₛ.'],
    diffs: [['Market price vs. intrinsic value', 'Observed trading price vs. estimated present value.'], ['Dividends vs. operating free cash flow', 'Dividends go to shareholders. Operating free cash flow is available to all capital providers.']],
  }),
  buildChapter({
    id: 'ch10', title: 'Chapter 10: The Cost of Capital',
    notebook: costNotes, homework: costProblems,
    quiz: [
      { q: 'Which number is the starting point for estimating the cost of newly issued debt?', o: ['The old coupon rate', 'The required yield on new debt', 'The marginal tax rate', 'The preferred dividend yield'], a: 1, e: 'Use the rate the firm expects to pay for new borrowing.' },
      { q: 'What belongs in the denominator of the dividend yield when computing new common equity cost with flotation?', o: ['D₀', 'WACC', 'P₀(1 − F)', 'P₀(1 + F)'], a: 2, e: 'Flotation reduces the net proceeds received by the company.' },
      { q: 'Which financing cost gets the (1 − T) adjustment in WACC?', o: ['Debt', 'Preferred stock', 'Common equity', 'All three'], a: 0, e: 'The adjustment reflects the tax deductibility of interest in these problems.' },
      { q: 'Which weights should you use when a problem gives a target capital structure?', o: ['Equal weights', 'Target weights', 'Coupon rates', 'Dividend yields'], a: 1, e: 'WACC weights reflect the target share of each financing source.' },
    ],
    mistakes: ['Using the historical coupon in place of a current borrowing yield.', 'Using D₀ in the dividend growth formula without growing it one year.', 'Applying the debt tax adjustment to preferred or common equity.'],
    diffs: [['Before-tax vs. after-tax debt cost', 'Multiply the borrowing yield by (1 − T) to account for the interest tax shield.'], ['Retained earnings vs. newly issued common stock', 'The dividend-growth estimate for new shares uses net proceeds when flotation applies.']],
  }),
];
