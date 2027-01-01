/** @type {import('stylelint').Config} */
export default {
    extends: ['stylelint-config-standard-scss'],
    rules: {
        'no-empty-source': null,
        'selector-pseudo-class-no-unknown': [
            true,
            {
                ignorePseudoClasses: ['host', 'host-context'],
            },
        ],
        'selector-max-id': 0,
        'declaration-no-important': true,
        'max-nesting-depth': [
            3,
            {
                ignore: ['pseudo-classes'],
            },
        ],
        'custom-property-pattern': [
            '^app-[a-z0-9-]+$',
            {
                message: 'Custom properties must use the --app-* namespace.',
            },
        ],
        'scss/at-mixin-no-risky-nesting-selector': true,
        'scss/selector-no-redundant-nesting-selector': true,
        'scss/dollar-variable-pattern': '^[a-z][a-z0-9-]*$',
        'at-rule-empty-line-before': null,
        'declaration-empty-line-before': null,
        'scss/operator-no-newline-after': null,
    },
    overrides: [
        {
            files: ['src/app/**/*.scss'],
            rules: {
                'color-no-hex': true,
                'color-named': 'never',
                'function-disallowed-list': [
                    'rgb',
                    'rgba',
                    'hsl',
                    'hsla',
                    'hwb',
                    'lab',
                    'lch',
                    'oklab',
                    'oklch',
                    'light-dark',
                ],
                'unit-disallowed-list': ['px', 'rem', 'em'],
                'declaration-property-value-disallowed-list': {
                    '/.*/': ['/(--mat-sys-)/'],
                },
                'selector-max-type': 0,
                'selector-class-pattern': [
                    '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$',
                    {
                        message:
                            'Top-level and literal class selectors must be a BEM block only; write elements (&__el) and modifiers (&--mod) nested via &.',
                    },
                ],
                'scss/selector-class-pattern': [
                    '^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?(?:--[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?$',
                    {
                        resolveNestedSelectors: true,
                        message:
                            'Resolved class selector must follow strict BEM: .block, .block__element, or .block__element--modifier (kebab-case).',
                    },
                ],
            },
        },
        {
            files: ['src/styles/_mixins.scss'],
            rules: {
                'color-no-hex': true,
                'color-named': 'never',
                'function-disallowed-list': [
                    'rgb',
                    'rgba',
                    'hsl',
                    'hsla',
                    'hwb',
                    'lab',
                    'lch',
                    'oklab',
                    'oklch',
                    'light-dark',
                ],
                'unit-disallowed-list': ['px', 'rem', 'em'],
                'declaration-property-value-disallowed-list': {
                    '/.*/': ['/(--mat-sys-)/'],
                },
            },
        },
        {
            files: ['src/styles/_tokens.scss'],
            rules: {
                'custom-property-pattern': [
                    '^(?:app|mat-sys)-[a-z0-9-]+$',
                    {
                        message:
                            'Tokens must use --app-* (and may only alias Material --mat-sys-* tokens).',
                    },
                ],
                'selector-max-class': 0,
                'selector-max-type': 0,
            },
        },
        {
            files: ['src/styles.scss'],
            rules: {
                'color-no-hex': true,
                'color-named': 'never',
                'unit-disallowed-list': ['px', 'rem', 'em'],
                'declaration-property-value-disallowed-list': {
                    '/.*/': ['/(--mat-sys-)/'],
                },
            },
        },
    ],
};
