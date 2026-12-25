# Statistical Methods

The centralized module `lib/statistics.ts` provides:

- Mean
- Median
- Sample variance
- Sample standard deviation
- IQR using linear quartile interpolation
- Pearson correlation
- Welch group difference summary

The dashboard must calculate from eligible primary formal attempts only. Small samples and zero variance require explicit N/A behavior rather than fabricated uncertainty estimates. Competency comparisons require a minimum research-approved sample size and no direct causal interpretation.

The current implementation provides descriptive and effect-size foundations. P-values and formal Welch, Mann-Whitney, chi-square, and Fisher tests require a tested statistical implementation and approved sample assumptions before display.
