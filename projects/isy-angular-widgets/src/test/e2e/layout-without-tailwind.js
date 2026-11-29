import {ClientFunction, Selector} from 'testcafe';

const DEMO_URL = process.env.DEMO_URL || 'http://localhost:4200';

fixture('Widget layout without Tailwind').page(`${DEMO_URL}/isy-angular-components`);

const removeTailwindLayers = ClientFunction(() => {
  const sheet = Array.from(document.styleSheets).find((item) => item.href && item.href.includes('styles.css'));
  if (!sheet) {
    throw new Error('Demo stylesheet not found');
  }

  const removed = [];
  for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
    const rule = sheet.cssRules[i];
    if (
      rule.name === 'theme' ||
      rule.name === 'utilities' ||
      (rule.name === 'base' && rule.cssText.includes('::file-selector-button'))
    ) {
      removed.push(rule.name);
      sheet.deleteRule(i);
    }
  }
  return removed.sort();
});

const layout = ClientFunction((selector) => {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return {
    display: style.display,
    flexDirection: style.flexDirection,
    flexWrap: style.flexWrap,
    flexShrink: style.flexShrink,
    alignItems: style.alignItems,
    justifyContent: style.justifyContent,
    textAlign: style.textAlign,
    fontWeight: style.fontWeight,
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width
  };
});

test('navigation and character preview keep their layout', async (t) => {
  await t.expect(await removeTailwindLayers()).eql(['base', 'theme', 'utilities']);
  await t.click(Selector('.isy-hauptnavigation-item > button').withText('Bedienkonzept Vorgaben'));

  const first = await layout('.isy-hauptnavigation-group:nth-child(1)');
  const second = await layout('.isy-hauptnavigation-group:nth-child(2)');
  await t.expect((await layout('.isy-hauptnavigation-item > button')).alignItems).eql('center');
  await t.expect((await layout('.isy-hauptnavigation-group .isy-hauptnavigation-link')).display).eql('flex');
  await t.expect(second.top).gte(first.bottom);
  await t.expect(second.left).eql(first.left);
  await t.expect((await layout('.isy-hauptnavigation-group-items')).flexDirection).eql('column');
  await t.expect((await layout('.isy-seiten-toolbar')).display).eql('flex');
  await t.expect((await layout('.isy-seiten-toolbar-right')).alignItems).eql('center');
  await t.expect((await layout('.label-region')).display).eql('flex');

  await t.click(Selector('.isy-hauptnavigation-item > button').withText('Bedienkonzept Vorgaben'));
  await t.click(Selector('button.input-char-button').nth(0));
  await t.expect((await layout('.character-listbox')).flexWrap).eql('wrap');
  await t.expect((await layout('.character-option')).justifyContent).eql('center');
  await t.expect((await layout('.charset-selectbutton-0')).display).eql('none');
  await t.click(Selector('.input-char-filter-header').nth(0));
  await t.expect((await layout('.charset-selectbutton-0')).display).eql('flex');
  await t.expect((await layout('.charset-selectbutton-0')).flexWrap).eql('wrap');
  await t.click(Selector('.input-char-filter-header').nth(1));
  await t.expect((await layout('.charset-selectbutton-0')).display).eql('none');
  await t.expect((await layout('.charset-selectbutton-1')).display).eql('flex');
  await t.click(Selector('.character-option').nth(0));

  const preview = await layout('#letters-preview');
  const serif = await layout('#serif-letter');
  const sans = await layout('#sans-letter');
  await t.expect(preview.display).eql('flex');
  await t.expect(serif.textAlign).eql('center');
  await t.expect(Math.abs(serif.width - sans.width)).lt(1);
  await t.expect((await layout('#description')).fontWeight).eql('700');
  await t.expect((await layout('.input-char-insert')).flexShrink).eql('0');
  await t.expect((await layout('dialog.input-char-picker-dialog')).right).lte(await t.eval(() => window.innerWidth));
});
