import {
  annualRepayment,
  division293Tax,
  incomeTax,
  investmentTaxRate,
  marginalRate,
  medicareSurchargeRate,
  oldestIndex,
  preservationAgeFor,
  preservationAgeOf,
  realRate,
  realisedShare,
  taxableShare,
} from "./fire-tax";
import { defaultFireInputs, defaultFirePerson } from "./fire-defaults";

const { taxBrackets, medicareLevyRate } = defaultFireInputs();

describe("fire-tax", () => {
  it("deflates a nominal rate with the Fisher equation", () => {
    expect(realRate(0.08, 0.04)).toBeCloseTo(0.0384615, 6);
    expect(realRate(0.03, 0.03)).toBe(0);
  });

  it("taxes income by bracket plus the Medicare levy (2026-27 rates)", () => {
    expect(incomeTax(18200, taxBrackets, medicareLevyRate)).toBe(0);
    expect(incomeTax(-5000, taxBrackets, medicareLevyRate)).toBe(0);
    // 26,800 x 15% + 55,000 x 30% = 20,520, plus 2% of 100,000.
    expect(incomeTax(100000, taxBrackets, medicareLevyRate)).toBeCloseTo(
      22520,
      6,
    );
    // Brackets given out of order give the same answer.
    expect(
      incomeTax(100000, [...taxBrackets].reverse(), medicareLevyRate),
    ).toBeCloseTo(22520, 6);
  });

  it("gives the marginal rate including the levy, and none below the threshold", () => {
    expect(marginalRate(10000, taxBrackets, medicareLevyRate)).toBe(0);
    expect(marginalRate(100000, taxBrackets, medicareLevyRate)).toBeCloseTo(
      0.32,
      10,
    );
    expect(marginalRate(250000, taxBrackets, medicareLevyRate)).toBeCloseTo(
      0.47,
      10,
    );
  });

  it("credits franking, halves discounted gains and leaves unrealised gains untaxed", () => {
    const mix = {
      frankedDividends: 0.5,
      unfrankedIncome: 0,
      discountedGains: 0.5,
      undiscountedGains: 0,
      unrealisedGains: 0,
    };
    // 0.5 x (0.32 - 0.30) + 0.5 x 0.32 x 0.5
    expect(investmentTaxRate(0.32, mix, 0.3)).toBeCloseTo(0.09, 10);
    // At a nil marginal rate franking credits are refunded.
    expect(investmentTaxRate(0, mix, 0.3)).toBeCloseTo(-0.15, 10);
    expect(
      realisedShare({ ...mix, unrealisedGains: 0.7, discountedGains: 0 }),
    ).toBeCloseTo(0.3, 10);
  });

  it.each([
    ["1960-06-30", 55],
    ["1960-07-01", 56],
    ["1961-07-01", 57],
    ["1962-07-01", 58],
    ["1964-06-30", 59],
    ["1964-07-01", 60],
    ["1990-01-01", 60],
  ])("gives preservation age for a birth on %s as %i", (date, age) => {
    expect(preservationAgeFor(date)).toBe(age);
  });

  it("charges the surcharge tier the income passes, and none with hospital cover", () => {
    const surcharge = defaultFireInputs().medicareLevySurcharge!;
    const uncovered = { ...surcharge, applies: true };
    expect(medicareSurchargeRate(105000, uncovered)).toBe(0);
    expect(medicareSurchargeRate(105001, uncovered)).toBe(0.01);
    expect(medicareSurchargeRate(130000, uncovered)).toBe(0.0125);
    expect(medicareSurchargeRate(200000, uncovered)).toBe(0.015);
    expect(medicareSurchargeRate(200000, surcharge)).toBe(0);
    expect(medicareSurchargeRate(200000, undefined)).toBe(0);
  });

  it("counts franked dividends grossed up, half of discounted gains and no unrealised growth as income", () => {
    const mix = {
      frankedDividends: 0.2,
      unfrankedIncome: 0.1,
      discountedGains: 0.2,
      undiscountedGains: 0.1,
      unrealisedGains: 0.4,
    };
    expect(taxableShare(mix, 0.3)).toBeCloseTo(0.2 / 0.7 + 0.1 + 0.1 + 0.1, 10);
  });

  it("taxes only the concessional contributions over the Division 293 threshold", () => {
    const div293 = { threshold: 250000, rate: 0.15 };
    expect(division293Tax(200000, 30000, div293)).toBe(0);
    // 240,000 + 30,000 passes by 20,000: only that much is taxed.
    expect(division293Tax(240000, 30000, div293)).toBeCloseTo(3000, 6);
    // Well over: every contribution is taxed.
    expect(division293Tax(400000, 30000, div293)).toBeCloseTo(4500, 6);
    expect(division293Tax(400000, 30000, undefined)).toBe(0);
  });

  it("honours a preservation age override", () => {
    const person = { ...defaultFirePerson("A"), preservationAgeOverride: 65 };
    expect(preservationAgeOf(person)).toBe(65);
  });

  it("finds the oldest person", () => {
    const a = { ...defaultFirePerson("A"), birthDate: "1990-01-01" };
    const b = { ...defaultFirePerson("B"), birthDate: "1985-01-01" };
    expect(oldestIndex([a, b])).toBe(1);
    expect(oldestIndex([b, a])).toBe(0);
  });

  it("works out an amortising repayment", () => {
    expect(annualRepayment(0, 0.05, 10)).toBe(0);
    expect(annualRepayment(1000, 0.05, 0)).toBe(0);
    expect(annualRepayment(1000, 0, 4)).toBe(250);
    expect(annualRepayment(100000, 0.05, 25)).toBeCloseTo(7095.25, 2);
  });
});
