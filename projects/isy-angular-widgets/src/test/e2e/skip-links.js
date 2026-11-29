import {ClientFunction, Selector} from 'testcafe';

fixture('Skip Links').page(process.env.DEMO_URL || 'http://localhost:4200');

test('shows a KERN-styled skip link on focus and moves focus to the target', async (t) => {
  await t.resizeWindow(320, 800);
  await ClientFunction(() => document.documentElement.style.setProperty('--p-primary-color', 'rgb(255, 0, 0)'))();
  await t.pressKey('tab');

  const link = Selector('isy-skip-links a').nth(0);
  const isFocused = ClientFunction(() => document.activeElement?.matches('isy-skip-links a'));
  await t.expect(isFocused()).ok();
  await t.expect(link.getStyleProperty('opacity')).eql('1');
  await t.expect(link.getStyleProperty('position')).eql('absolute');
  await t.expect(link.getStyleProperty('outline-style')).notEql('none');
  await t.expect(link.getStyleProperty('background-color')).notEql('rgb(255, 0, 0)');

  const bounds = await link.boundingClientRect;
  await t.expect(bounds.left).gte(0);
  await t.expect(bounds.right).lte(320);

  await t.pressKey('enter');
  const focusedMain = ClientFunction(() => document.activeElement?.matches('main'));
  await t.expect(focusedMain()).ok();
});
