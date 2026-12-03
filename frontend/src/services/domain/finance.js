// Billing and payments. Money maths always goes through utils/selectors (single source of truth).
import { repos, snapshot } from '../repositories';
import { checker, reject, isBlank } from '../../utils/validators';
import { BILL_STATUS, PAYMENT_METHODS } from '../../utils/constants';
import { buildLookup, deriveBillStatus } from '../../utils/selectors';
import { parseDate, toLocalISO, toDateStr, todayStr, round2, money, idLabel } from '../../utils/format';

const trim = (v) => (v == null ? '' : String(v).trim());
const SKEW_MS = 5 * 60 * 1000;

export const bills = {
  async save(input, id = null) {
    const db = await snapshot();
    const L = buildLookup(db);
    const c = checker();
    const existing = id != null ? db.bills.find((b) => b.bill_id === id) : null;
    if (id != null && !existing) reject('Bill not found.');
    const info = existing ? L.billInfo(existing) : null;
    if (existing && info.status === BILL_STATUS.VOID) reject('A voided bill cannot be edited.');
    const locked = !!info && info.payments.length > 0; // once payments exist only the due date may change

    const patient_id = locked ? existing.patient_id : Number(input.patient_id);
    const admission_id = locked ? existing.admission_id : (isBlank(input.admission_id) ? null : Number(input.admission_id));
    if (isBlank(patient_id) || Number.isNaN(patient_id)) c.fail('patient_id', 'Select a patient.');
    else if (!L.patient.has(patient_id)) c.fail('patient_id', 'This patient does not exist.');
    if (admission_id != null) {
      const adm = L.admission.get(admission_id);
      if (!adm) c.fail('admission_id', 'This admission does not exist.');
      else if (adm.patient_id !== patient_id) c.fail('admission_id', 'This admission belongs to a different patient.');
    }
    c.required('issued_at', input.issued_at, 'Issue date').date('issued_at', input.issued_at, 'Issue date');
    c.required('due_at', input.due_at, 'Due date').date('due_at', input.due_at, 'Due date');
    if (!c.errors.issued_at && input.issued_at > todayStr()) c.fail('issued_at', 'Issue date cannot be in the future.');
    if (!c.errors.issued_at && !c.errors.due_at && input.due_at < input.issued_at) c.fail('due_at', 'Due date cannot be before the issue date.');
    const total = locked ? existing.total_amount : input.total_amount;
    c.required('total_amount', total, 'Total amount');
    if (!isBlank(total)) c.number('total_amount', total, 'Total amount', { min: 0.01, max: 100000000 });
    c.throwIfInvalid();

    if (id == null) {
      return repos.bills.create({
        patient_id, admission_id, issued_at: `${input.issued_at}T${toLocalISO(new Date()).slice(11)}`, due_at: input.due_at,
        total_amount: round2(total), bill_status: BILL_STATUS.OPEN,
      });
    }
    const patch = { due_at: input.due_at };
    if (!locked) Object.assign(patch, { patient_id, admission_id, total_amount: round2(total), issued_at: existing.issued_at.slice(0, 10) === input.issued_at ? existing.issued_at : `${input.issued_at}T00:00:00` });
    return repos.bills.update(id, patch);
  },

  async void(id) {
    const db = await snapshot();
    const L = buildLookup(db);
    const bill = L.bill.get(id);
    if (!bill) reject('Bill not found.');
    const info = L.billInfo(bill);
    if (info.status === BILL_STATUS.VOID) reject('This bill is already void.');
    if (info.payments.length) reject(`${idLabel('bills', id)} already has ${money(info.paid)} in payments and cannot be voided.`);
    return repos.bills.update(id, { bill_status: BILL_STATUS.VOID });
  },

  /** Re-align stored statuses with what the payments prove. Returns how many bills changed. */
  async reconcileStatuses() {
    const db = await snapshot();
    const L = buildLookup(db);
    let n = 0;
    for (const b of db.bills) {
      const info = L.billInfo(b);
      if (info.mismatch) { await repos.bills.update(b.bill_id, { bill_status: info.status }); n++; }
    }
    return n;
  },
};

export const payments = {
  async record(input) {
    const db = await snapshot();
    const L = buildLookup(db);
    const c = checker();
    const bill = L.bill.get(Number(input.bill_id));
    let info = null;
    if (isBlank(input.bill_id)) c.fail('bill_id', 'Select the bill being paid.');
    else if (!bill) c.fail('bill_id', 'This bill does not exist.');
    else {
      info = L.billInfo(bill);
      if (info.status === BILL_STATUS.VOID) c.fail('bill_id', 'This bill is void and cannot receive payments.');
      else if (info.status === BILL_STATUS.PAID || info.outstanding <= 0) c.fail('bill_id', 'This bill is already fully paid.');
    }
    c.required('amount', input.amount, 'Amount');
    if (!isBlank(input.amount)) {
      if (!Number.isFinite(Number(input.amount))) c.fail('amount', 'Amount must be a number.');
      else if (Number(input.amount) <= 0) c.fail('amount', 'Amount must be greater than zero.');
      else if (round2(input.amount) !== Number(input.amount) && Math.abs(Number(input.amount) * 100 - Math.round(Number(input.amount) * 100)) > 1e-6) c.fail('amount', 'Use at most two decimal places.');
      else if (info && !c.errors.bill_id && round2(input.amount) > info.outstanding) c.fail('amount', `Payment exceeds the outstanding balance of ${money(info.outstanding)}.`);
    }
    c.oneOf('payment_method', input.payment_method, PAYMENT_METHODS, 'Payment method');
    const when = parseDate(input.paid_at || new Date());
    if (!when) c.fail('paid_at', 'Enter a valid payment date and time.');
    else if (when.getTime() > Date.now() + SKEW_MS) c.fail('paid_at', 'Payment date cannot be in the future.');
    else if (bill && toDateStr(when) < String(bill.issued_at).slice(0, 10)) c.fail('paid_at', 'Payment cannot be dated before the bill was issued.');
    c.throwIfInvalid();

    const payment = await repos.payments.create({ bill_id: bill.bill_id, paid_at: toLocalISO(when), amount: round2(input.amount), payment_method: input.payment_method });
    // Keep the stored status honest: derive it from the payments that now exist.
    const paid = round2(info.paid + round2(input.amount));
    await repos.bills.update(bill.bill_id, { bill_status: deriveBillStatus(bill, paid) });
    return payment;
  },
};

