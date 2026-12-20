import { expect, test } from '@playwright/test'

test('UI-4 library filters, opens sections and preserves deep links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '教材書架' })).toBeVisible()
  await page.getByRole('searchbox').fill('Algorithms')
  await expect(page.locator('.book')).toHaveCount(1)
  await page.locator('summary').filter({ hasText: 'Dijkstra' }).first().click()
  await page.getByRole('link', { name: 'Dijkstra’s Algorithm' }).click()
  await expect(page).toHaveURL(/#\/algo-final\/read\/dijkstra$/)
  await page.reload()
  await page.locator('.brand').click()
  await page.setViewportSize({ width: 375, height: 720 })
  for (const title of ['演算法期末', '機率期末'])
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible()
  expect(await page.locator('.library').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.getByRole('link', { name: '演算法期末', exact: true }).click()
  await expect(page.getByRole('button', { name: /切換課程，演算法期末/ })).toBeVisible()
})

test('UI-4 final exam opens cited BFS handout and proof from its chapter', async ({ page }) => {
  await page.goto('/')
  await page.locator('summary').filter({ hasText: '圖走訪' }).click()
  await page.getByRole('link', { name: /BFS · Breadth/ }).click()
  const lesson = page.locator('.lesson')
  await expect(lesson).toContainText('17-1-BFS_Shortest_Path_Handout.pdf')
  await lesson.getByRole('button', { name: /Pseudocode/ }).click()
  await expect(lesson.locator('pre')).toContainText('DEQUEUE(Q)')
  await lesson.getByRole('button', { name: /講義證明/ }).click()
  await expect(lesson).toContainText('BFS shortest-path theorem')
  await expect(lesson).toContainText('真實距離')
})

test('UI-4 a stale catalog cannot hide the final exam on the shelf or deep links', async ({ page }) => {
  await page.route('**/knowledge/catalog.json', (route) =>
    route.fulfill({ json: [{ id: 'algorithms', title: '最短路徑演算法' }] }),
  )
  await page.goto('/')
  await expect(page.getByRole('link', { name: '演算法期末', exact: true })).toBeVisible()
  await page.goto('/#/algo-final/map')
  await page.reload()
  await expect(page.getByRole('button', { name: '切換課程，演算法期末' })).toBeVisible()
})

test('SITE-2 the standalone URL opens the final exam without any JSON requests', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/knowledge/')) requests.push(request.url())
  })
  await page.route('**/study.html', (route) =>
    route.fulfill({ path: 'offline/index.html', contentType: 'text/html' }),
  )
  await page.goto('/study.html#/algo-final/read/bfs')
  await expect(page.locator('.lesson')).toContainText('BFS · Breadth-First Search')
  await expect(page.locator('.lesson')).toContainText('真實距離')
  expect(requests).toEqual([])
})
