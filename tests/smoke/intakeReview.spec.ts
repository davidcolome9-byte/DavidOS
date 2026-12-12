import { expect, test } from '@playwright/test';

test('review stays transient until saved and re-import flags a duplicate', async ({page}) => {
  await page.goto('/#/projects');
  await page.getByText('Review IntakeHub suggestions').click();
  const file = { name:'intake-review.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify({
    format:'intakehub.research.v1', reviewed:1, total:1, unmatched:0, pendingMedia:0,
    items:[{repo:'sample/demo',evidence:'link',topic:'Testing',sources:1}],
  })) };
  const input = page.getByLabel('Select review file');
  await input.setInputFiles({...file, buffer:Buffer.from('{}')});
  await expect(page.getByRole('alert')).toContainText('Choose the review JSON');
  await input.setInputFiles(file);
  await page.getByText('Review draft').click();
  await expect(page.locator('#project-notes')).toHaveValue(/github.com\/sample\/demo/);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(page.locator('summary').filter({ hasText: 'sample/demo' })).toHaveCount(0);
  await page.getByText('Review draft').click();
  await page.getByText('Save (local)').click();
  await expect(page.getByText('Already in sample/demo')).toBeVisible();
  await page.reload();
  await page.getByText('Review IntakeHub suggestions').click();
  await input.setInputFiles(file);
  await expect(page.getByText('Already in sample/demo')).toBeVisible();
});
