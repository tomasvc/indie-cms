/** @type {import('stylelint').Config} */
const stylelintConfig = {
  extends: ["stylelint-config-standard"],
  plugins: ["stylelint-declaration-strict-value"],
  ignoreFiles: ["styles/globals.css", ".next/**", "node_modules/**"],
  rules: {
    // Allow Tailwind v4 at-rules
    "at-rule-no-unknown": [
      true,
      {
        ignoreAtRules: [
          "theme",
          "source",
          "custom-variant",
          "apply",
          "utility",
          "variant",
          "plugin",
          "reference",
        ],
      },
    ],

    // Disable noisy stylistic/formatting rules that conflict with existing CSS style
    "import-notation": null,
    "custom-property-pattern": null,
    "selector-class-pattern": null,
    "keyframes-name-pattern": null,
    "no-descending-specificity": null,
    "no-duplicate-selectors": null,
    "declaration-block-no-redundant-longhand-properties": null,
    "declaration-block-single-line-max-declarations": null,
    "lightness-notation": null,
    "hue-degree-notation": null,
    "color-hex-length": null,
    "value-keyword-case": null,
    "media-feature-range-notation": null,
    "at-rule-empty-line-before": null,
    "comment-empty-line-before": null,
    "custom-property-empty-line-before": null,
    "declaration-empty-line-before": null,
    "rule-empty-line-before": null,

    // Enforce design tokens: no raw color or font-family values outside token files
    "scale-unlimited/declaration-strict-value": [
      [
        "/color$/",
        "fill",
        "stroke",
        "background",
        "background-color",
        "border-color",
        "font-family",
      ],
      {
        ignoreValues: [
          "transparent",
          "currentColor",
          "inherit",
          "initial",
          "unset",
          "none",
          // Allow relative color derivations from CSS variables
          "/^color-mix\\(.*var\\(--/",
          "/^oklch\\(from var\\(--/",
        ],
        disableFix: true,
        message:
          'Expected a CSS custom property (design token) for "${property}", got "${value}". Define raw values in app/styles/tokens.css or app/styles/workroom.css.',
      },
    ],
  },
  overrides: [
    {
      // Token definition files are allowed to declare raw colors and font stacks
      files: [
        "app/styles/tokens.css",
        "app/styles/workroom.css",
        "app/styles/theme.css",
      ],
      rules: {
        "scale-unlimited/declaration-strict-value": null,
      },
    },
  ],
};

export default stylelintConfig;
