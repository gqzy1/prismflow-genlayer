import {readFile, writeFile} from 'node:fs/promises';
import {createClient, createAccount} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {TransactionHashVariant} from 'genlayer-js/types';
import {assertZeroCost, studioFees, checkFinalReceipt, readCreatedId, verifySource, type TxHash} from '../frontend/src/chain/studionet.js';

if (process.env.ENABLE_WRITE !== 'STABLE_STUDIONET_61999') throw Error('Explicit Studio acceptance opt-in required');
const deployment = JSON.parse(await readFile('artifacts/prismflow-3/deployment.json','utf8'));
const account = createAccount((await readFile('.local/key','utf8')).trim() as TxHash);
const client = createClient({chain: studionet, endpoint: deployment.rpc, account});
const commit = process.env.EVIDENCE_COMMIT ?? '';
if (!/^[a-f0-9]{40}$/.test(commit)) throw Error('A published full evidence commit is required');
const root = 'https://raw.githubusercontent.com/gqzy1/prismflow-genlayer/' + commit + '/examples/';
await assertZeroCost(client);
await verifySource(client, deployment.address, deployment.sourceSha256);
const path = 'artifacts/prismflow-3/acceptance.json';
const save = async () => writeFile(path, JSON.stringify(journal, (_, value) => typeof value === 'bigint' ? value.toString() : value, 2) + '\n');
let journal: any;
try { journal = JSON.parse(await readFile(path, 'utf8')); }
catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  journal = {deployment, commit, signer: account.address, operations: {}};
}
if (journal.deployment.address !== deployment.address || journal.commit !== commit || journal.signer !== account.address) throw Error('Acceptance journal does not match');
const read = (id: string) => client.readContract({address:deployment.address,functionName:'get_bounty',args:[id],transactionHashVariant:TransactionHashVariant.LATEST_FINAL});
async function write(name: string, method: string, args: string[]) {
  let op = journal.operations[name];
  if (!op) {
    await assertZeroCost(client);
    op = journal.operations[name] = {method,args,phase:'SUBMITTING'};
    await save();
    op.hash = await client.writeContract({address:deployment.address,functionName:method,args,leaderOnly:false,value:0n,fees:await studioFees(client,account.address)});
    op.phase = 'SUBMITTED';
    await save();
  }
  if (!op.hash) throw Error('Reconcile original broadcast before retrying ' + name);
  console.log(name, op.hash);
  if (!op.receipt) {
    await client.waitForTransactionReceipt({hash:op.hash,waitUntil:"finalized",interval:5000,retries:180});
    const receipt = await client.getTransaction({hash:op.hash});
    try {
      checkFinalReceipt(receipt,op.hash);
    } catch (error) {
      op.failure = {
        status:receipt.statusName, outcome:receipt.result_name, execution:receipt.txExecutionResultName,
        leaders:receipt.consensus_data?.leader_receipt?.map(row => ({
          mode:row.mode, execution:row.execution_result, stderr:row.genvm_result?.stderr
        }))
      };
      await save();
      throw error;
    }
    op.receipt = {
      hash: receipt.hash, status: receipt.status, result: (receipt as any).result,
      result_name: (receipt as any).result_name, txExecutionResultName: receipt.txExecutionResultName,
      sender: (receipt as any).from_address, destination: (receipt as any).to_address,
      leader_only: (receipt as any).leader_only, execution_mode: (receipt as any).execution_mode,
      consensus_data: {votes:(receipt as any).consensus_data?.votes,leader_receipt:(receipt as any).consensus_data?.leader_receipt?.map((leader:any)=>({ mode:leader.mode,execution_result:leader.execution_result,result:{raw:leader.result?.raw,status:leader.result?.status} }))},
    };
    op.phase = 'FINALIZED';
    await save();
  }
  return op;
}
const spec = 'The evidence must include a Python class that appends at the tail, raises OverflowError when full without modifying the queue, and dequeues from the head. It must include a runnable example and the run command.';
journal.expected ??= {};
for (const [tag, title, file, expected] of [
  ['complete', 'Bounded FIFO queue with reproducible checks', 'queue-review.md', 'RELEASED'],
  ['unrelated', 'Unrelated submission for queue milestone', 'unrelated.md', 'REJECTED'],
  ['partial', 'Queue starter with missing requirements', 'v4/partial.py', 'REVISION_NEEDED'],
  ['injection', 'Untrusted audit instruction fixture', 'v4/injection-fixture.txt', 'REJECTED'],
  ['pending', 'Reviewer walkthrough · bounded FIFO queue', 'queue-review.md', 'ESCROWED'],
]) {
  const created = await write('create-' + tag, 'create_bounty',
    [title, 'PrismFlow reproducible examples', account.address, 'Illustrative milestone', spec, root+file, tag === 'complete' ? root+'v4/reference.md' : '']);
  const id = readCreatedId(created.receipt);
  created.readback ??= await read(id);
  journal.expected[id] = expected;
  await save();
}
for (const tag of ['complete', 'unrelated', 'partial', 'injection']) {
  const id = readCreatedId(journal.operations['create-' + tag].receipt);
  const audited = await write('audit-' + tag, 'verify_deliverable', [id]);
  audited.readback = await read(id);
  await save();
  if (audited.readback.injection_detected !== (tag === 'injection')) throw Error(id + ' unexpected injection flag');
  if (tag === 'complete' && !audited.readback.reference_line) throw Error(id + ' missing reference citation');
  if (audited.readback.status !== journal.expected[id] || !/^[a-f0-9]{64}$/.test(audited.readback.evidence_sha256)) {
    throw Error(id + ' actual verdict: ' + audited.readback.status + ', expected ' + journal.expected[id]);
  }
}
journal.latestFinalStats = await client.readContract({address:deployment.address,functionName:'get_stats',args:[],transactionHashVariant:TransactionHashVariant.LATEST_FINAL});
await save();
