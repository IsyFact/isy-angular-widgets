import {parse} from 'postcss';
import {compile} from 'sass';

describe('IsyFact theme typography', () => {
  it('overrides KERN typography defaults with BundesSans outside the KERN CSS layer', () => {
    const css = parse(compile('projects/isy-angular-widgets/assets/theme/isyfact-theme.scss').css);
    const declarations = new Map<string, string>();

    css.walkRules(':root', (rule) => {
      if (rule.parent.type === 'root') {
        rule.walkDecls((declaration) => declarations.set(declaration.prop, declaration.value));
      }
    });

    const expectedFontStack = 'BundesSans Web, Liberation Sans, sans-serif';
    expect(declarations.get('font-family')).toBe(expectedFontStack);
    expect(declarations.get('--p-font-family')).toBe(expectedFontStack);
    expect(declarations.get('--kern-typography-font-family-default')).toBe(expectedFontStack);
    expect(declarations.get('--kern-component-kopfzeile-font-family')).toBe(expectedFontStack);
  });
});
