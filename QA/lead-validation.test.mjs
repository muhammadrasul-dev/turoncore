// Run with Node 22.18+ using node --test QA/lead-validation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidLead, normalizeLead } from '../src/lib/lead.ts';

for (const source of ['contact', 'modal']) {
  const valid = { source, name: 'QA', phone: '+998 901234567', interest: 'Mobile app', message: 'QA' };
  const accepts = fields => isValidLead(normalizeLead({ ...valid, ...fields }));

  test(source + ' accepts complete local and international phone numbers', () => {
    for (const phone of ['901234567', '+998901234567', '+998 901234567']) {
      assert.equal(accepts({ phone }), true, phone);
    }
  });

  test(source + ' rejects incomplete or malformed phone numbers', () => {
    for (const phone of ['', '1', '12345678', '1234567890', '+998 1', '+998 1234567890', 'abcdefghi']) {
      assert.equal(accepts({ phone }), false, phone);
    }
  });

  test(source + ' rejects blank names', () => {
    assert.equal(accepts({ name: '   ' }), false);
  });
}
