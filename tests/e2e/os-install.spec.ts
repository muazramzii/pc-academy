import { act, expect, powerButton, prefs, test } from './helpers';

for (const path of ['Windows', 'Linux'] as const) test(`system installation, ${path} ideas: from a stick to a desktop`, async ({ page }) => {
  test.setTimeout(150_000);
  await prefs(page, { flat: true });
  await page.goto('/os-install');
  const lab = page.getByTestId('os-lab'); await expect(lab).toBeVisible();
  await lab.getByText(`${path} ideas`).click();
  // A copied file does not start. The lab says why.
  await act(page, 'make-stick').click(); await expect(lab.getByText('The stick holds one big file.', { exact: false })).toBeVisible();
  await lab.getByText('Write the image with a USB tool').click(); await lab.getByText('Compare the checksum').click(); await act(page, 'make-stick').click();
  await act(page, 'plug').click(); await powerButton(page).click();
  // The old drive comes first in the boot order.
  await expect(act(page, 'open-bios')).toBeVisible({ timeout: 25_000 }); await act(page, 'open-bios').click();
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#bios-storage')).toHaveAttribute('aria-selected', 'true');
  await page.locator('[data-once=usb]').click();
  const setup = page.getByTestId('os-setup'); await expect(setup).toBeVisible({ timeout: 25_000 });
  await setup.locator('[data-os=next]').click(); await setup.locator('[data-os=clean]').click();
  await expect(setup.locator('[data-disk=bay1]')).toContainText('Family photos');
  // Every partition keeps its whole name, also the one that is 0.1 GB of 500.
  const names = setup.locator('[data-disk=bay1] [data-testid=disk-bar] li'); await expect(names).toHaveText([/^Boot \(EFI\) 0\.1 GB FAT32$/, /^System 180 GB NTFS$/, /^Family photos 310 GB NTFS$/, /^Free 9\.9 GB$/]);
  expect(await names.locator('*').evaluateAll((a) => a.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length)).toBe(0);
  await setup.locator('[data-disk=m2_1] input').check(); await setup.locator('[data-os=next]').click();
  if (path === 'Linux') {
    await setup.getByText('I will divide it').click(); await setup.locator('[data-os=next]').click(); await expect(page.getByTestId('os-note')).toContainText('EFI');
    await setup.locator('[data-os=add]').click(); await setup.locator('[data-os=use]').selectOption('system'); await setup.locator('[data-os=fs]').selectOption('ext4'); await setup.locator('[data-os=add]').click();
  }
  await setup.locator('[data-os=next]').click(); await expect(setup).toContainText('No files you know about'); await setup.locator('[data-os=next]').click();
  await expect(setup).toHaveAttribute('data-phase', 'restart', { timeout: 20_000 });
  await setup.locator('[data-os=unplug]').click(); await setup.locator('[data-os=next]').click();
  await expect(setup).toHaveAttribute('data-phase', 'setup', { timeout: 25_000 });
  await setup.getByLabel('Computer name').fill('desk-pc'); await setup.getByLabel('Account name').fill('Learner'); await setup.getByRole('checkbox').check(); await setup.locator('[data-os=next]').click();
  for (const k of ['updates', 'drivers', 'backup']) await page.locator(`[data-os-task=${k}]`).click();
  await expect(page.getByTestId('os-desktop')).toHaveAttribute('data-done', 'true');
  await expect(page.getByTestId('os-done')).toContainText(path === 'Linux' ? '90/100' : '100/100');
});
