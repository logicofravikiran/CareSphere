// Drives the main hospital workflows through the real UI and asserts the results.
const { chromium } = require('playwright');
const BASE = 'http://localhost:4173';
let pass = 0; const fail = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m); } else { fail.push(m); console.log('  ✗', m); } };
const tomorrow = () => { const d = new Date(Date.now() + 86400000 * 2); return d.toISOString().slice(0, 10); };

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const toast = async (re) => { try { await page.getByRole('status').filter({ hasText: re }).first().waitFor({ timeout: 4000 }); return true; } catch { try { await page.getByRole('alert').filter({ hasText: re }).first().waitFor({ timeout: 1000 }); return true; } catch { return false; } } };
  const pick = async (label, text) => { const box = page.getByRole('combobox', { name: new RegExp('^' + label + ' \\(required\\)') }); await box.click(); await box.fill(text); await page.getByRole('listbox').getByRole('option').filter({ hasText: text }).first().click(); };
  const go = async (p) => { await page.goto(BASE + p, { waitUntil: 'networkidle' }); };

  console.log('Theme & sidebar');
  await go('/');
  await page.getByRole('button', { name: /dark mode/i }).click();
  ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'dark mode toggles');
  await page.reload({ waitUntil: 'networkidle' });
  ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'theme persists after reload');
  await page.getByRole('button', { name: /dark|light mode/i }).first().click();
  await page.getByRole('button', { name: /collapse sidebar/i }).click();
  await page.waitForTimeout(400);
  ok((await page.locator('#app-sidebar').boundingBox()).width < 100, 'sidebar collapses to icons');
  await page.getByRole('button', { name: /expand sidebar/i }).click();

  console.log('Global search');
  await page.getByRole('combobox', { name: 'Search CareSphere' }).fill('Verma');
  ok(await page.getByRole('option').count() > 0, 'global search returns grouped results');
  await page.getByRole('option').first().click();
  ok(/\/patients\/\d+/.test(page.url()), 'selecting a result navigates to detail page');

  console.log('Workflow 1: register patient');
  await go('/patients/new');
  await page.getByLabel(/First name/).fill('Testy'); await page.getByLabel(/Last name/).fill('McTester');
  await page.getByLabel(/Date of birth/).fill('1990-05-17'); await page.getByLabel(/Gender/).selectOption('Female');
  await page.getByLabel(/^Phone/).fill('+91 90000 11111'); await page.getByLabel(/City/).fill('Pune'); await page.getByLabel(/Emergency contact/).fill('Sam McTester (Brother), +91 90000 22222');
  await page.getByRole('button', { name: 'Register patient' }).last().click();
  await page.waitForURL(/\/patients\/\d+$/);
  const pid = page.url().match(/patients\/(\d+)/)[1];
  ok(await page.getByRole('heading', { name: 'Testy McTester' }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'patient profile opens after registering');
  await go('/patients'); await page.getByRole('searchbox', { name: 'Search patients' }).fill('McTester');
  ok(await page.getByText('Testy McTester').first().isVisible(), 'patient appears in directory');
  await go('/'); ok(/43/.test(await page.locator('main').innerText()), 'dashboard patient count updated (42 → 43)');

  console.log('Validation: bad patient form');
  await go('/patients/new'); await page.getByRole('button', { name: 'Register patient' }).last().click();
  ok(await page.getByText('First name is required.').isVisible(), 'required-field errors shown inline');

  console.log('Workflow 2/3/4: book → complete → record → prescription');
  await go(`/appointments?action=book&patient=${pid}`);
  await pick('Doctor', 'Dr.');
  await page.getByRole('dialog').locator('input[type=date]').fill(tomorrow());
  await page.getByRole('radio', { name: '10:00 AM' }).click();
  await page.getByRole('dialog').getByLabel(/Reason for visit/).fill('Routine check');
  await page.getByRole('button', { name: 'Book appointment' }).last().click();
  ok(await toast(/Appointment booked/), 'appointment booked');
  // conflicting booking is rejected (slot disabled for the doctor)
  await go(`/appointments?action=book&patient=${pid}`);
  await pick('Doctor', 'Dr.'); await page.getByRole('dialog').locator('input[type=date]').fill(tomorrow());
  ok(await page.getByRole('radio', { name: '10:00 AM' }).isDisabled(), 'booked slot is disabled for same patient/doctor');
  await page.keyboard.press('Escape');
  // Appointment complete only today-or-past: use a seeded scheduled appt dated today via UI list
  await go('/appointments?when=today');
  const completeBtn = page.getByRole('button', { name: 'Mark completed' }).first();
  if (await completeBtn.count()) {
    await completeBtn.click(); ok(await toast(/marked as completed/), 'appointment marked completed');
    await page.getByRole('button', { name: 'Create record' }).click();
    await page.waitForURL(/medical-records\/new/);
    await page.getByLabel(/Diagnosis/).fill('Demo diagnosis'); await page.getByLabel(/Symptoms/).fill('Demo symptoms');
    await page.getByRole('button', { name: 'Create record' }).last().click();
    await page.waitForURL(/medical-records\/\d+$/);
    ok(await page.getByRole('heading', { name: 'Demo diagnosis' }).isVisible(), 'medical record created and linked to appointment');
    await page.getByRole('link', { name: 'Create prescription' }).click();
    await page.getByLabel(/Medicine name/).fill('Demoxin'); await page.getByLabel(/^Dosage/).fill('1 tablet'); await page.getByLabel(/^Frequency/).fill('Twice daily');
    await page.getByLabel(/Duration/).fill('5'); await page.getByLabel(/Quantity/).fill('10');
    await page.getByRole('button', { name: 'Add medicine' }).click();
    await page.getByLabel(/Medicine name/).nth(1).fill('Placebex'); await page.getByLabel(/^Dosage/).nth(1).fill('5 ml'); await page.getByLabel(/^Frequency/).nth(1).fill('Once daily');
    await page.getByLabel(/Duration/).nth(1).fill('7'); await page.getByLabel(/Quantity/).nth(1).fill('1');
    await page.getByRole('button', { name: 'Create prescription' }).last().click();
    await page.waitForURL(/prescriptions\/\d+$/);
    ok(await page.getByText('Placebex').isVisible() && await page.getByText('Demoxin').isVisible(), 'prescription with multiple medicines created');
  } else console.log('  (no scheduled appointment today to complete; skipped)');

  console.log('Workflow 5/7/6: admit → transfer → discharge');
  await go(`/admissions/new?patient=${pid}`);
  await pick('Admitting doctor', 'Dr.');
  await page.getByLabel(/Admission reason/).fill('Observation');
  ok(await page.getByRole('radio', { name: /Maintenance/ }).first().isDisabled(), 'maintenance room cannot be selected');
  ok(await page.getByRole('radio', { name: /Occupied/ }).first().isDisabled(), 'occupied room cannot be selected');
  const avail = page.getByRole('radio', { name: /Available/ }).first();
  const roomName = (await avail.innerText()).match(/Room (\S+)/)[1];
  await avail.click(); await page.getByRole('button', { name: 'Admit patient' }).last().click();
  await page.waitForURL(/admissions\/\d+$/);
  ok(await page.getByText(`Room ${roomName}`).first().isVisible(), `admitted to room ${roomName}`);
  await go('/rooms'); await page.getByRole('searchbox').fill('McTester');
  ok(await page.getByText('Occupied').first().isVisible(), 'room shows occupied');
  await go(`/patients/${pid}?tab=admissions`); await page.getByRole('link', { name: /Observation/ }).first().click();
  await page.getByRole('button', { name: 'Transfer' }).click();
  const newRoom = page.getByRole('combobox', { name: /^New room/ }); await newRoom.click();
  const opt = page.getByRole('listbox').getByRole('option').filter({ hasNotText: /Occupied|Maintenance/ }).first(); const newLabel = (await opt.innerText()).split('\n')[0]; await opt.click();
  await page.getByRole('button', { name: 'Transfer patient' }).last().click();
  ok(await toast(/Transferred to/), `transfer to ${newLabel}`);
  await go(`/patients/${pid}?tab=admissions`);
  ok((await page.getByText('Transferred').count()) > 0 && (await page.getByText('Admitted').count()) > 0, 'old admission TRANSFERRED, new ADMITTED');
  await go('/admissions'); await page.getByRole('searchbox').or(page.getByPlaceholder(/Search/)).first().fill('Testy');
  await page.getByRole('button', { name: 'Discharge patient' }).first().click();
  await page.getByRole('button', { name: 'Discharge patient' }).last().click();
  ok(await toast(/was discharged/), 'patient discharged');
  await page.getByRole('button', { name: 'Create bill' }).click();
  await page.waitForURL(/billing\/new/);

  console.log('Workflow 8/9: bill → partial payment → overpayment → full');
  await page.getByLabel(/Total amount/).fill('1000');
  await page.getByRole('button', { name: 'Create bill' }).last().click();
  await page.waitForURL(/billing\/\d+$/);
  const billUrl = page.url();
  await page.getByRole('button', { name: 'Record payment' }).click();
  await page.getByLabel(/Amount/).fill('400'); await page.getByRole('button', { name: 'Record payment' }).last().click();
  ok(await toast(/recorded via/), 'partial payment recorded');
  const txt = await page.locator('main').innerText();
  ok(/Part paid/i.test(txt) && /600\.00/.test(txt), 'bill is PART_PAID with ₹600 outstanding');
  await page.getByRole('button', { name: 'Record payment' }).first().click();
  await page.getByLabel(/Amount/).fill('700'); await page.getByRole('button', { name: 'Record payment' }).last().click();
  ok(await page.getByText(/exceeds the outstanding balance/).isVisible(), 'overpayment rejected with clear message');
  await page.getByLabel(/Amount/).fill('-5'); await page.getByRole('button', { name: 'Record payment' }).last().click();
  ok(await page.getByText(/greater than zero|at least|must be/i).first().isVisible(), 'non-positive payment rejected');
  await page.getByLabel(/Amount/).fill('600'); await page.getByRole('button', { name: 'Record payment' }).last().click();
  await page.waitForTimeout(500);
  ok(/Paid/.test(await page.locator('main').innerText()) && !(await page.getByRole('button', { name: 'Record payment' }).count()), 'bill becomes PAID; no more payments allowed');
  await go(`/patients/${pid}?tab=timeline`);
  const tl = await page.locator('main').innerText();
  ok(/Patient registered/.test(tl) && /Discharged/.test(tl) && /Room transfer/.test(tl) && /Payment received/.test(tl) && /Bill issued/.test(tl), 'timeline shows registration, transfer, discharge, bill and payment');

  console.log('Print layout');
  await go(billUrl.replace(BASE, ''));
  await page.emulateMedia({ media: 'print' });
  ok(!(await page.locator('#app-sidebar').isVisible()) , 'sidebar hidden when printing');
  ok(await page.locator('.print-area').isVisible(), 'invoice visible when printing');
  await page.emulateMedia({ media: 'screen' });

  console.log('Reset demo data');
  await go('/settings');
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await page.getByRole('button', { name: 'Reset everything' }).click();
  ok(await toast(/Demo data restored/), 'reset restores seed');
  await go('/patients'); ok(!(await page.getByText('McTester').count()), 'created records gone after reset');

  console.log(`\n${pass} passed, ${fail.length} failed; page errors: ${errs.length}`);
  fail.forEach((f) => console.log('FAILED:', f)); errs.forEach((e) => console.log('PAGEERROR:', e));
  await browser.close();
})().catch((e) => { console.error('SCRIPT ERROR', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
