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
assert.equal(manifest.address, journal.deployment.address);
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
assert.equal(sha256(await readFile('contracts/prismflow_escrow.py')), manifest.sourceSha256);
await verifySource(client, manifest.address, manifest.sourceSha256);
const deploy = await client.getTransaction({hash:manifest.deployTransaction});
checkFinalReceipt(deploy, manifest.deployTransaction);
assert.equal(deploy.data?.contract_address?.toLowerCase(), manifest.address.toLowerCase());
const expected = journal.expected as Record<string,string>;
const verified = new Set();
for (const op of Object.values(journal.operations) as any[]) {
    const receipt = await client.getTransaction({hash:op.hash});
    checkFinalReceipt(receipt, op.hash);
    assert.equal(receipt.from_address?.toLowerCase(), journal.signer.toLowerCase());
    assert.equal(receipt.to_address?.toLowerCase(), manifest.address.toLowerCase());
    const call = readReceiptCall(receipt);
    assert.deepEqual(call, {method:op.method,args:op.args});
    const id: string = op.method === 'create_bounty' ? readCreatedId(receipt) : op.args[0];
    const record = await client.readContract({address:manifest.address,functionName:'get_bounty',args:[id],transactionHashVariant:TransactionHashVariant.LATEST_FINAL});
    assert.equal(record.bounty_id, id);
    if (op.method === 'verify_deliverable') {
      assert.equal(record.status, expected[id]);
      assert.equal(record.verifications, 1);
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
assert.deepEqual([...verified].sort(), Object.keys(expected).sort());
assert.deepEqual(Object.values(expected).sort(), ['ESCROWED','REJECTED','REJECTED','RELEASED','REVISION_NEEDED']);
console.log('Deployment, source, receipts, calldata, evidence hashes and latest-final states verified.');
