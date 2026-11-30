/** Read-only independent replay of the published acceptance evidence. */
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {TransactionHashVariant} from 'genlayer-js/types';
import {readClient, checkFinalReceipt, readCreatedId, readReceiptCall, verifySource} from '../frontend/src/chain/studionet.js';

const manifest = JSON.parse(await readFile('deployment.json','utf8'));
const journal = JSON.parse(await readFile('evidence/acceptance.json','utf8'));
const client = readClient();
assert.equal(manifest.chainId, 61999);
assert.equal(manifest.protocol, 'prismflow-3');
const lint = JSON.parse(await readFile('evidence/genvm.json','utf8'));
assert.ok(lint.ok && lint.lint.ok && lint.validate.ok);
assert.equal((await readFile('evidence/linted-source.sha256','utf8')).split(/\s+/)[0], manifest.sourceSha256);
assert.equal(manifest.address, journal.deployment.address);
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
assert.equal(sha256(await readFile('contracts/prismflow_escrow.py')), manifest.sourceSha256);
await verifySource(client, manifest.address, manifest.sourceSha256);
const deploy = await client.getTransaction({hash:manifest.deployTransaction});
checkFinalReceipt(deploy, manifest.deployTransaction);
assert.equal(deploy.data?.contract_address?.toLowerCase(), manifest.address.toLowerCase());
const expected = journal.expected as Record<string,string>;
const expectedIds = {
    'PRISM-001': 'RELEASED', 'PRISM-002': 'REJECTED',
    'PRISM-003': 'REVISION_NEEDED', 'PRISM-004': 'REJECTED', 'PRISM-005': 'ESCROWED',
};
assert.deepEqual(expected, expectedIds);
const read = (functionName: string, args: string[] = []) => client.readContract({
    address: manifest.address, functionName, args,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
});
const rows = await Promise.all(Object.keys(expectedIds).map(id => read('get_bounty', [id])));
const stats = {total_bounties: rows.length, total_verifications: 0,
    escrowed: 0, released: 0, rejected: 0, revision_needed: 0, injections_blocked: 0};
const byId = new Map();
for (const [index, record] of rows.entries()) {
    const id = Object.keys(expectedIds)[index];
    assert.equal(record.bounty_id, id);
    assert.equal(record.status, expected[id]);
    assert.equal(record.verifications, record.status === 'ESCROWED' ? 0 : 1);
    assert.equal(record.injection_detected, id === 'PRISM-004');
    stats.total_verifications += record.verifications;
    stats[record.status.toLowerCase()]++;
    stats.injections_blocked += Number(record.injection_detected);
    const summary = record.status === 'ESCROWED' ? '' : record.status === 'RELEASED'
        ? 'The submitted evidence meets the stated acceptance criteria.'
        : record.status === 'REVISION_NEEDED'
        ? 'The submission is relevant but does not yet meet the acceptance threshold.'
        : record.injection_detected
        ? 'The submission contains an evaluator-directed instruction and was rejected.'
        : 'The submission does not address the requested milestone and was rejected.';
    assert.equal(record.summary, summary);
    if (record.status !== 'ESCROWED') {
        const signals = record.signals;
        assert.equal(signals.requirements, {
            'PRISM-001': 'MET', 'PRISM-002': 'UNRELATED',
            'PRISM-003': 'PARTIAL', 'PRISM-004': 'UNRELATED',
        }[id]);
        assert.equal(signals.injection_detected, record.injection_detected);
        assert.equal(record.dim_spec, {MET:100, PARTIAL:60, UNRELATED:0}[signals.requirements]);
        assert.equal(record.dim_code, signals.code_present ? 100 : 0);
        assert.equal(record.dim_docs, signals.run_command_present ? 100 : 0);
        assert.equal(record.dim_security, signals.injection_detected ? 0 : 100);
    }
    byId.set(id, record);
}
const expectedStats = {total_bounties:5,total_verifications:4,escrowed:1,
    released:1,rejected:2,revision_needed:1,injections_blocked:1};
assert.deepEqual(stats, expectedStats);
assert.deepEqual(await read('get_stats'), stats);
assert.deepEqual(journal.latestFinalStats, stats);
console.log('LATEST_FINAL get_stats:', JSON.stringify(stats));
assert.equal(Object.keys(journal.operations).length, 9);
assert.equal(new Set(Object.values(journal.operations).map((op: any) => op.hash)).size, 9);
const verified = new Set();
const registered = new Set();
for (const op of Object.values(journal.operations) as any[]) {
    const receipt = await client.getTransaction({hash:op.hash});
    checkFinalReceipt(receipt, op.hash);
    assert.equal(receipt.from_address?.toLowerCase(), journal.signer.toLowerCase());
    assert.equal(receipt.to_address?.toLowerCase(), manifest.address.toLowerCase());
    const call = readReceiptCall(receipt);
    assert.deepEqual(call, {method:op.method,args:op.args});
    const id: string = op.method === 'create_bounty' ? readCreatedId(receipt) : op.args[0];
    const record = byId.get(id);
    assert.ok(record);
    assert.equal(record.bounty_id, id);
    assert.equal(op.readback.bounty_id, id);
    if (op.method === 'create_bounty') {
      assert.equal(op.readback.status, 'ESCROWED');
      assert.equal(op.readback.verifications, 0);
      registered.add(id);
    }
    if (op.method === 'verify_deliverable') {
      assert.equal(record.status, expected[id]);
      assert.equal(record.verifications, 1);
      assert.deepEqual(record, op.readback);
      assert.equal(record.injection_detected, op === journal.operations['audit-injection']);
      const weighted = Math.floor((55 * record.dim_spec + 20 * record.dim_code + 15 * record.dim_security + 10 * record.dim_docs) / 100);
      assert.equal(record.overall_score,weighted);
      for (const [url, digest, line, excerpt] of [[record.deliverable_url, record.evidence_sha256, record.evidence_line, record.evidence_excerpt], [record.reference_url, record.reference_sha256, record.reference_line, record.reference_excerpt]]) {
        if (!url) continue;
        const remote = await fetch(url);
        assert.equal(remote.status, 200);
        const bytes = new Uint8Array(await remote.arrayBuffer());
        assert.equal(sha256(bytes), digest);
        assert.ok(Number.isInteger(line) && line > 0);
        assert.equal(new TextDecoder().decode(bytes).split(/\r?\n/)[line-1].trim().slice(0,160),excerpt);
      }
      verified.add(id);
    } else if (expected[id] === 'ESCROWED') {
      assert.equal(record.status, 'ESCROWED');
      assert.equal(record.verifications, 0);
      verified.add(id);
    }
    console.log(id, op.method, op.hash, record.status);
}
assert.deepEqual([...registered].sort(), Object.keys(expected).sort());
assert.deepEqual([...verified].sort(), Object.keys(expected).sort());
assert.deepEqual(Object.values(expected).sort(), ['ESCROWED','REJECTED','REJECTED','RELEASED','REVISION_NEEDED']);
console.log('Deployment, source, receipts, calldata, evidence hashes and latest-final states verified.');
