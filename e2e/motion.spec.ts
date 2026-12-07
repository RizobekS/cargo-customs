import {expect, test, type Locator} from '@playwright/test';

function centerInViewport(locator: Locator) {
  return locator.evaluate((node) => {
    const target = node.getBoundingClientRect();
    const contentTop = document.querySelector('#smooth-content')!.getBoundingClientRect().top;
    window.scrollTo({top: target.top - contentTop - (innerHeight - target.height) / 2, behavior: 'instant'});
  });
}

test('activates only the visible sequences and pauses the geography orbit outside the viewport', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/ru');
  await expect(page.locator('html')).toHaveAttribute('data-smooth-scroll', 'active');

  await expect(page.locator('.hero-flow__route')).toHaveCSS('animation-duration', '1.05s');
  await expect(page.locator('.hero__actions')).toHaveCSS('opacity', '1');
  const grid = page.locator('.transport-grid');
  await expect(grid.locator('article[data-reveal="waiting"]')).toHaveCount(4);
  await centerInViewport(grid);
  await expect(grid.locator('article[data-reveal="shown"]')).toHaveCount(4);
  await expect(grid.locator('article').last()).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero-flow__animated')).toHaveAttribute('data-cargo-motion', 'paused');

  const timeline = page.locator('.process-line');
  await centerInViewport(timeline);
  await expect(timeline.locator('li').last()).toHaveAttribute('data-reveal', 'shown');
  expect(await timeline.locator('li').first().evaluate((node) => getComputedStyle(node, '::before').animationDuration)).toBe('0.22s');
  expect(await timeline.locator('li').last().evaluate((node) => getComputedStyle(node, '::after').borderTopStyle)).toBe('dashed');

  const map = page.locator('.geography-map');
  await centerInViewport(map);
  await expect(map).toHaveAttribute('data-sequence', 'playing');
  await expect(map.locator('.geography-map__clip').last()).toHaveCSS('r', '284px');
  await expect(map.locator('.geography-marker').last()).toHaveCSS('opacity', '1');
  const orbit = map.locator('.geography-map__orbiter');
  await expect(orbit).toHaveCSS('animation-play-state', 'running, running');
  await centerInViewport(page.locator('#calculation'));
  await expect(map).toHaveAttribute('data-sequence', 'paused');
  await expect(orbit).toHaveCSS('animation-play-state', 'paused');
  await expect.poll(() => orbit.evaluate((node) => node.getAnimations()
    .find((animation) => animation instanceof CSSAnimation && animation.animationName === 'geography-orbit')?.playState)).toBe('paused');
});

test('pins the compact navigation and retains the native scrollbar and touch fallback', async ({browser, page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto('/ru');
  await expect(page.locator('html')).toHaveCSS('scrollbar-color', 'rgb(74, 83, 53) rgb(246, 244, 235)');
  await expect(page.locator('html')).toHaveAttribute('data-smooth-scroll', 'active');
  await expect(page.locator('.hero')).toHaveCSS('cursor', /cursor-olive\.svg.*13 13/);
  await expect(page.locator('.hero__actions .button')).toHaveCSS('cursor', /cursor-olive-action\.svg.*13 13/);
  await expect(page.getByRole('heading', {level: 1})).toHaveCSS('cursor', 'text');
  await expect(page.locator('.lead-form input[type="tel"]')).toHaveCSS('cursor', 'text');
  await page.getByRole('navigation', {name: 'Навигация'}).getByRole('link', {name: 'Процесс'}).click();
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator('#process-title')).toBeInViewport();
  const fixed = page.locator('.site-header--fixed');
  await expect(fixed).toHaveAttribute('data-pinned', 'true');
  await expect(fixed).toHaveCSS('position', 'fixed');
  await fixed.locator('.brand-link').click();
  await expect(fixed).not.toHaveAttribute('data-pinned', 'true');

  const touch = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  try {
    const mobile = await touch.newPage();
    await mobile.goto(new URL('/ru', page.url()).href);
    await expect(mobile.locator('html')).not.toHaveAttribute('data-smooth-scroll', 'active');
    await expect(mobile.locator('.hero')).toHaveCSS('cursor', 'auto');
    await expect(mobile.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    await expect(mobile.locator('.hero-flow__static')).toBeVisible();
    const last = mobile.locator('.process-line li').last();
    await expect(last.locator('.process-line__dot')).toHaveCSS('opacity', '1');
    expect(await last.evaluate((node) => getComputedStyle(node, '::after').borderLeftStyle)).toBe('dashed');
  } finally {
    await touch.close();
  }
});

test.describe('motion fallback without JavaScript', () => {
  test.use({javaScriptEnabled: false});

  test('serves the finished artwork, steps and grids with native anchor navigation', async ({page}) => {
    await page.goto('/ru');
    await expect(page.locator('.hero-flow__static')).toBeVisible();
    await expect(page.locator('.hero-flow__animated')).toBeHidden();
    await expect(page.locator('.geography-map__static')).toBeVisible();
    await expect(page.locator('.geography-marker').last()).toHaveCSS('opacity', '1');
    await expect(page.locator('.process-line h3').last()).toHaveCSS('opacity', '1');
    await expect(page.locator('.card-sequence > article').last()).toHaveCSS('opacity', '1');
    await page.locator('.hero__actions .button').click();
    await expect(page).toHaveURL(/#calculation$/);
    await expect(page.locator('.lead-form')).toBeVisible();
  });
});
