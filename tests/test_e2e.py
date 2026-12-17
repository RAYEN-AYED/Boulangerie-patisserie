"""Tests de bout en bout de Levain (Playwright, Chromium).

Lancement :  python tests/test_e2e.py
Chaque scénario est joué en desktop (1440x900) et en mobile (390x844, tactile).
À la fin de chaque scénario : aucune erreur console et aucun débordement horizontal.
"""
import re
import sys
import time
from datetime import datetime
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
FORMATS = {
    "desktop": dict(viewport={"width": 1440, "height": 900}),
    "mobile": dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2),
}
SCENARIOS = []


def scenario(title):
    def deco(fn):
        SCENARIOS.append((title, fn))
        return fn
    return deco


def is_mobile(page):
    return page.viewport_size["width"] < 800


def tap(page, locator):
    locator.scroll_into_view_if_needed()
    if is_mobile(page):
        locator.tap()
    else:
        locator.click()


def num(text):
    return float(re.sub(r"[^\d,\-]", "", text).replace(",", "."))


def val(page, sel):
    return num(page.locator(sel).inner_text())


def goto_section(page, sel, offset=80):
    page.evaluate(f"""() => {{ const el = document.querySelector('{sel}');
        window.scrollTo({{ top: el.getBoundingClientRect().top + window.scrollY - {offset}, behavior: 'instant' }}); }}""")
    page.wait_for_timeout(250)


def set_range(page, sel, value):
    page.evaluate(f"""() => {{ const r = document.querySelector('{sel}'); r.value = {value};
        r.dispatchEvent(new Event('input', {{ bubbles: true }})); }}""")
    page.wait_for_timeout(120)


def cell(page, oven, h):
    return page.locator(f'.cell[data-oven="{oven}"][data-h="{h}"]')


def drag_batch(page, batch_id, oven, h):
    """Glisse une fournée (bac ou grille) vers le créneau du four indiqué."""
    card = page.locator(f'.batch[data-id="{batch_id}"]')
    card.scroll_into_view_if_needed()
    b = card.bounding_box()
    page.mouse.move(b["x"] + 30, b["y"] + 16)
    page.mouse.down()
    page.mouse.move(b["x"] + 44, b["y"] + 26, steps=3)
    page.evaluate(f"""() => document.querySelector('.cell[data-oven="{oven}"][data-h="{h}"]').scrollIntoView({{block: 'center', inline: 'nearest', behavior: 'instant'}})""")
    page.wait_for_timeout(120)
    t = cell(page, oven, h).bounding_box()
    page.mouse.move(t["x"] + t["width"] / 2, t["y"] + t["height"] / 2, steps=14)
    page.mouse.up()
    page.wait_for_timeout(250)


def tray_count(page):
    return page.locator("#tray .batch").count()


# ---------------------------------------------------------------- Scénarios
@scenario("Chargement : titre, indicateurs, labo, fours, vitrine, comptoir, graphiques")
def t_load(page):
    expect(page).to_have_title(re.compile("Levain"))
    expect(page.locator("h1")).to_contain_text("à la minute près")
    expect(page.locator("#kpiBatches")).to_have_text("3")
    expect(page.locator("#kpiPieces")).to_have_text("440")
    expect(page.locator("#kpiOrders")).to_have_text("5")
    assert val(page, "#kpiCa") > 900
    expect(page.locator("#scoreNum")).to_have_text("95")
    expect(page.locator("#rCrust")).to_have_text("Dorée")
    expect(page.locator("#rEar")).to_have_text("Belles oreilles")
    expect(page.locator("#loafLbl")).to_have_text("Baguette tradition")
    assert page.locator("#loafBody").get_attribute("d").startswith("M")
    assert page.locator("#crumb ellipse").count() > 20
    expect(page.locator("#tray .batch")).to_have_count(7)
    expect(page.locator("#ovens .cell")).to_have_count(24)
    expect(page.locator("#ovens .cell.busy")).to_have_count(3)
    expect(page.locator("#silos .silo")).to_have_count(3)
    expect(page.locator("#products .prod")).to_have_count(9)
    expect(page.locator("#orders .order")).to_have_count(6)
    expect(page.locator("#hourBars .bar")).to_have_count(14)
    expect(page.locator("#donutLegend li")).to_have_count(4)
    expect(page.locator("#nextBatch")).not_to_have_text("—")


@scenario("Aucun débordement horizontal sur toute la page")
def t_overflow(page):
    for sel in ["#atelier", "#fournees", "#vitrine", "#comptoir", "#chiffres"]:
        goto_section(page, sel)
        assert page.evaluate("document.documentElement.scrollWidth") <= page.viewport_size["width"]


@scenario("Thème clair / sombre mémorisé après rechargement")
def t_theme(page):
    btn = page.locator("#themeBtn")
    expect(btn).to_have_attribute("aria-label", "Passer au thème clair")
    tap(page, btn)
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    page.wait_for_timeout(700)
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    expect(btn).to_have_attribute("aria-label", "Passer au thème sombre")
    page.wait_for_timeout(700)
    bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert bg == "rgb(248, 241, 230)", bg
    tap(page, btn)
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")


@scenario("Navigation : liens d'ancre et menu mobile")
def t_nav(page):
    if is_mobile(page):
        burger = page.locator("#burger")
        expect(page.locator("#nav a").first).not_to_be_visible()
        tap(page, burger)
        expect(burger).to_have_attribute("aria-expanded", "true")
        expect(page.locator("#nav a").first).to_be_visible()
        page.locator("#nav a[href='#comptoir']").tap()
        expect(burger).to_have_attribute("aria-expanded", "false")
    else:
        page.locator("#nav a[href='#comptoir']").click()
    page.wait_for_function("Math.abs(document.getElementById('comptoir').getBoundingClientRect().top - 76) < 120", timeout=5000)
    top = page.evaluate("document.getElementById('comptoir').getBoundingClientRect().top")
    assert -20 < top < 200, top


@scenario("Labo : pousse, four, durée et buée changent le pain et le verdict")
def t_lab(page):
    goto_section(page, "#atelier")
    d0 = page.locator("#loafBody").get_attribute("d")
    set_range(page, "#proof", 1)
    expect(page.locator("#proofOut")).to_have_text("1 h")
    expect(page.locator("#verdict")).to_contain_text("trop jeune")
    assert val(page, "#scoreNum") < 80
    assert page.locator("#loafBody").get_attribute("d") != d0
    set_range(page, "#proof", 24)
    expect(page.locator("#verdict")).to_contain_text("Sur-pousse")
    set_range(page, "#proof", 3)
    set_range(page, "#ovenT", 280)
    set_range(page, "#bakeT", 50)
    expect(page.locator("#ovenTOut")).to_have_text("280 °C")
    expect(page.locator("#verdict")).to_contain_text("Brûlé")
    expect(page.locator("#rCrust")).to_have_text("Brûlée")
    set_range(page, "#ovenT", 250)
    set_range(page, "#bakeT", 8)
    expect(page.locator("#verdict")).to_contain_text("pas cuite")
    assert val(page, "#rCore") < 93
    expect(page.locator("#rCrumb")).to_have_text("Collante")
    set_range(page, "#bakeT", 22)
    page.locator("#steam").evaluate("e => e.click()")
    expect(page.locator("#steam")).not_to_be_checked()
    expect(page.locator("#verdict")).to_contain_text("Sans buée")
    expect(page.locator("#rEar")).to_have_text("Fermées")
    n_dense = page.locator("#crumb ellipse").count()
    set_range(page, "#hyd", 80)
    assert page.locator("#crumb ellipse").count() < n_dense


@scenario("Labo : recettes au clavier et réglage du chef à 100/100")
def t_recipe(page):
    goto_section(page, "#atelier")
    tap(page, page.locator('#recipe button[data-r="campagne"]'))
    expect(page.locator('#recipe button[data-r="campagne"]')).to_have_attribute("aria-checked", "true")
    expect(page.locator("#loafLbl")).to_have_text("Pain de campagne au levain")
    assert page.locator("#dust circle").count() > 10
    tap(page, page.locator("#idealBtn"))
    expect(page.locator("#scoreNum")).to_have_text("100")
    expect(page.locator("#proofOut")).to_have_text("14 h")
    expect(page.locator("#bakeTOut")).to_have_text("40 min")
    expect(page.locator("#toast")).to_contain_text("Réglage du chef")
    page.locator('#recipe button[data-r="campagne"]').focus()
    page.keyboard.press("ArrowRight")
    expect(page.locator('#recipe button[data-r="complet"]')).to_have_attribute("aria-checked", "true")
    expect(page.locator('#recipe button[data-r="complet"]')).to_be_focused()
    assert page.locator("#dust ellipse").count() > 5


@scenario("Labo : enfournement animé, minuteur, courbe et sortie du four")
def t_bake(page):
    goto_section(page, "#atelier")
    tap(page, page.locator("#bakeBtn"))
    expect(page.locator("#oven")).to_have_class(re.compile("baking"))
    expect(page.locator("#bakeBtn")).to_have_text("Arrêter")
    page.wait_for_timeout(1500)
    t = page.locator("#timerTxt").text_content()
    assert t != "00:00", t
    expect(page.locator("#toast")).to_contain_text("Pain sorti du four", timeout=8000)
    expect(page.locator("#oven")).to_have_class(re.compile("fresh"))
    expect(page.locator("#oven")).not_to_have_class(re.compile("baking"))
    expect(page.locator("#timerTxt")).to_have_text("22:00")
    assert len(page.locator("#coreLine").get_attribute("points").split()) == 61


@scenario("Fournées : glisser-déposer, mauvais four, créneau pris, silo trop bas")
def t_plan_drag(page):
    goto_section(page, "#fournees")
    drag_batch(page, "F-10", "sole1", 6)
    expect(cell(page, "sole1", 6).locator('.batch[data-id="F-10"]')).to_have_count(1)
    assert tray_count(page) == 6
    expect(page.locator("#stock-t80")).to_have_text("10 kg")
    expect(page.locator("#toast")).to_contain_text("enfournée")
    expect(page.locator("#kpiBatches")).to_have_text("4")
    expect(page.locator('.silo[data-id="t80"]')).to_have_class(re.compile("low"))
    drag_batch(page, "F-12", "sole2", 7)
    expect(page.locator("#toast")).to_contain_text("fours à sole cuisent les pains")
    expect(page.locator("#toast")).to_have_class(re.compile("bad"))
    drag_batch(page, "F-11", "sole1", 5)
    expect(page.locator("#toast")).to_contain_text("déjà pris")
    drag_batch(page, "F-14", "sole2", 6)
    expect(page.locator("#toast")).to_contain_text("Stock insuffisant")
    assert tray_count(page) == 6
    drag_batch(page, "F-12", "vent", 7)
    expect(cell(page, "vent", 7).locator(".batch")).to_have_count(1)
    expect(page.locator("#stock-beurre")).to_have_text("10 kg")


@scenario("Fournées : déplacement dans la grille, sélection au toucher, retrait")
def t_plan_tap(page):
    goto_section(page, "#fournees")
    drag_batch(page, "F-08", "sole1", 9)
    expect(cell(page, "sole1", 9).locator('.batch[data-id="F-08"]')).to_have_count(1)
    expect(page.locator("#toast")).to_contain_text("déplacée")
    expect(page.locator("#stock-t65")).to_have_text("92 kg")
    tap(page, page.locator('#tray .batch[data-id="F-15"]'))
    expect(page.locator('.batch[data-id="F-15"]')).to_have_class(re.compile("armed"))
    tap(page, cell(page, "vent", 6))
    expect(cell(page, "vent", 6).locator('.batch[data-id="F-15"]')).to_have_count(1)
    expect(page.locator("#stock-beurre")).to_have_text("12 kg")
    tap(page, cell(page, "vent", 6).locator(".batch"))
    expect(page.locator('#tray .batch[data-id="F-15"]')).to_have_count(1)
    expect(page.locator("#stock-beurre")).to_have_text("14 kg")
    expect(page.locator("#toast")).to_contain_text("stocks rendus")


@scenario("Fournées : placement au clavier")
def t_plan_keys(page):
    goto_section(page, "#fournees")
    page.locator('#tray .batch[data-id="F-13"]').focus()
    page.keyboard.press("Enter")
    expect(page.locator('.batch[data-id="F-13"]')).to_have_class(re.compile("armed"))
    expect(cell(page, "sole2", 8)).to_have_class(re.compile("target"))
    expect(cell(page, "vent", 8)).not_to_have_class(re.compile("target"))
    cell(page, "sole2", 8).focus()
    page.keyboard.press("Enter")
    expect(cell(page, "sole2", 8).locator('.batch[data-id="F-13"]')).to_have_count(1)
    expect(page.locator("#stock-t65")).to_have_text("80 kg")


@scenario("Vitrine : filtres, panier, quantités, stock épuisé refusé")
def t_shop(page):
    goto_section(page, "#vitrine")
    tap(page, page.locator('#chips .chip[data-cat="tunisiennes"]'))
    expect(page.locator("#products .prod")).to_have_count(3)
    expect(page.locator('#chips .chip[data-cat="tunisiennes"]')).to_have_attribute("aria-pressed", "true")
    tap(page, page.locator('#chips .chip[data-cat="all"]'))
    tap(page, page.locator('.add[data-id="trad"]'))
    tap(page, page.locator('.add[data-id="trad"]'))
    expect(page.locator('.prod[data-id="trad"] .stock')).to_have_text("Reste 38")
    expect(page.locator("#cartCount")).to_have_text("2")
    expect(page.locator("#cartTotal")).to_have_text("0,900 DT")
    tap(page, page.locator('.line[data-id="trad"] .plus'))
    expect(page.locator("#cartTotal")).to_have_text("1,350 DT")
    tap(page, page.locator('.line[data-id="trad"] .minus'))
    tap(page, page.locator('.line[data-id="trad"] .minus'))
    tap(page, page.locator('.line[data-id="trad"] .minus'))
    expect(page.locator(".line")).to_have_count(0)
    expect(page.locator("#cartEmpty")).to_be_visible()
    for _ in range(8):
        page.locator('.add[data-id="tarte"]').evaluate("e => e.click()")
    expect(page.locator('.prod[data-id="tarte"] .stock')).to_have_text("Épuisé")
    expect(page.locator('.add[data-id="tarte"]')).to_be_disabled()
    tap(page, page.locator('.line[data-id="tarte"] .plus'))
    expect(page.locator("#toast")).to_contain_text("Plus de tarte au citron")
    expect(page.locator("#cartTotal")).to_have_text("31,200 DT")


@scenario("Commande : panier vide, champs manquants et téléphone invalide refusés")
def t_order_err(page):
    goto_section(page, "#vitrine")
    page.locator("#cSubmit").evaluate("e => e.click()")
    expect(page.locator("#cErr")).to_have_text("Votre panier est vide.")
    page.locator('.add[data-id="crois"]').evaluate("e => e.click()")
    page.locator("#cSubmit").evaluate("e => e.click()")
    expect(page.locator("#cErr")).to_have_text("Nom et téléphone à compléter.")
    expect(page.locator("#cName")).to_have_class(re.compile("invalid"))
    page.locator("#cName").fill("Nour Haddad")
    page.locator("#cPhone").fill("98 12")
    page.locator("#cSubmit").evaluate("e => e.click()")
    expect(page.locator("#cErr")).to_contain_text("8 chiffres")
    expect(page.locator("#cName")).not_to_have_class(re.compile("invalid"))
    expect(page.locator("#modal")).to_be_hidden()


@scenario("Commande validée : créneau complet bloqué, modale, comptoir, stocks, ventes")
def t_order_ok(page):
    goto_section(page, "#vitrine")
    assert page.locator('#slot option[value="08:00"]').evaluate("o => o.disabled")
    expect(page.locator('#slot option[value="08:00"]')).to_contain_text("complet")
    page.wait_for_timeout(1000)
    ca = val(page, "#kpiCa")
    page.locator('.add[data-id="crois"]').evaluate("e => e.click()")
    page.locator('.add[data-id="crois"]').evaluate("e => e.click()")
    page.locator('.add[data-id="makr"]').evaluate("e => e.click()")
    page.select_option("#slot", "18:00")
    page.locator("#cName").fill("Nour Haddad")
    page.locator("#cPhone").fill("98 123 456")
    tap(page, page.locator("#cSubmit"))
    expect(page.locator("#modal")).to_be_visible()
    expect(page.locator("#mBody")).to_contain_text("LV-2047")
    expect(page.locator("#mBody")).to_contain_text("3,300 DT")
    expect(page.locator("#mClose")).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.locator("#mClose")).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.locator("#modal")).to_be_hidden()
    expect(page.locator('.order[data-id="LV-2047"]')).to_contain_text("Nour Haddad")
    expect(page.locator("#kpiOrders")).to_have_text("6")
    expect(page.locator('.prod[data-id="crois"] .stock')).to_have_text("Reste 28")
    expect(page.locator('#slot option[value="18:00"]')).to_contain_text("2 places")
    expect(page.locator("#cartCount")).to_have_text("0")
    expect(page.locator("#cName")).to_have_value("")
    page.wait_for_timeout(1000)
    assert abs(val(page, "#kpiCa") - ca - 3.3) < 0.06
    page.reload()
    expect(page.locator('.order[data-id="LV-2047"]')).to_have_count(1)
    expect(page.locator("#slot")).to_have_value("18:00")


@scenario("Comptoir : recherche, commande prête puis remise")
def t_counter(page):
    goto_section(page, "#comptoir")
    page.locator("#orderSearch").fill("Karim")
    expect(page.locator("#orders .order")).to_have_count(1)
    page.locator("#orderSearch").fill("zzz")
    expect(page.locator("#orders .order")).to_have_count(0)
    expect(page.locator("#ordersEmpty")).to_be_visible()
    page.locator("#orderSearch").fill("LV-2043")
    tap(page, page.locator('.order[data-id="LV-2043"] .act'))
    expect(page.locator('.order[data-id="LV-2043"] .st')).to_have_text("Prête")
    expect(page.locator("#toast")).to_contain_text("SMS envoyé à Salma")
    expect(page.locator("#kpiOrders")).to_have_text("5")
    tap(page, page.locator('.order[data-id="LV-2043"] .act'))
    expect(page.locator('.order[data-id="LV-2043"] .st')).to_have_text("Remise")
    expect(page.locator('.order[data-id="LV-2043"] .act')).to_have_count(0)
    expect(page.locator("#kpiOrders")).to_have_text("4")


@scenario("Chiffres : info-bulles (survol, toucher, clavier) et pic de ventes")
def t_charts(page):
    goto_section(page, "#chiffres")
    page.wait_for_timeout(900)
    expect(page.locator("#hourBars .bar.peak")).to_have_count(1)
    expect(page.locator("#hourBars .bar").nth(2)).to_have_class(re.compile("peak"))
    bar = page.locator("#hourBars .bar").nth(12)
    if is_mobile(page):
        bar.tap()
    else:
        bar.hover()
    expect(page.locator("#tip")).to_have_class(re.compile("show"))
    expect(page.locator("#tip")).to_contain_text("18:00")
    page.locator("#hourBars .bar").nth(0).focus()
    expect(page.locator("#tip")).to_contain_text("06:00")
    h2 = page.evaluate("document.querySelectorAll('#hourBars .bar i')[2].getBoundingClientRect().height")
    h9 = page.evaluate("document.querySelectorAll('#hourBars .bar i')[9].getBoundingClientRect().height")
    assert h2 > h9 > 0
    expect(page.locator("#topItem")).to_have_text("Baguette tradition")
    assert val(page, "#avgBasket") > 5


@scenario("Persistance et réinitialisation de la démo")
def t_persist(page):
    goto_section(page, "#atelier")
    tap(page, page.locator('#recipe button[data-r="complet"]'))
    set_range(page, "#ovenT", 220)
    goto_section(page, "#fournees")
    drag_batch(page, "F-16", "vent", 10)
    page.reload()
    expect(page.locator('#recipe button[data-r="complet"]')).to_have_attribute("aria-checked", "true")
    expect(page.locator("#ovenTOut")).to_have_text("220 °C")
    expect(cell(page, "vent", 10).locator('.batch[data-id="F-16"]')).to_have_count(1)
    goto_section(page, "#chiffres")
    tap(page, page.locator("#resetBtn"))
    page.wait_for_load_state("load")
    expect(page.locator('#recipe button[data-r="baguette"]')).to_have_attribute("aria-checked", "true")
    expect(page.locator("#tray .batch")).to_have_count(7)


@scenario("Accessibilité : lien d'évitement, libellés, boutons nommés, langue")
def t_a11y(page):
    expect(page.locator("html")).to_have_attribute("lang", "fr")
    if not is_mobile(page):
        page.keyboard.press("Tab")
        expect(page.locator(".skip")).to_be_focused()
    for el in page.locator("input, select").all():
        i = el.get_attribute("id")
        assert page.locator(f"label[for='{i}']").count() or el.evaluate("e => !!e.closest('label')"), i
    for b in page.locator("button").all():
        assert (b.inner_text().strip() or b.get_attribute("aria-label")), b.evaluate("e => e.outerHTML")
    expect(page.locator(".batch").first).to_have_attribute("role", "button")
    expect(page.locator("#recipe")).to_have_attribute("role", "radiogroup")
    expect(page.locator("#modal .modal-box")).to_have_attribute("aria-modal", "true")


# ---------------------------------------------------------------- Lancement
def run():
    results, t0 = [], time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for fmt, kw in FORMATS.items():
            for title, fn in SCENARIOS:
                ctx = browser.new_context(**kw, locale="fr-FR")
                page = ctx.new_page()
                errors = []
                page.on("console", lambda m: m.type == "error" and errors.append(m.text))
                page.on("pageerror", lambda e: errors.append(str(e)))
                ok, msg = True, ""
                try:
                    page.goto(URL)
                    page.wait_for_load_state("load")
                    fn(page)
                    assert not errors, f"erreurs console : {errors}"
                    sw = page.evaluate("document.documentElement.scrollWidth")
                    assert sw <= page.viewport_size["width"], f"débordement horizontal : {sw}px"
                except Exception as e:  # noqa: BLE001
                    ok, msg = False, ((str(e).splitlines() or [repr(e)])[0])[:300]
                results.append((fmt, title, ok, msg))
                print(("OK   " if ok else "ÉCHEC"), fmt, "-", title, ("" if ok else " -> " + msg))
                ctx.close()
        browser.close()
    dur = time.time() - t0
    passed = sum(r[2] for r in results)
    lines = [
        "# Résultats des tests — Levain", "",
        f"- Date : {datetime.now():%Y-%m-%d %H:%M}",
        "- Outil : Playwright (Chromium), fichier ouvert en local (`file://`)",
        "- Formats : desktop 1440×900 et mobile 390×844 (tactile activé)",
        "- Contrôles ajoutés à chaque test : aucune erreur console, aucun débordement horizontal",
        f"- **Résultat : {passed}/{len(results)} réussis** ({dur:.0f} s)", "",
        "| Format | Scénario | Résultat |", "|---|---|---|",
    ] + [f"| {f} | {t} | {'✅' if ok else '❌ ' + m} |" for f, t, ok, m in results]
    (ROOT / "tests" / "RESULTATS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\n{passed}/{len(results)} réussis en {dur:.0f} s")
    return passed == len(results)


if __name__ == "__main__":
    sys.exit(0 if run() else 1)
