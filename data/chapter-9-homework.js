// Chapter 9 homework prompts from the supplied textbook screenshots.
const problem = (id, title, q, parts) => ({ id, title, q, parts });
const part = (ask, f, rows, answer, l) => ({ ask, f, rows, ans: [ask, answer], l });

export const CHAPTER_9_PROBLEMS = [
  problem('p91', 'Problem 9-1 · DPS calculation', 'Weston Corporation just paid a dividend of $1.00 a share (i.e., D<sub>0</sub> = $1.00). The dividend is expected to grow 12% a year for the next 3 years and then at 5% a year thereafter. What is the expected dividend per share for each of the next 5 years?', [
    part('Expected dividends per share', 'D<sub>t</sub> = D<sub>t−1</sub>(1 + g<sub>t</sub>)', [
      ['Year 1: Multiply the dividend just paid by 1.12.', '$1.00 × 1.12 = $1.12'],
      ['Year 2: Multiply the year 1 dividend by 1.12.', '$1.12 × 1.12 = $1.2544'],
      ['Year 3: Multiply the year 2 dividend by 1.12.', '$1.2544 × 1.12 = $1.404928'],
      ['Year 4: Switch to 5% growth.', '$1.404928 × 1.05 = $1.4751744'],
      ['Year 5: Apply another year of 5% growth.', '$1.4751744 × 1.05 = $1.54893312'],
    ], 'Years 1–5: $1.12, $1.25, $1.40, $1.48, and $1.55'),
  ]),
  problem('p92', 'Problem 9-2 · Constant growth valuation', 'Tresnan Brothers is expected to pay a $1.80 per share dividend at the end of the year (i.e., D<sub>1</sub> = $1.80). The dividend is expected to grow at a constant rate of 4% a year. The required rate of return on the stock, r<sub>s</sub>, is 10%. What is the stock’s current value per share?', [
    part('Current stock value per share', 'P<sub>0</sub> = D<sub>1</sub>/(r<sub>s</sub> − g)', [
      ['Find the spread between the required return and growth.', '0.10 − 0.04 = 0.06'],
      ['Divide the next dividend by the spread.', '$1.80/0.06 = $30.00'],
    ], '$30.00'),
  ]),
  problem('p93', 'Problem 9-3 · Constant growth valuation', 'Holtzman Clothiers’s stock currently sells for $38.00 a share. It just paid a dividend of $2.00 a share (i.e., D<sub>0</sub> = $2.00). The dividend is expected to grow at a constant rate of 5% a year. What stock price is expected 1 year from now? What is the required rate of return?', [
    part('Price in one year', 'P<sub>1</sub> = P<sub>0</sub>(1 + g)', [
      ['In the constant growth model, price grows at the dividend growth rate.', '$38.00 × 1.05 = $39.90'],
    ], '$39.90'),
    part('Required return', 'r<sub>s</sub> = D<sub>1</sub>/P<sub>0</sub> + g', [
      ['Grow the dividend just paid by 5%.', 'D<sub>1</sub> = $2.00 × 1.05 = $2.10'],
      ['Add the expected dividend yield and capital gains yield.', '$2.10/$38.00 + 0.05 = 10.5263%'],
    ], '10.53%'),
  ]),
  problem('p94', 'Problem 9-4 · Nonconstant growth valuation', 'Holt Enterprises recently paid a dividend, D<sub>0</sub>, of $2.75. It expects to have nonconstant growth of 18% for 2 years followed by a constant rate of 6% thereafter. The firm’s required return is 12%.<ol type="a"><li>How far away is the horizon date?</li><li>What is the firm’s horizon, or continuing, value?</li><li>What is the firm’s intrinsic value today, P̂<sub>0</sub>?</li></ol>', [
    part('Horizon date', '', [
      ['The last year of the 18% growth period is year 2. The first dividend to grow at 6% is paid at the end of year 3.'],
    ], 'End of year 2', 'a'),
    part('Horizon, or continuing, value', 'P<sub>2</sub> = D<sub>3</sub>/(r<sub>s</sub> − g)', [
      ['Use 18% growth for two years.', 'D<sub>2</sub> = $2.75 × 1.18<sup>2</sup> = $3.8291'],
      ['Grow the year 2 dividend by the long-run 6% rate.', 'D<sub>3</sub> = $3.8291 × 1.06 = $4.058846'],
      ['Value the dividends from year 3 onward as of the end of year 2.', '$4.058846/(0.12 − 0.06) = $67.647433…'],
    ], '$67.65', 'b'),
    part('Intrinsic value today', 'P<sub>0</sub> = D<sub>1</sub>/(1 + r<sub>s</sub>) + (D<sub>2</sub> + P<sub>2</sub>)/(1 + r<sub>s</sub>)<sup>2</sup>', [
      ['Find the year 1 dividend and discount it one year.', '($2.75 × 1.18)/1.12 ≈ $2.8973'],
      ['Discount the year 2 dividend and unrounded horizon value two years.', '($3.8291 + $67.647433…)/1.12<sup>2</sup> ≈ $56.9807'],
      ['Add the present values.', '$2.8973 + $56.9807 ≈ $59.8780'],
    ], '$59.88', 'c'),
  ]),
  problem('p95', 'Problem 9-5 · Corporate valuation', 'Scampini Technologies is expected to generate $25 million in free cash flow next year, and FCF is expected to grow at a constant rate of 4% per year indefinitely. Scampini has no debt or preferred stock, its WACC is 10%, and it has zero nonoperating assets. If Scampini has 40 million shares of stock outstanding, what is the stock’s value per share?', [
    part('Stock value per share', 'Operating value = FCF<sub>1</sub>/(WACC − g)', [
      ['Discount the growing free cash flows at the WACC.', '$25 million/(0.10 − 0.04) = $416.6667 million'],
      ['With no nonoperating assets, debt, or preferred stock, equity value equals operating value. Divide by the shares outstanding.', '$416.6667 million/40 million ≈ $10.4167'],
    ], '$10.42'),
  ]),
  problem('p911', 'Problem 9-11 · Valuation of a constant growth stock', 'A stock is expected to pay a dividend of $2.75 at the end of the year (i.e., D<sub>1</sub> = $2.75), and it should continue to grow at a constant rate of 5% a year. If its required return is 15%, what is the stock’s expected price 4 years from today?', [
    part('Expected stock price four years from today', 'P<sub>4</sub> = D<sub>5</sub>/(r<sub>s</sub> − g)', [
      ['Use the dividend one year after the valuation date. Grow the year 1 dividend by four years.', 'D<sub>5</sub> = $2.75 × 1.05<sup>4</sup> ≈ $3.342642'],
      ['Divide the year 5 dividend by the spread.', '$3.342642/(0.15 − 0.05) ≈ $33.4264'],
    ], '$33.43'),
  ]),
  problem('p912', 'Problem 9-12 · Valuation of a constant growth stock', 'Investors require an 8% rate of return on Mather Company’s stock (i.e., r<sub>s</sub> = 8%).<ol type="a"><li>What is its value if the previous dividend was D<sub>0</sub> = $1.25 and investors expect dividends to grow at a constant annual rate of (1) −2%, (2) 0%, (3) 3%, or (4) 5%?</li><li>Using data from part a, what would the Gordon (constant growth) model value be if the required rate of return was 8% and the expected growth rate was (1) 8% or (2) 12%? Are these reasonable results? Explain.</li><li>Is it reasonable to think that a constant growth stock could have g &gt; r<sub>s</sub>? Why or why not?</li></ol>', [
    part('Prices at the four growth rates', 'P<sub>0</sub> = D<sub>0</sub>(1 + g)/(r<sub>s</sub> − g)', [
      ['At −2% growth:', '$1.25(0.98)/(0.08 − (−0.02)) = $12.25'],
      ['At 0% growth:', '$1.25/0.08 = $15.625'],
      ['At 3% growth:', '$1.25(1.03)/(0.08 − 0.03) = $25.75'],
      ['At 5% growth:', '$1.25(1.05)/(0.08 − 0.05) = $43.75'],
    ], '−2%: $12.25. 0%: $15.63. 3%: $25.75. 5%: $43.75.', 'a'),
    part('Meaning of the model results at 8% and 12%', 'P<sub>0</sub> = D<sub>0</sub>(1 + g)/(r<sub>s</sub> − g)', [
      ['At 8% growth, the denominator is zero, so the formula is undefined. The discounted dividends do not decline and their sum diverges.', '$1.25(1.08)/(0.08 − 0.08) = $1.35/0'],
      ['At 12% growth, the algebraic expression gives a negative number. The discounted dividends increase over time, so they cannot be valued with this formula.', '$1.25(1.12)/(0.08 − 0.12) = −$35.00'],
    ], 'Neither growth rate produces a finite value under the model.', 'b'),
    part('Can perpetual growth exceed the required return?', '', [
      ['Growth can exceed the required return for a limited period. In that case, value that period separately and apply the constant growth model after the growth rate falls below the required return.'],
    ], 'A finite constant growth valuation requires g &lt; r<sub>s</sub>.', 'c'),
  ]),
  problem('p913', 'Problem 9-13 · Constant growth', 'You are considering an investment in Justus Corporation’s stock, which is expected to pay a dividend of $2.25 a share at the end of the year (D<sub>1</sub> = $2.25) and has a beta of 0.9. The risk-free rate is 4.9%, and the market risk premium is 5%. Justus currently sells for $46.00 a share, and its dividend is expected to grow at some constant rate, g. Assuming the market is in equilibrium, what does the market believe will be the stock price at the end of 3 years? (That is, what is P̂<sub>3</sub>?)', [
    part('Expected stock price in three years', 'r<sub>s</sub> = r<sub>RF</sub> + β(RP<sub>M</sub>), g = r<sub>s</sub> − D<sub>1</sub>/P<sub>0</sub>, P<sub>3</sub> = P<sub>0</sub>(1 + g)<sup>3</sup>', [
      ['Use the CAPM to find the required return.', '4.9% + 0.9(5%) = 9.4%'],
      ['In equilibrium, subtract the expected dividend yield to find the implied growth rate.', '9.4% − $2.25/$46.00 ≈ 4.5087%'],
      ['Grow the current price for three years using the unrounded rate.', '$46.00(1.0450869565…)<sup>3</sup> ≈ $52.5067'],
    ], '$52.51'),
  ]),
];

export const CHAPTER_9_QUESTIONS = [
  {
    id: 'q93',
    title: 'Question 9-3 · Dividend payout and return',
    q: 'If you bought a share of common stock, you would probably expect to receive dividends plus an eventual capital gain. Would the distribution between the dividend yield and the capital gains yield be influenced by the firm’s decision to pay more dividends rather than to retain and reinvest more of its earnings? Explain.',
    body: '<p>Yes. In the constant growth model, the expected capital gains yield equals the dividend growth rate, g. Holding the return on equity constant, a higher payout leaves less to reinvest and reduces g. At an unchanged required return, the expected dividend yield D<sub>1</sub>/P<sub>0</sub> rises by the amount that g falls.</p>',
  },
  {
    id: 'q94',
    title: 'Question 9-4 · Holding periods and value',
    q: 'Two investors are evaluating GE’s stock for possible purchase. They agree on the expected value of D<sub>1</sub> and on the expected future dividend growth rate. Further, they agree on the riskiness of the stock. However, one investor normally holds stocks for 2 years, while the other holds stocks for 10 years. On the basis of the type of analysis done in this chapter, should they both be willing to pay the same price for GE’s stock? Explain.',
    body: '<p>Yes, assuming they apply the same required return and the same valuation model. Each investor discounts the dividends received during their holding period and the expected sale price. The sale price accounts for the value of dividends after the sale, so both investors arrive at the same value today.</p>',
  },
];
