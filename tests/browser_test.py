"""Drives the real page with a mouse.  pip install playwright && playwright install chromium"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
solutions = json.loads((root / 'tests/solutions.json').read_text())
shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
failed = []

def check(name, ok):
    print('PASS ' if ok else 'FAIL ', name)
    if not ok:
        failed.append(name)

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.goto((root / 'index.html').as_uri())

    def shot(name):
        if shots:
            page.screenshot(path=str(shots / f'{name}.png'))

    def state(expr):
        return page.evaluate(f'(() => {{ const g = BD.debug.game; return {expr}; }})()')

    def screen(x, y):  # world -> page coordinates
        return page.evaluate('''([x, y]) => {
            const r = document.getElementById('canvas').getBoundingClientRect();
            const s = Math.min((r.width - 16) / 1200, (r.height - 16) / 720);
            return [r.left + (r.width - 1200 * s) / 2 + x * s, r.top + (r.height - 720 * s) / 2 + y * s];
        }''', [x, y])

    def drag(frm, to):
        page.mouse.move(*frm); page.mouse.down(); page.mouse.move(*to, steps=6); page.mouse.up()

    def chip(kind):
        b = page.locator(f'.chip[data-type={kind}]').bounding_box()
        return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

    shot('menu')
    page.click('#play')
    drag(chip('plank'), screen(600, 350))
    check('drag from inventory places an object', state('g.items.length') == 1)
    page.keyboard.press('e')
    check('keyboard rotation', state('g.items[0].angle') == 5)
    h = state('BD.debug.renderer.handlePos(g.items[0])')
    drag(screen(h['x'], h['y']), screen(700, 350))
    check('rotation handle', abs(state('g.items[0].angle') - 90) <= 5)
    page.click('#btn-undo')
    check('undo restores angle', state('g.items[0].angle') == 5)
    drag(screen(600, 350), screen(500, 400))
    check('object can be moved', abs(state('g.items[0].x') - 500) < 2)
    drag(screen(500, 400), screen(260, 100))
    check('cannot drop onto the spawn point', abs(state('g.items[0].x') - 500) < 2)
    page.click('#btn-start')
    drag(screen(500, 400), screen(800, 300))
    check('no editing while running', abs(state('g.items[0].x') - 500) < 2)
    page.wait_for_selector('#overlay:not([hidden])', timeout=40000)
    check('failure screen appears', page.inner_text('#overlay-title') == 'Not quite')
    shot('failed')
    page.click('#ov-retry')
    check('try again keeps the layout', state('g.items.length') == 1 and state('g.sim') is None)
    page.mouse.click(*screen(500, 400), button='right')
    check('right click removes', state('g.items.length') == 0)
    drag(chip('plank'), screen(600, 350))
    drag(screen(600, 350), chip('plank'))
    check('dragging back to inventory removes', state('g.items.length') == 0)
    drag(chip('plank'), screen(600, 350))
    page.click('#btn-reset')
    check('reset clears the board', state('g.items.length') == 0)

    page.click('#btn-levels')
    shot('levels')
    for i, items in enumerate(solutions):
        page.locator('.level').nth(i).click()
        for n, item in enumerate(items):
            drag(chip(item['type']), screen(item['x'], item['y']))
            # exact angle/flip, so the result matches the headless solution
            page.evaluate('([n, it]) => Object.assign(BD.debug.game.items[n], it)', [n, item])
        check(f'level {i+1}: all objects placed', state('g.items.length') == len(items))
        shot(f'level{i+1}')
        page.click('#btn-start')
        page.wait_for_selector('#overlay:not([hidden])', timeout=40000)
        check(f'level {i+1}: completed in browser', page.inner_text('#overlay-title').endswith('omplete!'))
        if i == 0:
            shot('won')
        page.click('#ov-levels')

    for w, h in [(800, 600), (390, 760), (1920, 1080), (900, 420)]:
        page.set_viewport_size({'width': w, 'height': h})
        if page.is_visible('#levels'):
            page.locator('.level').nth(4).click()
        page.wait_for_timeout(300)
        box = page.locator('#canvas').bounding_box()
        fits = all(page.locator(s).bounding_box()['y'] + page.locator(s).bounding_box()['height'] <= h + 1
                   for s in ['header', 'footer'])
        check(f'layout fits {w}x{h}', fits and box['height'] > 100)
        shot(f'size_{w}x{h}')
    check('no console errors', not errors)
    if errors:
        print(errors)
sys.exit(1 if failed else 0)
