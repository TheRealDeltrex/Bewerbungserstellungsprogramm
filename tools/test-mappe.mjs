// Nur in einer isolierten Testkopie nach npm run build starten.
// Der Test legt Beispieldaten an und lässt sie zur Sichtprüfung liegen.
import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";

assert(!existsSync("data/profil.json") && !existsSync("data/bewerbungen.sqlite"),
  "Nur in frischer Testkopie ohne Profildaten ausführen.");
const portwahl = createServer().listen(0, "127.0.0.1");
await once(portwahl, "listening");
const port = portwahl.address().port;
await new Promise(resolve => portwahl.close(resolve));
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start",
  "-H", "127.0.0.1", "-p", String(port)], { stdio: "inherit" });
let browser;
try {
  browser = await chromium.launch();
  const p = await browser.newPage({ baseURL: base, viewport: { width: 1450, height: 980 } });
  p.setDefaultTimeout(7500);
  p.on("pageerror", e => console.error(e.message));
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) throw Error("Testserver beendet");
    if (await fetch(base).then(r => r.ok).catch(() => false)) break;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  const go = path => p.goto(path, { waitUntil: "networkidle" });
  async function submit(button) {
    const response = p.waitForResponse(r => r.request().method() === "POST");
    await button.click();
    assert((await response).status() < 400);
    await p.waitForLoadState("networkidle");
  }
  await go("/");
  await submit(p.getByText("Neue Bewerbung", { exact:true }));
  await p.waitForURL("**/bewerbung/*");
  const url = new URL(p.url()).pathname;
  const id = url.split("/").pop();
  const field = name => p.locator('[name="'+name+'"]');
  const save = area => submit(p.locator('form:has(input[name=bereich][value='+area+']) button[type=submit]').first());
  await field("firma").fill("Testwerk");
  await field("position").fill("Entwicklung");
  await save("deckblatt");
  await go(url+"?seite=anschreiben");
  await field("ohneAnredeKomma").check();
  await field("anschreiben").fill("Meine Arbeitsprobe.\n\n\nGerne stelle ich das Projekt vor.");
  await save("anschreiben");
  await go("/profil?seite=lebenslauf");
  const neu = p.locator("form.neuer-abschnitt");
  await neu.locator("select").selectOption("projekte");
  await submit(neu.locator("button"));
  const projekt = p.locator("details.eintrag[open] form:has(textarea[name=notiz])").last();
  await projekt.locator("[name=titel]").fill("Testprojekt");
  await submit(projekt.getByText("Eintrag speichern"));
  await go("/mappe/"+id);
  await p.waitForSelector("html[data-blattsatz=fertig]");
  assert.equal(await p.locator(".sheet").filter({hasText:"Testprojekt"}).count(),0);
  assert.equal(await p.locator(".abschluss").count(),1);
  assert.match(await p.locator(".brief").innerText(), /Sehr geehrte Damen und Herren\s+Meine Arbeitsprobe/);
  const voll = await p.request.get("/api/export/"+id);
  assert.equal(voll.status(),200,voll.ok() ? "" : await voll.text());
  await go(url+"?seite=lebenslauf");
  const auswahl = p.getByRole("checkbox",{name:/Testprojekt/});
  assert.equal(await auswahl.isChecked(),false);
  await auswahl.check();
  await save("lebenslauf");
  await go(url+"?seite=mappe");
  for (const name of ["deckblatt","abschluss","geburt","links"]) await field(name).uncheck();
  await field("abstand").selectOption("luftig");
  await save("mappe");
  await go("/mappe/"+id);
  await p.waitForSelector("html[data-blattsatz=fertig]");
  assert.equal(await p.locator(".abschluss,.cover").count(),0);
  assert.equal(await p.locator(".lebenslauf[data-abstand=luftig]").count()>0,true);
  const text = await p.locator("body").innerText();
  assert.match(text,/Testprojekt/);
  assert.doesNotMatch(text,/Geboren|linkedin\.com/);
  for (const font of ["calibri","garamond","times-new-roman","ibm-plex-sans","inter"]) {
    await go(url);
    await field("schrift").selectOption(font);
    await save("deckblatt");
    await go(url);
    assert.equal(await field("schrift").inputValue(),font);
    const pdf = await p.request.get("/api/export/"+id);
    assert.equal(pdf.status(),200,pdf.ok() ? "" : await pdf.text());
    assert.match(pdf.headers()["content-disposition"],/Bewerbungsmappe/);
    assert.equal((await pdf.body()).subarray(0,4).toString(),"%PDF");
    console.log("PDF OK",font);
  }
  await go(url+"?seite=mappe");
  await field("abstand").selectOption("kompakt");
  await save("mappe");
  await go("/mappe/"+id);
  await p.waitForSelector(".lebenslauf[data-abstand=kompakt]");
  assert.equal((await p.request.get("/api/export/"+id+"?abschnitte=ungueltig")).status(),400);
  await go("/");
  await submit(p.getByText("Gestaltung übernehmen",{exact:true}).first());
  await p.waitForURL("**/bewerbung/*");
  assert.notEqual(new URL(p.url()).pathname,url);
  assert.equal(await field("firma").inputValue(),"");
  assert.equal(await field("position").inputValue(),"");
  assert.equal(await field("schrift").inputValue(),"inter");
  await go(new URL(p.url()).pathname+"?seite=lebenslauf");
  assert.equal(await auswahl.isChecked(),false);
  console.log("OK – Auswahl, Layout und Gestaltung");
} finally {
  await browser?.close();
  server.kill();
}
