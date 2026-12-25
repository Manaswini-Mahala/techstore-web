import { test as base, expect } from '@playwright/test'
import type { ProductSource } from '../../src/domain/models/product'

const widths = [320, 360, 375, 600, 768, 900, 1024, 1064, 1065, 1100, 1280, 1440, 1600]
const cdnImage = 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/thumbnail.webp'
const local = Array.from({ length: 8 }, (_, index) => ({
  id: `VIS-${index + 1}`, name: index === 1 ? 'Visual laptop 2 with an intentionally longer product title for cross-card alignment' : `Visual laptop ${index + 1}`, price: 100 + index * 10,
  brand: 'Acme', category: 'laptops', rating: 4.5, availability: true, stock: 5,
  image: '/icons/laptop.svg', images: ['/icons/laptop.svg', '/icons/laptop-silver.svg', '/icons/laptop-dark.svg'],
  description: 'Synthetic visual regression product.',
  specifications: { processor: 'Intel Core i7', ram: '8 GB', storage: '512 GB SSD' },
  specificationHighlightKeys: ['processor', 'ram', 'storage'],
}))

const test = base.extend<{ publicOnly: undefined }>({
  publicOnly: [async ({ context, page }, use) => {
    const unexpected: string[] = []
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await context.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.href === cdnImage) await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120"><rect width="160" height="120" fill="purple"/></svg>',
      })
      else if (url.origin === 'https://dummyjson.com' && url.pathname === '/products') await route.fulfill({
        json: { products: local.map((product, index) => ({
          ...product, id: 81 + index, title: product.name, thumbnail: cdnImage,
          images: [cdnImage, 'http://localhost:4191/icons/laptop-silver.svg', 'http://localhost:4191/icons/laptop-dark.svg'],
        })), total: 8, skip: 0, limit: 8 },
      })
      else if (url.pathname === '/src/data/products.json') await route.fulfill({ json: local })
      else if (url.pathname === '/src/data/product-enrichment.json') await route.fulfill({ json: { local: {}, dummyjson: {} } })
      else if (url.origin === 'https://api.frankfurter.dev' && url.pathname === '/v2/rates') await route.fulfill({
        json: ['INR','EUR','GBP'].map((quote,index) => ({ base:'USD',quote,rate:[90,.9,.8][index],date:new Date().toISOString().slice(0,10) })),
      })
      else if (url.origin === 'http://localhost:4191' && !url.pathname.startsWith('/v1/')) await route.continue()
      else { unexpected.push(`${url.origin}${url.pathname}`); await route.abort('blockedbyclient') }
    })
    await use(undefined)
    expect(unexpected).toEqual([])
    expect(errors).toEqual([])
  }, { auto: true }],
})

const listing = (source: ProductSource) => source === 'local' ? '/local/' : '/'
const detail = (source: ProductSource) => `/product?productId=${source === 'local' ? 'VIS-1' : '81'}&source=${source}`

for (const source of ['local','dummyjson'] as const) {
  for (const width of widths) test(`${source} EDS presentation journey at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(listing(source))
    const products = page.getByRole('list', { name: 'Products', exact: true })
    await expect(products.getByRole('article')).toHaveCount(width >= 1065 ? 6 : 8)
    const header = page.getByRole('banner')
    const home = header.getByRole('link', { name: 'TechStore home', exact: true })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore our products')
    await expect(page.getByText('Browse products and compare features. Sample details are labelled.', { exact: true })).toBeVisible()
    await expect(header.getByRole('link', { name: 'Local catalogue', exact: true })).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(/DummyJSON|internal adapter|Runtime foundation|Local product listing/)
    await expect(header).toHaveCSS('height', '65px')
    if (width < 900) {
      await expect(header.getByRole('button', { name: 'Open navigation', exact: true })).toBeVisible()
      await expect(header.getByRole('navigation', { name: 'Main navigation', exact: true })).toHaveCount(0)
    } else {
      await expect(header.getByRole('button', { name: 'Open navigation', exact: true })).not.toBeVisible()
      const links = header.getByRole('navigation', { name: 'Main navigation', exact: true })
      await expect(links.getByRole('link')).toHaveCount(4)
      const brandBox = await home.boundingBox()
      const linksBox = await links.boundingBox()
      expect(Math.abs(brandBox!.y + brandBox!.height / 2 - linksBox!.y - linksBox!.height / 2)).toBeLessThan(1)
    }
    if (width < 1065) {
      const actions = page.getByRole('group', { name: 'Product sort and filter', exact: true })
      const sortBox = await actions.getByRole('button', { name: 'Sort', exact: true }).boundingBox()
      const filterBox = await actions.getByRole('button', { name: 'Filters', exact: true }).boundingBox()
      expect(sortBox!.x).toBe(0)
      expect(sortBox!.width).toBe(width / 2)
      expect(filterBox!.x).toBe(width / 2)
      expect(filterBox!.width).toBe(width / 2)
      expect(sortBox!.height).toBeGreaterThanOrEqual(48)
      expect(filterBox!.height).toBeGreaterThanOrEqual(48)
      await expect(page.getByRole('combobox', { name: 'Sort products' })).toHaveCount(0)
      const bounds = await actions.boundingBox()
      expect(bounds!.y + bounds!.height).toBe(900)
    } else {
      await expect(page.getByRole('group', { name: 'Product sort and filter', exact: true })).toHaveCount(0)
      await expect(page.getByRole('combobox', { name: 'Sort products' })).toBeVisible()
    }
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: test.info().outputPath(`responsive-${source}-${width}.png`) })
    if (width >= 900) expect((await page.locator('main').boundingBox())!.width).toBe(Math.min(width,1264))
    await expect(page.getByRole('complementary', { name: 'Application runtime' })).toHaveCount(0)
    await expect(products.locator('img').first()).toHaveJSProperty('naturalWidth', source === 'dummyjson' ? 160 : 200)
    await expect(products.locator('img').first()).toHaveCSS('padding','0px')
    await page.getByRole('button', { name: 'List', exact: true }).click()
    expect(await products.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(width >= 900 ? 2 : 1)
    if (width >= 1065) {
      const next = page.getByRole('button', { name: 'Next', exact: true })
      await expect(next).toHaveAttribute('data-icon', 'next')
      await next.click()
      await expect(products.getByRole('article')).toHaveCount(2)
      await page.getByRole('button', { name: 'Previous', exact: true }).click()
    }
    await page.goto(detail(source))
    await expect(page.getByRole('heading', { name: 'Visual laptop 1', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', {level:1})).toHaveCount(1)
    await expect(page.getByRole('region',{name:'Product information'}).getByRole('heading',{level:1})).toHaveCount(width >= 900 ? 1 : 0)
    if (source==='local') {
      const labels = await page.getByRole('definition').filter({hasText:/Intel Core i7|8 GB/}).count()
      expect(labels).toBeGreaterThanOrEqual(2)
      const positions = await page.getByRole('region',{name:'Product information'}).locator('dl[aria-label="Product specification highlights"] dt > span')
        .evaluateAll(nodes=>nodes.slice(0,2).map(node=>node.getBoundingClientRect().bottom))
      expect(positions).toHaveLength(2)
      expect(Math.max(...positions)-Math.min(...positions)).toBeLessThan(1)
    }
    const gallery = page.getByRole('region', { name: 'Product images' })
    const expand = gallery.getByRole('button', { name: 'Expand image', exact: true })
    await expect(expand).toBeEnabled()
    await expect(expand).toHaveAttribute('data-icon', 'expand')
    const imageBox = await gallery.locator('img').first().boundingBox()
    const expandBox = await expand.boundingBox()
    expect(imageBox).not.toBeNull()
    expect(expandBox).not.toBeNull()
    expect(expandBox!.x).toBeGreaterThanOrEqual(imageBox!.x)
    expect(expandBox!.y).toBeGreaterThanOrEqual(imageBox!.y)
    expect(expandBox!.x + expandBox!.width).toBeLessThanOrEqual(imageBox!.x + imageBox!.width)
    await page.getByRole('tab', { name: 'Specifications', exact: true }).click()
    const specifications = page.getByRole('tabpanel', { name: 'Specifications', exact: true }).locator('dl > div').first()
    await expect(specifications).toBeVisible()
    expect(await specifications.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(width < 480 ? 1 : 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByRole('button', { name: 'Buy Now', exact: true })).toBeDisabled()
  })

  test(`${source} responsive navigation traps focus, cleans up and retains source-aware destinations`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 })
    await page.goto(listing(source))
    const trigger = page.getByRole('button', { name: 'Open navigation', exact: true })
    await trigger.click()
    const menu = page.getByRole('dialog', { name: 'Navigation', exact: true })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(menu.getByRole('link', { name: 'Products', exact: true })).toHaveAttribute('href', listing(source))
    await expect(menu.getByRole('link')).toHaveCount(4)
    await expect(menu.getByRole('link', { name: 'Local catalogue', exact: true })).toHaveCount(0)
    const account = menu.getByRole('link', { name: 'My account', exact: true })
    await expect(account).toHaveAttribute('href', `/account/profile?source=${source}`)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')
    await account.focus()
    await page.keyboard.press('Tab')
    await expect(menu.getByRole('button', { name: 'Close Navigation', exact: true })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(account).toBeFocused()
    await page.screenshot({ path: test.info().outputPath(`responsive-${source}-menu.png`) })
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    await trigger.click()
    await account.click()
    await expect(page.getByRole('heading', { name: 'Page unavailable', exact: true })).toBeVisible()
    await expect(menu).not.toBeVisible()
    await expect(page.getByRole('main')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    await page.goBack()
    await expect(page.getByRole('list', { name: 'Products', exact: true })).toBeVisible()
    await expect(menu).not.toBeVisible()
    await trigger.click()
    await page.setViewportSize({ width: 900, height: 900 })
    await expect(menu).not.toBeVisible()
    const home = page.getByRole('link', { name: 'TechStore home', exact: true })
    await expect(home).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    await home.hover()
    await expect(home).toHaveCSS('color', 'rgb(133, 0, 223)')
    await page.setViewportSize({ width: 375, height: 900 })
    await trigger.click()
    await menu.getByRole('link', { name: 'Products', exact: true }).click()
    await expect(page.getByRole('list', { name: 'Products', exact: true }).getByRole('link').first())
      .toHaveAttribute('href', new RegExp(`source=${source}$`))
    await page.goto(source === 'local' ? '/' : '/local/')
    const otherSource = source === 'local' ? 'dummyjson' : 'local'
    await expect(page.getByRole('list', { name: 'Products', exact: true }).getByRole('link').first())
      .toHaveAttribute('href', new RegExp(`source=${otherSource}$`))
    await expect(menu).not.toBeVisible()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  })

  test(`${source} mobile sort sheet preserves filters, comparison, safe areas and desktop sorting`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 })
    await page.goto(listing(source))
    const products = page.getByRole('list', { name: 'Products', exact: true })
    const comparisons = products.getByRole('checkbox', { name: /^Compare / })
    await comparisons.nth(0).check()
    await comparisons.nth(1).check()
    const trigger = page.getByRole('button', { name: 'Sort', exact: true })
    await trigger.click()
    const sort = page.getByRole('dialog', { name: 'Sort products', exact: true })
    await expect(sort.getByRole('radio', { name: 'Price: low to high', exact: true })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(sort.getByRole('radio', { name: 'Price: high to low', exact: true })).toBeChecked()
    await expect(products.getByRole('link').first()).toHaveText('Visual laptop 8')
    await sort.getByRole('button', { name: 'Done', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(sort.getByRole('button', { name: 'Close Sort products', exact: true })).toBeFocused()
    await page.screenshot({ path: test.info().outputPath(`responsive-${source}-sort.png`) })
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAccessibleDescription('Sort by Price: high to low')
    const filters = page.getByRole('button', { name: 'Filters', exact: true })
    await filters.click()
    const dialog = page.getByRole('dialog', { name: 'Filters', exact: true })
    await dialog.getByRole('checkbox', { name: 'laptops (8)', exact: true }).check()
    await dialog.getByRole('button', { name: 'Price range (USD)', exact: true }).click()
    await dialog.getByRole('spinbutton', { name: 'Minimum price (USD)', exact: true }).fill('0')
    await page.screenshot({ path: test.info().outputPath(`responsive-${source}-filters.png`) })
    await dialog.getByRole('button', { name: 'Apply filters', exact: true }).click()
    await expect(filters).toBeFocused()
    await expect(filters).toHaveAccessibleDescription('2 active filters')
    const compare = page.getByRole('button', { name: 'Expand product comparison, 2 of 3 selected', exact: true })
    await expect(compare).toBeVisible()
    await page.locator('section[aria-labelledby="discovery-heading"]').evaluate(node => {
      (node as HTMLElement).style.setProperty('--discovery-actions-bottom', '32px')
    })
    const actions = page.getByRole('group', { name: 'Product sort and filter', exact: true })
    await expect(actions).toHaveCSS('padding-bottom', '32px')
    const barBox = await actions.boundingBox()
    const compareBox = await compare.boundingBox()
    expect(compareBox!.y + compareBox!.height).toBeLessThanOrEqual(barBox!.y + 1)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const lastCard = await products.getByRole('article').last().boundingBox()
    expect(lastCard!.y + lastCard!.height).toBeLessThanOrEqual(compareBox!.y)
    await page.screenshot({ path: test.info().outputPath(`responsive-${source}-comparison-safe-area.png`) })
    await trigger.click()
    await expect(sort.getByRole('radio', { name: 'Price: high to low', exact: true })).toBeChecked()
    await page.setViewportSize({ width: 1065, height: 900 })
    await expect(sort).not.toBeVisible()
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('')
    await expect(page.getByRole('combobox', { name: 'Sort products' })).toHaveValue('price-desc')
    const table = page.getByRole('table')
    expect(await table.getByRole('columnheader').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-product-id'))))
      .toEqual(source === 'local' ? ['VIS-1', 'VIS-2'] : ['81', '82'])
    await page.getByRole('combobox', { name: 'Sort products' }).selectOption('name-asc')
    await page.setViewportSize({ width: 1064, height: 900 })
    await trigger.click()
    await expect(sort.getByRole('radio', { name: 'Name: A to Z', exact: true })).toBeChecked()
    await sort.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(trigger).toBeFocused()
  })

  test(`${source} grid cards align semantic rows with long product titles`, async ({page}) => {
    await page.setViewportSize({width:1280,height:900})
    await page.goto(listing(source))
    const cards = page.getByRole('list',{name:'Products',exact:true}).getByRole('article')
    await expect(cards).toHaveCount(6)
    for (const selector of ['p[data-status="ready"]','label','button[aria-label^="Add "][aria-label$=" to cart"]']) {
      const positions = await Promise.all([0,1,2].map(index => cards.nth(index).locator(selector).evaluate(node=>node.getBoundingClientRect().top)))
      expect(Math.max(...positions)-Math.min(...positions)).toBeLessThan(1)
    }
  })

  test(`${source} responsive title placement preserves gallery and selected tab without refetching`, async ({page}) => {
    const catalogues: string[] = []
    const rates: string[] = []
    page.on('request', request => {
      if (request.url().includes('/products?') || request.url().endsWith('/src/data/products.json')) catalogues.push(request.url())
      if (request.url().startsWith('https://api.frankfurter.dev/')) rates.push(request.url())
    })
    await page.setViewportSize({width:375,height:900})
    await page.goto(detail(source))
    const gallery = page.getByRole('region',{name:'Product images'})
    await gallery.getByRole('button',{name:'Next image',exact:true}).click()
    await expect(gallery.locator('img').first()).toHaveAttribute('src',/\/icons\/laptop-silver\.svg$/)
    await page.getByRole('tab',{name:'Specifications',exact:true}).click()
    for (const width of [900,1100,899,375]) {
      await page.setViewportSize({width,height:900})
      await expect(page.getByRole('heading',{level:1})).toHaveCount(1)
      await expect(page.getByRole('region',{name:'Product information'}).getByRole('heading',{level:1})).toHaveCount(width >= 900 ? 1 : 0)
      await expect(gallery.locator('img').first()).toHaveAttribute('src',/\/icons\/laptop-silver\.svg$/)
      await expect(page.getByRole('tab',{name:'Specifications',exact:true})).toHaveAttribute('aria-selected','true')
    }
    expect(catalogues).toHaveLength(1)
    expect(rates).toHaveLength(1)
  })

  test(`${source} composed PDP keeps one configuration disclosure without hiding field disclosures`, async ({page}) => {
    const supplementary = {
      qAndA: [{question:'Does this synthetic laptop support an external display?',answer:'This synthetic example supports one external display.'}],
      variantGroups: [{id:'ram',label:'RAM',defaultVariantId:'ram-8',provenance:'demonstration',options:[
        {id:'ram-8',label:'8 GB',sku:'VISUAL-8',attributes:{ram:'8 GB'},overrides:{specifications:{ram:'8 GB'}}},
        {id:'ram-16',label:'16 GB',sku:'VISUAL-16',attributes:{ram:'16 GB'},overrides:{specifications:{ram:'16 GB'}}},
      ]}],
      contentProvenance: {kind:'demonstration',source:'Synthetic visual regression fixture'},
    }
    await page.route('**/src/data/product-enrichment.json', route => route.fulfill({
      json:{local:{'VIS-1':supplementary},dummyjson:{'81':supplementary}},
    }))
    await page.goto(detail(source))
    await expect(page.getByText('Sample options and details - not manufacturer-verified. Confirm with the seller.',{exact:true})).toHaveCount(1)
    await page.getByRole('tab',{name:'Q&A',exact:true}).click()
    await expect(page.getByRole('tabpanel',{name:'Q&A',exact:true}).getByText('Sample Q&A - not manufacturer-verified.',{exact:true})).toBeVisible()
  })

  test(`${source} mobile comparison preserves its header status and source typography`, async ({page}) => {
    await page.setViewportSize({width:375,height:900})
    await page.goto(listing(source))
    const checks = page.getByRole('checkbox',{name:/^Compare /})
    await checks.nth(0).check()
    await checks.nth(1).check()
    await page.getByRole('button',{name:/^Expand product comparison/}).click()
    const dialog = page.getByRole('dialog',{name:'Product Comparison',exact:true})
    await expect(dialog).toHaveCSS('font-size','14px')
    const heading = await dialog.getByRole('heading',{name:'Product Comparison',exact:true}).boundingBox()
    const status = await dialog.getByText('2 of 3 selected',{exact:true}).boundingBox()
    expect(Math.abs((heading!.y+heading!.height/2)-(status!.y+status!.height/2))).toBeLessThan(1)
    await expect(dialog.getByRole('link',{name:'Visual laptop 1',exact:true})).toHaveCSS('text-decoration-line','none')
  })

  test(`${source} bottom filter summary and fixed mobile filter footer preserve navigation`, async ({ page }) => {
    await page.setViewportSize({width:1280,height:900})
    await page.goto(listing(source))
    const filters = page.getByRole('complementary', {name:'Product search and filters'})
    await filters.getByRole('checkbox', {name:/laptops/}).check()
    const chip = filters.getByRole('button', {name:/Remove.*laptops/i})
    await expect(chip).toBeVisible()
    const chipBox = await chip.boundingBox()
    const availability = await filters.getByRole('group', {name:'Availability',exact:true}).boundingBox()
    expect(chipBox!.y).toBeGreaterThan(availability!.y + availability!.height)
    await page.setViewportSize({width:375,height:600})
    await expect(chip).not.toBeVisible()
    await page.getByRole('button',{name:'Filters',exact:true}).click()
    const dialog = page.getByRole('dialog',{name:'Filters',exact:true})
    await expect(dialog).toHaveCSS('font-size','14px')
    await expect(dialog.getByRole('button',{name:'Categories',exact:true})).toContainText('1')
    const closeBox = await dialog.getByRole('button',{name:'Close Filters',exact:true}).boundingBox()
    const headingBox = await dialog.getByRole('heading',{name:'Filters',exact:true}).boundingBox()
    expect(closeBox!.x).toBeLessThan(headingBox!.x)
    await expect(dialog.getByRole('button',{name:'Clear all filters',exact:true})).toBeVisible()
    await expect(dialog.getByRole('button',{name:'Clear all',exact:true})).toHaveCount(0)
    await dialog.getByRole('button',{name:'Price range (USD)',exact:true}).click()
    await expect(dialog.getByRole('spinbutton',{name:'Minimum price (USD)',exact:true})).toBeVisible()
    await dialog.getByRole('button',{name:'Apply filters',exact:true}).click()
    await expect(dialog).not.toBeVisible()
    await expect(page.getByRole('button',{name:'Filters',exact:true})).toBeFocused()
  })

  test(`${source} enlarged viewer arrows preserve loaded state and restore focus`, async ({ page }) => {
    await page.goto(detail(source))
    const gallery = page.getByRole('region',{name:'Product images'})
    const expand = gallery.getByRole('button',{name:'Expand image',exact:true})
    await expect(expand).toBeEnabled()
    await expand.click()
    const viewer = page.getByRole('dialog',{name:'Enlarged image of Visual laptop 1',exact:true})
    const next = viewer.getByRole('button',{name:'Next enlarged image',exact:true})
    await next.click()
    await expect(viewer.locator('img')).toHaveAttribute('src',/\/icons\/laptop-silver\.svg$/)
    await next.focus()
    await page.keyboard.press('ArrowRight')
    await expect(viewer.locator('img')).toHaveAttribute('src',/\/icons\/laptop-dark\.svg$/)
    await expect(viewer.getByRole('group',{name:'Enlarged product images'})).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(viewer.locator('img')).toHaveAttribute('src',/\/icons\/laptop-silver\.svg$/)
    // The updated URL alone does not establish that the return target is enabled.
    await expect(expand).toBeEnabled()
    await page.keyboard.press('Escape')
    await expect(viewer).not.toBeVisible()
    await expect(expand).toBeFocused()
  })
}

test('only the exact approved image CDN is added to the CSP', async ({page}) => {
  await page.goto('/')
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(policy).not.toBeNull()
  const directives = Object.fromEntries(policy!.split(';').map(part => part.trim().split(/\s+/)).filter(([name])=>name).map(([name,...values])=>[name,values]))
  expect(directives['img-src']).toEqual(["'self'",'data:','https://cdn.dummyjson.com'])
  expect(directives['default-src']).toEqual(["'self'"])
  expect(directives['object-src']).toEqual(["'none'"])
  expect(directives['base-uri']).toEqual(["'self'"])
  expect(directives['form-action']).toEqual(["'none'"])
  expect(directives['font-src']).toEqual(["'self'"])
  expect(directives['connect-src']).not.toContain('https://cdn.dummyjson.com')
  const blocked = await page.evaluate(async () => {
    const image = new Image()
    const violation = new Promise<string>(resolve => {
      const receive = (event: SecurityPolicyViolationEvent) => {
        if (event.effectiveDirective !== 'img-src') return
        document.removeEventListener('securitypolicyviolation', receive)
        resolve(event.blockedURI)
      }
      document.addEventListener('securitypolicyviolation', receive)
    })
    const failed = new Promise<void>((resolve,reject) => {
      image.onerror = () => resolve()
      image.onload = () => reject(new Error('Unapproved CDN lookalike unexpectedly decoded.'))
    })
    image.src = 'https://cdn.dummyjson.com.attacker.invalid/product.webp'
    document.body.append(image)
    const [blockedURI] = await Promise.all([violation,failed])
    image.remove()
    return blockedURI
  })
  expect(blocked).toContain('https://cdn.dummyjson.com.attacker.invalid')
})
