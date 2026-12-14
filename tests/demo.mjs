import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve("dist");
const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".html": "text/html",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith("/demo/")) throw Error();
    const file = resolve(root, url.pathname.slice(6) || "index.html");
    if (!file.startsWith(root + sep)) throw Error();
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = "http://127.0.0.1:" + server.address().port + "/demo/";
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.HAVEN_BROWSER || "chrome",
    args: ["--no-proxy-server"],
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await mkdir(".qa", { recursive: true });
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1440, 390, 920, 768, 320, 1920, 761, 760]) {
    await p.setViewportSize({ width, height: width === 1440 ? 900 : 850 });
    await p.goto(base);
    await p.waitForSelector("h1");
    await p.evaluate(() => document.fonts.ready);
    for (let i = 0; i < 3; i++) {
      await p.locator(".art img").evaluate((el) => el.decode());
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (width === 1440 || width === 390)
        await p.screenshot({
          path: ".qa/home" + width + i + ".jpg",
          quality: 80,
        });
      await p.getByLabel("Siguiente").click();
    }
    assert.equal(await p.locator("#recepcion button:disabled").count(), 0);
    await p.locator(".row button").nth(1).click();
    assert(await p.locator(".row p").isVisible());
    await p.getByRole("button", { name: "Martes" }).click();
    assert(
      (await p.locator(".sessions a").nth(2).getAttribute("href")).includes(
        "FIGHT-DO",
      ),
    );
    assert.equal(await p.locator(".films a").count(), 3);
    if (width === 1440 || width === 390) {
      await p.locator(".films img").evaluateAll((images) =>
        Promise.all(
          images.map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        ),
      );
      await p
        .locator(".films")
        .screenshot({ path: ".qa/videos" + width + ".jpg" });
      await p
        .locator("#horarios")
        .screenshot({ path: ".qa/classes" + width + ".jpg" });
      await p
        .locator("footer")
        .screenshot({ path: ".qa/footer" + width + ".jpg" });
    }
    if (width <= 760) await p.locator(".toggle").click();
    await p.locator('nav a[href="#ubicacion"]').click();
    assert(p.url().endsWith("#ubicacion"));
    await p.locator('.bottom a[href="#inicio"]').click();
    assert(p.url().endsWith("#inicio"));
  }
  await p.clock.setFixedTime(new Date("2026-12-14T19:00:00Z"));
  const button = (name) => p.getByRole("button", { name, exact: true });
  const close = () => button("Cerrar").click();
  const screenshot = async (name) =>
    p.screenshot({ path: ".qa/" + name + ".jpg", quality: 80 });
  await p.locator(".desk").click();
  await p.waitForSelector(".directory");
  await p.evaluate(() => {
    const key = "haven.recepcion.v1";
    const members = JSON.parse(localStorage.getItem(key));
    members[0].ci = "DEMO-1001";
    localStorage.setItem(key, JSON.stringify(members));
  });
  await p.reload();
  await p.getByText("CI 7348261", { exact: true }).waitFor();
  assert(!/QR/.test(await p.locator(".directory").innerText()));
  for (const width of [320, 390, 768, 850, 1366]) {
    await p.setViewportSize({ width, height: 850 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 390 || width === 1366) await screenshot("panel" + width);
  }
  await button("Nuevo cliente").click();
  await p.locator("[name=name]").fill("Lucía Morales");
  await p.locator("[name=ci]").fill("DEMO1001");
  await button("Registrar cliente").click();
  await p.getByRole("alert").filter({ hasText: "solo números" }).waitFor();
  await p.locator("[name=ci]").fill("7348261");
  await button("Registrar cliente").click();
  await p.getByRole("alert").filter({ hasText: "ya pertenece" }).waitFor();
  await p.locator("[name=ci]").fill("8734926");
  await p.locator("[name=complement]").fill("1k");
  await p.locator("[type=date]").fill("2026-12-09");
  await button("QR").click();
  await button("Registrar cliente").click();
  await p.locator(".pass").waitFor();
  await p.getByRole("dialog").getByText("CI 8734926-1K").waitFor();
  await p.getByText(/Pago de la membresía.*QR/).waitFor();
  assert.match(await p.locator(".validity").innerText(), /9.*2027/);
  await screenshot("ficha");
  const download = p.waitForEvent("download");
  await button("Guardar tarjeta").click();
  await (await download).saveAs(".qa/card.png");
  await close();
  await p.locator('a[href="#ingresos"]').click();
  await p.getByText("Control de asistencia").waitFor();
  for (let i = 0; i < 2; i++) {
    await button("Escanear QR").click();
    await p.locator("input[type=file]").setInputFiles(".qa/card.png");
    await p
      .getByRole("status")
      .filter({ hasText: i ? "Ya ingresó" : "Visita 1" })
      .waitFor();
  }
  assert.equal(await p.locator(".used").count(), 1);
  await close();
  await p.reload();
  await p.getByRole("searchbox").fill("8734926");
  await p.locator(".done").waitFor();
  await p.locator(".identity").click();
  assert.equal(await p.locator(".visit").count(), 1);
  await close();
  await p.getByRole("searchbox").fill("6453819");
  await button("Renovar").click();
  await p.locator(".renewInfo").getByText("Gabriel Flores").waitFor();
  assert.equal(await button("QR").getAttribute("aria-pressed"), "true");
  assert.equal(await p.locator(".enroll select").inputValue(), "0");
  await close();
  await p.getByRole("searchbox").press("Enter");
  const originalQR = await p
    .locator(".pass canvas")
    .evaluate((c) => c.toDataURL());
  const previousVisits = await p.locator(".visit").count();
  await button("Renovar plan").click();
  await p.locator(".enroll select").selectOption("2");
  await button("Efectivo").click();
  assert.equal(await p.getByRole("spinbutton").inputValue(), "299");
  await p.getByRole("spinbutton").fill("275");
  await screenshot("renovar");
  await button("Confirmar renovación").click();
  await p
    .locator(".pass")
    .getByText(/Tarjeta Flex/)
    .waitFor();
  assert.equal(
    await p.locator(".pass canvas").evaluate((c) => c.toDataURL()),
    originalQR,
  );
  assert.equal(await p.locator(".visit").count(), previousVisits);
  assert.match(
    await p.locator("details").first().innerText(),
    /275 · Efectivo/,
  );
  assert.match(await p.locator("details").last().textContent(), /189 · QR/);
  assert.equal(await p.locator(".used").count(), 0);
  await button("Marcar ingreso").click();
  await button("Deshacer").click();
  assert.equal(await p.locator(".used").count(), 0);
  await close();
  await p.getByRole("searchbox").fill("6453819");
  await p.getByRole("searchbox").press("Enter");
  await p.locator(".done").first().waitFor();
  await p.getByLabel("Consultar ingresos por fecha").fill("2026-12-13");
  assert((await p.locator(".recent button").count()) > 0);
  await button("Hoy").click();
  await screenshot("asistencia");
  await button("Escanear QR").click();
  const encoded = (await readFile(".qa/card.png")).toString("base64");
  await p.evaluate(async (png) => {
    const img = new Image();
    img.src = "data:image/png;base64," + png;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(10);
      const timer = setInterval(() => {
        if (!stream.active) clearInterval(timer);
        else canvas.getContext("2d").drawImage(img, 0, 0);
      }, 100);
      return stream;
    };
  }, encoded);
  await button("Activar cámara").click();
  await p.getByRole("status").filter({ hasText: "Ya ingresó" }).waitFor();
  await button("Detener cámara").click();
  await close();
  await p.getByLabel("Estado").selectOption("Hoy");
  await p.getByLabel("Ordenar").selectOption("Nombre A–Z");
  assert.equal(await p.locator(".record .mark").count(), 0);
  await p.locator(".mast a").last().click();
  await p.locator("#inicio").waitFor();
  await p.locator(".shortcuts button").last().click();
  await p.locator(".lesson").first().waitFor();
  for (const width of [320, 390, 768, 920, 1366]) {
    await p.setViewportSize({ width, height: 855 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "clases " + width,
    );
    if ([390, 1366].includes(width)) await screenshot("clases" + width);
  }
  await button("Nueva clase").click();
  const field = (name) => p.locator('dialog [name="' + name + '"]');
  await field("name").fill("Yoga restaurativo");
  await field("coach").fill("Ivana");
  await field("room").fill("Sala de aeróbicos");
  await field("limit").fill("1");
  await field("start").fill("09:30");
  await button("Crear clase").click();
  await p.getByRole("alert").filter({ hasText: "sala" }).waitFor();
  await field("room").fill("Sala 2");
  await field("coach").fill("Ana Suárez");
  await button("Crear clase").click();
  await p.getByRole("alert").filter({ hasText: "instructor" }).waitFor();
  await field("coach").fill("Ivana");
  await field("start").fill("16:00");
  await field("weeks").selectOption("2");
  await button("Crear clase").click();
  const find = p.getByLabel("Buscar para reservar");
  await find.fill("7163025");
  await p.getByText("Sin vigencia en esa fecha").waitFor();
  await find.fill("7348261");
  await button("Reservar").click();
  await find.fill("7348261");
  await p.getByText(/Sin coincidencias nuevas/).waitFor();
  await find.fill("8914502");
  await button("A espera").click();
  await screenshot("reservas");
  await button("Retirar a Valeria Rojas").click();
  await button("Confirmar").click();
  await p.getByText(/pasó de espera/).waitFor();
  await button("Editar").click();
  await field("limit").fill("2");
  await field("coach").fill("Ivana Soto");
  await button("Guardar cambios").click();
  await find.fill("7348261");
  await button("Reservar").click();
  await button("Editar").click();
  await field("limit").fill("1");
  await button("Guardar cambios").click();
  await p.getByRole("alert").filter({ hasText: "Ya hay 2" }).waitFor();
  await button("Volver").click();
  await button("Asistió").first().click();
  await button("Cerrar asistencia").click();
  await button("Confirmar").click();
  await close();
  await p.reload();
  await p
    .locator(".lesson")
    .filter({ hasText: "1/2 presentes" })
    .first()
    .waitFor();
  await button("Resultados").click();
  const rank = p.locator(".ranking").filter({ hasText: "Yoga restaurativo" });
  assert.match(await rank.innerText(), /50%/);
  await p.getByLabel("Período de resultados").selectOption("3");
  await p.getByLabel("Comparar por").selectOption("coach");
  await p.locator(".ranking").filter({ hasText: "Ivana Soto" }).waitFor();
  await p.getByLabel("Comparar por").selectOption("start");
  await p.locator(".ranking").filter({ hasText: "16:00" }).waitFor();
  await p.getByLabel("Comparar por").selectOption("name");
  await screenshot("resultados");
  await button("Cronograma").click();
  await button("Semana siguiente").click();
  await p.locator(".lesson").filter({ hasText: "Yoga restaurativo" }).click();
  await button("Cancelar clase").click();
  await button("Confirmar").click();
  await close();
  await p.locator(".mast a").last().click();
  await button("Lunes").click();
  await p.locator(".sessions").getByText("Yoga restaurativo").waitFor();
  await button("Próxima semana").click();
  assert.equal(
    await p.locator(".sessions").getByText("Yoga restaurativo").count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log("OK");
} finally {
  await browser?.close();
  server.close();
}
