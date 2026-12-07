import {expect, test} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const viewports = [
  {name: 'desktop-1920x1080', width: 1920, height: 1080},
  {name: 'desktop-1440x900', width: 1440, height: 900},
  {name: 'tablet-768x1024', width: 768, height: 1024},
  {name: 'mobile-390x844', width: 390, height: 844}
];
const settledTransform = /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/;

for (const viewport of viewports) {
  test(`visual ${viewport.name}`, async ({page}) => {
    await mkdir('screenshots', {recursive: true});
    await page.setViewportSize({width: viewport.width, height: viewport.height});
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/ru');
    await expect(page.locator('.reveal').first()).toHaveCSS('opacity', '1');
    await expect(page.locator('.reveal').last()).toHaveCSS('opacity', '1');
    await page.evaluate(() => document.fonts.ready);
    const loadedArtwork = await page.locator('img[src^="/figma/"]').evaluateAll(async (images) => {
      await Promise.all(images.map(async (node) => {
        const img = node as HTMLImageElement;
        img.loading = 'eager';
        await img.decode();
      }));
      return new Set(images.map((node) => (node as HTMLImageElement).currentSrc)).size;
    });
    expect(loadedArtwork).toBe(21);
    const shellWidths = await page.locator('.shell').evaluateAll((items) =>
      items.filter((item) => item.getClientRects().length > 0).map((item) => item.getBoundingClientRect().width)
    );
    const expectedShellWidth = {1920: 1280, 1440: 1200, 768: 708, 390: 354}[viewport.width];
    expect([...new Set(shellWidths)]).toEqual([expectedShellWidth]);
    const checkmarks = page.locator('.calculation__check');
    await expect(checkmarks).toHaveCount(3);
    await expect(checkmarks.first()).toHaveCSS('width', '20px');
    await expect(checkmarks.first()).toHaveCSS('height', '20px');
    await expect(checkmarks.first()).toHaveAttribute('aria-hidden', 'true');
    if (viewport.width === 1920) {
      for (const [section, artwork, name] of [
        ['.hero', '.hero-lines', 'hero'],
        ['.geography', '.geography__background', 'geography'],
        ['.contacts', '.map-art__streets', 'contacts'],
        ['.footer', '.footer__dots', 'footer']
      ]) {
        const bounds = await page.locator(section).evaluate((element, art) => {
          const section = element.getBoundingClientRect();
          const graphic = element.querySelector(art)!.getBoundingClientRect();
          return {left: graphic.left - section.left, right: graphic.right - section.right};
        }, artwork);
        expect(bounds.right).toBeGreaterThanOrEqual(-1);
        if (section === '.footer') expect(bounds.left).toBeLessThanOrEqual(1);
        const path = `screenshots/${name}-1920.png`;
        if (name === 'hero') await page.screenshot({path});
        else await page.locator(section).screenshot({path});
      }
      return;
    }
    if (viewport.width === 1440) {
      await expect(page.getByRole('heading', {level: 1})).toHaveCSS('font-weight', '600');
      await expect(page.getByRole('heading', {level: 1})).toHaveCSS('font-family', /Montserrat/);
      await expect(page.locator('.hero__description')).toHaveCSS('font-family', /Inter/);
      await expect(page.locator('.hero__description')).toHaveCSS('font-weight', '400');
      await expect(page.locator('#mobile-navigation')).toHaveCSS('font-weight', '500');
      await expect(page.locator('.utility-bar')).toHaveCSS('font-family', /IBM Plex Mono/);
      const anchors = await page.locator('.ticker, .section--problem, #services').evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().top + window.scrollY))
      );
      expect(anchors[0]).toBe(932);
      expect(anchors[1]).toBe(1000);
      expect(Math.abs(anchors[2] - 1967)).toBeLessThanOrEqual(4);
      const columnsClear = await page.locator('#services-title').evaluate((heading) => {
        const range = document.createRange();
        range.selectNodeContents(heading);
        const serviceList = document.querySelector('.services__list');
        return serviceList && range.getBoundingClientRect().right <= serviceList.getBoundingClientRect().left;
      });
      expect(columnsClear).toBe(true);
      await page.screenshot({path: 'screenshots/hero-1440x900.png'});
    }
    await page.screenshot({path: `screenshots/${viewport.name}.png`, fullPage: true});
    if (viewport.width === 1440 || viewport.width === 390) {
      await page.locator('#calculation input[type="tel"]').fill('971234567');
      await page.locator('#calculation input[type="tel"]').blur();
      await page.locator('#calculation').screenshot({path: `screenshots/calculation-${viewport.width}.png`});
    }
  });
}

test('light modal form and success match the desktop panel geometry', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/ru#services');
  await page.locator('#services').evaluate((section) => {
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY + 18);
  });
  await page.locator('#services').getByRole('button', {name: 'Обсудить задачу'}).click();
  const dialog = page.getByRole('dialog', {name: 'Обсудить задачу'});
  await expect(dialog).toHaveCSS('width', '560px');
  await expect(dialog).toHaveCSS('transform', settledTransform);
  await page.evaluate(() => document.fonts.ready);
  const geometry = await dialog.evaluate((node) => ({
    height: node.getBoundingClientRect().height,
    accent: getComputedStyle(node, '::before').height
  }));
  expect(Math.abs(geometry.height - 575)).toBeLessThan(1);
  expect(geometry.accent).toBe('3px');
  const consent = dialog.getByRole('checkbox');
  await consent.check();
  await expect(consent).toBeChecked();
  await expect(dialog.locator('.checkbox-field > span')).toHaveCSS('background-color', 'rgb(74, 83, 53)');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path: 'screenshots/discuss-1440x900.png'});
  await dialog.getByLabel('ФИО').fill('Иванов Иван Иванович');
  await dialog.getByLabel('Номер телефона').fill('901234567');
  await dialog.getByRole('button', {name: 'Отправить заявку'}).click();
  const success = page.getByRole('dialog', {name: 'Заявка отправлена'});
  await expect(success).toHaveCSS('width', '560px');
  await expect(success).toHaveCSS('transform', settledTransform);
  await expect(success.locator('.success-icon')).toHaveCSS('width', '88px');
  await success.locator('img').evaluate((node) => (node as HTMLImageElement).decode());
  const successHeight = await success.evaluate((node) => node.getBoundingClientRect().height);
  expect(Math.abs(successHeight - 313)).toBeLessThan(1);
  await page.screenshot({path: 'screenshots/success-1440x900.png'});
});

test('the modal close button remains in the mobile viewport', async ({page}) => {
  await page.setViewportSize({width: 390, height: 650});
  await page.goto('/ru#services');
  await page.locator('#services').getByRole('button', {name: 'Обсудить задачу'}).click();
  const dialog = page.getByRole('dialog');
  const close = dialog.getByRole('button', {name: 'Закрыть'});
  await expect(close).toBeInViewport();
  await close.click();
  await expect(dialog).toBeHidden();
});
