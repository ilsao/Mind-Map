import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function gotoMap(page: Page) {
  await page.goto('/#/algo-final/map')
  await expect(button(page, '加權圖與 Bellman–Ford')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

test('automatic discovery, course metadata, rich content and directed navigation', async ({ page }) => {
  await gotoMap(page)
  await button(page, '演算法期末').click()
  await expect(page.getByRole('dialog')).toContainText('教材來源')
  await page.keyboard.press('Escape')
  await button(page, '展開Dijkstra 與 Floyd–Warshall').click()
  await button(page, 'Dijkstra’s Algorithm').click()
  const content = page.locator('.lesson')
  await expect(content.getByRole('heading', { name: 'Dijkstra’s Algorithm' })).toBeVisible()
  await expect(content).toContainText('尚未查證')
  await expect(content.locator('.diagram img')).toBeVisible()
  expect(
    await content.locator('.diagram img').evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(100)
  await expect(content.locator('table tbody tr')).toHaveCount(5)
  await expect(content.locator('.pseudocode pre')).toHaveCount(0)
  await content.getByRole('button', { name: /虛擬碼/ }).click()
  await expect(content.locator('pre')).toContainText('DIJKSTRA')
  await content.getByRole('button', { name: /正確性證明/ }).click()
  await content.getByRole('button', { name: /顯示下一步/ }).click()
  await expect(content.locator('.steps li')).toHaveCount(1)
  await content.getByRole('link', { name: '鬆弛' }).click()
  await expect(page).toHaveURL(/map\/relaxation$/)
  await expect(content.locator('.katex-display')).toBeVisible()
  await content.getByText('參考解答').click()
  await expect(content.locator('.answer .prose')).toContainText('合法走法')
  await content.getByRole('button', { name: /需要先修.*三角不等式/ }).click()
  await expect(content.locator('h1')).toHaveText('三角不等式')
  await button(page, '關閉詳情').click()
  await button(page, '加權圖').click()
  await expect(content.locator('pre .hljs-keyword').first()).toBeVisible()
  await expect(content.locator('.sources').last()).toContainText('Bellman_Ford')
})
test('expand, filter, zoom, pan, overview and focus are interactive', async ({ page }) => {
  await gotoMap(page)
  await button(page, '展開加權圖與 Bellman–Ford').click()
  await button(page, '收合加權圖與 Bellman–Ford').click()
  await expect(button(page, '加權圖')).toHaveCount(0)
  await button(page, '展開加權圖與 Bellman–Ford').click()
  await expect(button(page, '加權圖')).toBeVisible()
  await button(page, '收合全部').click()
  await expect(page.locator('.leaf')).toHaveCount(0)
  await button(page, '展開全部').click()
  await page.getByRole('switch').click()
  await expect(page.locator('path.semantic').first()).toBeVisible()
  await button(page, '篩選').click()
  await page.getByLabel('演算法', { exact: true }).check()
  await button(page, '完成').click()
  await expect(page.locator('.leaf')).toHaveCount(25)
  await button(page, '篩選').click()
  await button(page, '重設').click()
  await button(page, '完成').click()
  await expect(page.locator('.semantic')).toHaveCount(0)
  const world = page.locator('.world')
  await button(page, '縮放至全圖').click()
  const start = await world.getAttribute('style')
  await button(page, '放大').click()
  await expect(world).not.toHaveAttribute('style', start!)
  await button(page, '縮放至全圖').click()
  await expect(world).toHaveAttribute('style', start!)
  await page.mouse.move(630, 215)
  await page.mouse.down()
  await page.mouse.move(700, 260, { steps: 5 })
  await page.mouse.up()
  await expect(world).not.toHaveAttribute('style', start!)
  await button(page, '縮圖定位').click()
  await button(page, '全螢幕').click()
  await expect(page.locator('.topbar')).toBeHidden()
  await page.keyboard.press('Escape')
  await button(page, '貪心選擇與編碼').click()
  await button(page, '聚焦子圖').click()
  await expect(page.locator('.node')).toHaveCount(6)
  await page.getByTitle('離開聚焦').click()
  await expect(button(page, '加權圖')).toBeVisible()
})
test('dependency view and relationship filters use the same nodes', async ({ page }) => {
  await page.goto('/#/algo-final/dependencies')
  await expect(button(page, 'Dijkstra’s Algorithm')).toBeVisible()
  await expect(page.locator('.connectors text').first()).toHaveText('需要先修')
  await button(page, '篩選').click()
  await page.getByRole('checkbox', { name: '需要先修' }).uncheck()
  await page.getByRole('checkbox', { name: '對照' }).check()
  await button(page, '完成').click()
  await expect(page.locator('.connectors text')).toHaveCount(2)
  await expect(page.locator('.connectors text').first()).toHaveText('對照')
  await button(page, 'Bellman–Ford').click()
  await expect(page.locator('.lesson')).toContainText('可處理負邊')
})
test('search, bookmarks and self-reported mastery survive reload without changing content', async ({
  page,
}) => {
  await gotoMap(page)
  const path = '/knowledge/algo-final/nodes/dijkstra.json'
  const original = await (await page.request.get(path)).text()
  await page.keyboard.press('/')
  await page.getByRole('textbox').fill('Dijkstra’s Algorithm')
  await page.keyboard.press('Enter')
  await expect(page.locator('.lesson h1')).toHaveText('Dijkstra’s Algorithm')
  await expect(page.locator('.mastery button[aria-pressed=true]')).toHaveCount(0)
  await button(page, '加入書籤').click()
  await button(page, '遷移').click()
  await page.reload()
  await expect(button(page, '遷移')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.mastery button[aria-pressed=true]')).toHaveCount(1)
  await button(page, '關閉詳情').click()
  await button(page, '我的書籤').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Dijkstra/ })
    .click()
  await button(page, '移除書籤').click()
  expect(await (await page.request.get(path)).text()).toEqual(original)
  await button(page, '在閱讀模式開啟').click()
  await expect(page.locator('.reading h1')).toHaveText('Dijkstra’s Algorithm')
  await expect(button(page, '遷移')).toHaveAttribute('aria-pressed', 'true')
})
test('course switching, linear reading, proof steps and examination scope', async ({ page }) => {
  await gotoMap(page)
  await button(page, '考試範圍').click()
  await expect(page.locator('.summary')).toContainText('已涵蓋 11')
  await expect(page.locator('.scope')).toContainText('尚未核實的節點')
  await page.getByRole('combobox').selectOption('graphs')
  await expect(page.locator('.scope')).toContainText('練習走訪')
  await page.locator('.objectives').getByRole('button', { name: '加權圖', exact: true }).click()
  await expect(page.locator('.lesson h1')).toHaveText('加權圖')
  await page.getByRole('button', { name: /切換課程/ }).click()
  await page.getByRole('link', { name: /機率期末/ }).click()
  await button(page, '展開10.3 條件期望與隨機和').click()
  await button(page, 'Theorem 10.12 · 全變異數定理').click()
  await button(page, '在閱讀模式開啟').click()
  await expect(page.locator('.statement .katex-display')).toBeVisible()
  await page.getByRole('button', { name: /利用二階矩/ }).click()
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: /顯示下一步/ }).click()
  await expect(page.locator('.steps li')).toHaveCount(2)
  await expect(page.locator('.katex-error')).toHaveCount(0)
  await page.locator('.reading-nav .primary').click()
  await expect(page.locator('.lesson h1')).toHaveText('雙變量常態分布')
  await page.locator('.outline').getByRole('button', { name: '10.2 相關係數', exact: true }).click()
  await expect(page.locator('.lesson h1')).toHaveText('10.2 相關係數')
})
test('desktop controls and minimap clear the initial node layout', async ({ page }) => {
  for (const [width, height] of [
    [768, 1024],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await gotoMap(page)
    await expect
      .poll(() =>
        page.evaluate(() => {
          const nodes = [...document.querySelectorAll('.node')].map((n) => n.getBoundingClientRect())
          const controls = [...document.querySelectorAll('.minimap,.camera,.control-strip,.legend')].map(
            (n) => n.getBoundingClientRect(),
          )
          const hit = nodes.filter(
            (a) =>
              a.x < 0 ||
              a.right > innerWidth ||
              a.y < 72 ||
              a.bottom > innerHeight ||
              controls.some(
                (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
              ),
          )
          return hit.length
        }),
      )
      .toBe(0)
  }
})
test.describe('touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('expand and open a branch, return, search, and use the reading outline', async ({ page }) => {
    await gotoMap(page)
    await button(page, '縮放至全圖').tap()
    await button(page, '展開加權圖與 Bellman–Ford').tap()
    await button(page, '加權圖').tap()
    await expect(page.locator('.lesson h1')).toHaveText('加權圖')
    await button(page, '關閉詳情').tap()
    await expect(page.locator('.details')).toHaveCount(0)
    await button(page, '搜尋節點').tap()
    await page.getByRole('textbox').fill('Kruskal')
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Kruskal · Minimum/ })
      .tap()
    await expect(page.locator('.lesson h1')).toHaveText('Kruskal · Minimum Spanning Tree')
    await button(page, '在閱讀模式開啟').tap()
    await button(page, '顯示大綱').tap()
    await page.locator('.outline').getByRole('button', { name: '鬆弛操作', exact: true }).tap()
    await expect(page.locator('.lesson h1')).toHaveText('鬆弛操作')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})
test('keyboard navigation reveals a collapsed search result and enlarged diagram', async ({ page }) => {
  await gotoMap(page)
  await expect(button(page, '展開全部')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('textbox').fill('演算法')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await page.getByRole('textbox').fill('Dijkstra’s Algorithm')
  await page.keyboard.press('Enter')
  await expect(page.locator('.node.selected')).toContainText('Dijkstra')
  await button(page, '放大圖解').click()
  await expect(page.getByRole('dialog').locator('img')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.details')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.details')).toHaveCount(0)
})

test('phone gestures pan and pinch without accidentally opening a lesson', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await gotoMap(page)
    await button(page, '展開貪心選擇與編碼').tap()
    await expect(button(page, 'Huffman Coding')).toBeInViewport({ ratio: 0.9 })
    const input = await page.context().newCDPSession(page)
    const transform = () => page.locator('.world').getAttribute('style')
    const start = await transform()
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 172, y: 568 }] })
    for (let y = 560; y > 250; y -= 25)
      await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 172, y }] })
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(transform).not.toEqual(start)
    const previous = await page.locator('.percent').textContent()
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: 172, y: 350 },
        { x: 188, y: 500 },
      ],
    })
    for (let y = 500; y < 650; y += 25)
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          { x: 172, y: 350 },
          { x: 188, y },
        ],
      })
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('.percent')).not.toHaveText(previous!)
    await expect(page.locator('.lesson')).toHaveCount(0)
  } finally {
    await page.close()
  }
})
test('standalone file works offline without static requests or a server', async ({ page, context }) => {
  const { readFileSync } = await import('node:fs')
  const network: string[] = []
  const failures: string[] = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('request', (request) => {
    if (!request.isNavigationRequest() || request.url().startsWith('http'))
      network.push(request.url().slice(0, 100))
  })
  await context.setOffline(true)
  // Managed Chromium blocks file: navigation. Load the exact bytes with networking disabled.
  await page.setContent(readFileSync('offline/index.html', 'utf8'))
  await page.evaluate(() => {
    window.location.hash = '/algo-final/map'
  })
  await button(page, '展開Dijkstra 與 Floyd–Warshall').click()
  await button(page, 'Dijkstra’s Algorithm').click()
  await expect(page.locator('.diagram img')).toBeVisible()
  await page.getByRole('button', { name: /切換課程/ }).click()
  await page.getByRole('link', { name: /機率期末/ }).click()
  await button(page, '展開10.3 條件期望與隨機和').click()
  await button(page, 'Theorem 10.6 · 全期望定理').click()
  await expect(page.locator('.katex-display')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(network).toEqual([])
  expect(failures).toEqual([])
})
