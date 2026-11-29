/** Read-only verification of the hashes copied from the online app. */
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {abi} from 'genlayer-js';
import {TransactionHashVariant,type TransactionHash} from 'genlayer-js/types';
import {checkFinalReceipt, readClient, readCreatedId} from '../frontend/src/chain/studionet.js';

const [createHash,auditHash] = process.argv.slice(2) as TransactionHash[];
for (const hash of [createHash,auditHash]) assert.match(hash,/^0x[0-9a-f]{64}$/);
const deployment = JSON.parse(await readFile('deployment.json','utf8'));
const client = readClient();
const verify = async (hash: TransactionHash) => {
  const receipt = await client.getTransaction({hash});
  checkFinalReceipt(receipt, hash);
  assert.equal(receipt.to_address.toLowerCase(), deployment.address.toLowerCase());
  const encoded = receipt.data.calldata.base64;
  const decoded = abi.calldata.decode(Uint8Array.from(atob(encoded), char => char.charCodeAt(0)));
  const call = decoded instanceof Map ? Object.fromEntries(decoded) : decoded;
  return {receipt,call};
};
const registered = await verify(createHash);
const audited = await verify(auditHash);
const id = readCreatedId(registered.receipt);
assert.equal(registered.call.method,'create_bounty');
assert.equal(registered.call.args[0],'Browser verification · queue evidence');
assert.deepEqual(audited.call,{method:'verify_deliverable',args:[id]});
assert.equal(audited.receipt.from_address,registered.receipt.from_address);
const record = await client.readContract({address:deployment.address,functionName:'get_bounty',args:[id],transactionHashVariant:TransactionHashVariant.LATEST_FINAL});
assert.equal(record.bounty_id,id);
assert.equal(record.status,'RELEASED');
assert.equal(record.verifications,1);
const data = {origin:'https://gqzy1.github.io/prismflow-genlayer/',deployment, record,
  operations: [registered,audited].map(({receipt,call})=>({
    hash:receipt.hash, from:receipt.from_address, to:receipt.to_address,
    status:receipt.statusName, execution:receipt.txExecutionResultName, consensus:receipt.result_name, call,
  }))};
await writeFile('evidence/browser.json',JSON.stringify(data,null,2)+'\n');
console.log(id, record.status, 'verified two website-originated transactions');
