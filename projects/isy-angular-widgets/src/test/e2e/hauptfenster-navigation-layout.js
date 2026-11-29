import {Selector} from 'testcafe';

fixture('Hauptfenster Navigation Layout').page(process.env.DEMO_URL || 'http://localhost:4200');

for (const width of [320, 1200]) {
  test(`navigation groups are stacked at ${width}px`, async (t) => {
    await t.resizeWindow(width, 800);
    await t.click(Selector('.isy-hauptnavigation-item > button').withText('Bedienkonzept Vorgaben'));

    const groups = Selector('.isy-hauptnavigation-panel .isy-hauptnavigation-group');
    await t.expect(groups.count).eql(2);

    const first = await groups.nth(0).boundingClientRect;
    const second = await groups.nth(1).boundingClientRect;
    await t.expect(second.top).gte(first.bottom);
    await t.expect(second.left).eql(first.left);
  });
}
