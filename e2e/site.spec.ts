import {expect, test, type Locator, type Page, type Response} from '@playwright/test';
import {createDatabasePool} from '../lib/leads/database';

const fullName = 'Иванов Иван Иванович';
const phone = '+998 90 123 45 67';

async function expectSavedLead(response: Response, source: 'calculation' | 'modal') {
  expect(response.ok()).toBe(true);
  const {id} = await response.json();
  const pool = createDatabasePool(process.env.TEST_DATABASE_URL);
  try {
    const {rows} = await pool.query(`
      SELECT leads.source, leads.phone, leads.contact_name, leads.consent, job.channel, job.status
      FROM leads JOIN lead_notification_jobs AS job ON job.lead_id = leads.id WHERE leads.id = $1
    `, [id]);
    expect(rows).toEqual([{
      source, phone: '998901234567', contact_name: fullName, consent: true, channel: 'telegram', status: 'pending'
    }]);
  } finally {
    await pool.end();
  }
}

function waitForLead(page: Page) {
  return page.waitForResponse((response) => response.url().endsWith('/api/leads') && response.request().method() === 'POST');
}

async function openDiscussModal(page: Page) {
  await page.goto('/ru#services');
  await page.locator('#services').getByRole('button', {name: 'Обсудить задачу'}).click();
  return page.getByRole('dialog');
}

async function fillCalculationForm(form: Locator) {
  await form.getByLabel('Компания').fill('Cargo Test');
  await form.getByLabel('Контактное лицо').fill(fullName);
  await form.getByLabel('Телефон').fill(phone);
  await form.getByLabel('Email').fill('test@example.com');
  await form.getByRole('checkbox', {name: 'Согласен на обработку персональных данных'}).check();
}

test('opens, navigates by anchors and changes language', async ({page}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/ru', {waitUntil: 'domcontentloaded'});
  await expect(page.getByRole('heading', {level: 1})).toContainText('Зелёный коридор');
  await page.getByRole('navigation', {name: 'Навигация'}).getByRole('link', {name: 'Процесс'}).click();
  await expect(page).toHaveURL(/#process$/);
  const switcher = page.locator('.site-header--fixed[data-pinned] .fixed-languages');
  await switcher.getByRole('link', {name: 'EN'}).click();
  await expect(page).toHaveURL(/\/en#process$/);
  await expect(page.getByRole('heading', {level: 1})).toContainText('green corridor');
  for (const [label, locale, mapCenter] of [
    ['UZ', 'uz', 'O‘zbekiston'],
    ['中文', 'zh', '乌兹别克斯坦'],
    ['RU', 'ru', 'УЗБЕКИСТАН']
  ]) {
    await switcher.getByRole('link', {name: label}).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}#process$`));
    await expect(switcher.getByRole('link', {name: label})).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.geography-map__center')).toHaveText(mapCenter);
  }
});

for (const locale of ['ru', 'uz', 'en', 'zh']) {
  test(`${locale} layout fits all target widths`, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(`/${locale}`);
    await expect(page.locator('html')).toHaveAttribute('lang', locale === 'zh' ? 'zh-CN' : locale);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.lead-form > h3')).toBeVisible();
    await expect(page.locator('.lead-form')).not.toContainText(/CC-01/);
    for (const width of [1920, 1440, 1280, 1024, 768, 390, 360]) {
      await page.setViewportSize({width, height: 900});
      await expect.poll(async () => page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      }), {message: `${locale} at ${width}px`}).toBeLessThanOrEqual(0);
    }
  });
}

test('opens the mobile navigation and closes it after choosing a link', async ({page}) => {
  await page.setViewportSize({width: 360, height: 720});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/ru');
  await page.getByRole('button', {name: 'Открыть меню'}).click();
  const close = page.getByRole('button', {name: 'Закрыть меню'});
  await expect(close).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#mobile-navigation').getByRole('link', {name: 'Контакты'}).click();
  await expect(page).toHaveURL(/#contacts$/);
  const fixedMenu = page.locator('.site-header--fixed[data-pinned]').getByRole('button', {name: 'Открыть меню'});
  await expect(fixedMenu).toHaveAttribute('aria-expanded', 'false');
  await fixedMenu.click();
  await page.locator('#fixed-mobile-navigation').getByRole('link', {name: 'UZ'}).click();
  await expect(page).toHaveURL(/\/uz#contacts$/);
});

test('discuss modal validates, traps focus and closes with Escape', async ({page}) => {
  await page.goto('/ru');
  const opener = page.getByRole('button', {name: 'Обсудить задачу'}).first();
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  const close = dialog.getByRole('button', {name: 'Закрыть'});
  const last = dialog.getByRole('link');
  await expect(dialog).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(last).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await dialog.getByRole('button', {name: 'Отправить заявку'}).click();
  await expect(dialog.getByText('Укажите имя полностью')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('shows success only after a successful modal submission', async ({page}) => {
  const dialog = await openDiscussModal(page);
  const overlay = page.locator('.modal-overlay');
  const backdrop = await overlay.locator('.modal-backdrop').elementHandle();
  const scroll = await page.evaluate(() => window.scrollY);
  await dialog.getByLabel('ФИО').fill(fullName);
  await dialog.getByLabel('Номер телефона').fill('901234567');
  await expect(dialog.getByLabel('Номер телефона')).toHaveValue('(90) 123-45-67');
  const consent = dialog.getByRole('checkbox', {name: 'Согласен на обработку персональных данных'});
  await expect(consent).not.toBeChecked();
  await consent.check();
  const saved = waitForLead(page);
  await dialog.getByRole('button', {name: 'Отправить заявку'}).click();
  await expectSavedLead(await saved, 'modal');
  const success = page.getByRole('dialog', {name: 'Заявка отправлена'});
  await expect(success.getByRole('button', {name: 'Закрыть'})).toBeFocused();
  expect(await backdrop.evaluate((element) => element === document.querySelector('.modal-backdrop'))).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-dialog-scroll-lock', 'active');
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(scroll, 0);
  await success.getByRole('button', {name: 'Закрыть'}).click();
  await expect(overlay).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Обсудить задачу'}).first()).toBeFocused();
});

test('the modal fades before removal on Cancel and backdrop clicks', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/ru#services');
  const opener = page.locator('#services').getByRole('button', {name: 'Обсудить задачу'});
  const overlay = page.locator('.modal-overlay');
  for (const dismiss of ['cancel', 'backdrop']) {
    await opener.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveCSS('opacity', '1');
    const outlet = await overlay.elementHandle();
    const scroll = await page.evaluate(() => window.scrollY);
    // Observe the exit in-page so it can be detected even on a slow test runner.
    const exit = outlet.evaluate(async (element) => {
      await new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          if (element.getAttribute('data-closing') !== 'true') return;
          observer.disconnect();
          resolve();
        });
        observer.observe(element, {attributes: true, attributeFilter: ['data-closing']});
      });
      const animations = element.getAnimations({subtree: true}) as CSSTransition[];
      return {
        card: animations.some((transition) => transition.transitionProperty === 'transform'),
        shade: animations.some((transition) => transition.transitionProperty === 'opacity' && (transition.effect as KeyframeEffect | null)?.target !== element.querySelector('.modal-card')),
        blur: animations.some((transition) => transition.transitionProperty === 'backdrop-filter'),
        attached: element.isConnected,
        locked: document.documentElement.dataset.dialogScrollLock === 'active'
      };
    });
    if (dismiss === 'cancel') await dialog.getByRole('button', {name: 'Отмена'}).click();
    else await page.mouse.click(12, 12);
    expect(await exit).toEqual({card: true, shade: true, blur: true, attached: true, locked: true});
    await expect(overlay).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page.locator('html')).not.toHaveAttribute('data-dialog-scroll-lock', 'active');
    expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(scroll, 0);
  }
});

test('keeps entered modal data after an API error', async ({page}) => {
  await page.route('**/api/leads', (route) => route.fulfill({status: 503, contentType: 'application/json', body: '{"ok":false}'}));
  const dialog = await openDiscussModal(page);
  await dialog.getByLabel('ФИО').fill(fullName);
  await dialog.getByLabel('Номер телефона').fill(phone);
  await dialog.getByRole('checkbox', {name: 'Согласен на обработку персональных данных'}).check();
  await dialog.getByRole('button', {name: 'Отправить заявку'}).click();
  await expect(dialog.getByText(/Не удалось отправить/)).toBeVisible();
  await expect(dialog.getByLabel('ФИО')).toHaveValue(fullName);
  await expect(page.getByRole('heading', {name: 'Заявка отправлена'})).toHaveCount(0);
});

test('keeps entered calculation data after an API error', async ({page}) => {
  await page.route('**/api/leads', (route) => route.fulfill({status: 503, contentType: 'application/json', body: '{"ok":false}'}));
  await page.goto('/ru#calculation');
  const form = page.getByRole('form', {name: 'Заявка на просчёт'});
  await fillCalculationForm(form);
  await form.getByRole('button', {name: 'Отправить на расчет'}).click();
  await expect(form.getByText(/Не удалось отправить/)).toBeVisible();
  await expect(form.getByLabel('Компания')).toHaveValue('Cargo Test');
});

test('validates and clears the calculation form after an API success', async ({page}) => {
  await page.goto('/ru#calculation');
  const form = page.getByRole('form', {name: 'Заявка на просчёт'});
  const submit = form.getByRole('button', {name: 'Отправить на расчет'});
  await submit.click();
  await expect(form.getByText('Укажите имя полностью')).toBeVisible();
  await fillCalculationForm(form);
  const saved = waitForLead(page);
  await submit.click();
  await expectSavedLead(await saved, 'calculation');
  await expect(page.getByRole('heading', {name: 'Заявка отправлена'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(form.getByLabel('Компания')).toBeEmpty();
});

test('calculation edits national phone digits and resets consent after submission', async ({page}) => {
  const requests: string[] = [];
  await page.route('**/api/leads', (route) => {
    requests.push(route.request().postDataJSON().phone);
    return route.fulfill({json: {ok: true}});
  });
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/ru#calculation');
  const form = page.getByRole('form', {name: 'Заявка на просчёт'});
  const phoneInput = form.getByRole('textbox', {name: 'Телефон'});
  const consent = form.getByRole('checkbox');
  const submit = form.getByRole('button', {name: 'Отправить на расчет'});
  await expect(consent).toBeChecked();
  await expect(form.locator('.phone-field__prefix')).toHaveText('+998');
  await expect(phoneInput).toBeEmpty();
  await phoneInput.pressSequentially('97a1234-5678');
  await expect(phoneInput).toHaveValue('(97) 123-45-67');
  await phoneInput.evaluate((node: HTMLInputElement) => node.setSelectionRange(9, 9));
  await phoneInput.press('Backspace');
  await expect(phoneInput).toHaveValue('(97) 124-56-7');
  expect(await phoneInput.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(7);
  await phoneInput.press('3');
  await expect(phoneInput).toHaveValue('(97) 123-45-67');
  await phoneInput.press('Delete');
  await expect(phoneInput).toHaveValue('(97) 123-56-7');
  await phoneInput.evaluate((node: HTMLInputElement) => node.setSelectionRange(5, 8));
  await phoneInput.press('4');
  await expect(phoneInput).toHaveValue('(97) 456-7');
  await form.getByLabel('Компания').fill('Cargo Test');
  await form.getByLabel('Контактное лицо').fill(fullName);
  await form.getByLabel('Email').fill('test@example.com');
  await submit.click();
  await expect(phoneInput).toHaveAttribute('aria-invalid', 'true');
  expect(requests).toEqual([]);
  await phoneInput.evaluate((node: HTMLInputElement) => {
    node.focus();
    node.select();
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '+998 (97) 123-45-67abc');
    node.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles: true, cancelable: true}));
  });
  await expect(phoneInput).toHaveValue('(97) 123-45-67');
  await consent.uncheck();
  await submit.click();
  await expect(form.locator('.checkbox-error')).not.toBeEmpty();
  expect(requests).toEqual([]);
  await consent.check();
  await submit.click();
  const success = page.getByRole('dialog', {name: 'Заявка отправлена'});
  await expect(success).toBeVisible();
  expect(requests).toEqual(['+998971234567']);
  await page.keyboard.press('Escape');
  await expect(success).toBeHidden();
  await expect(submit).toBeFocused();
  await expect(consent).toBeChecked();
  await expect(phoneInput).toBeEmpty();
  await expect(form.locator('.phone-field__prefix')).toHaveText('+998');
});
