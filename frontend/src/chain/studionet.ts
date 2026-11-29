import {createClient,abi} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
import {TransactionHashVariant,transactionsStatusNumberToName} from 'genlayer-js/types';
export const CHAIN_ID=61999;
export const RPC='https://studio.genlayer.com/api';
export type Client=ReturnType<typeof createClient>;
export type Provider=NonNullable<Parameters<typeof createClient>[0]>['provider'];
export type Address = `0x${string}`;
export type TxHash = `0x${string}`;
function fail(code: string, message: string, hash?: TxHash): never {
  throw new Error([code, message, hash].filter(Boolean).join(': '));
}
const obj=(v: unknown): Record<string,unknown>=>v instanceof Map?Object.fromEntries(v):v!==null&&typeof v==='object'?v as Record<string,unknown>:{};
const lower=(v:unknown)=>typeof v==='string'?v.toLowerCase():'';
export function readClient():Client{return createClient({chain:studionet,endpoint:RPC})}
export async function assertNetwork(client:Client):Promise<void>{
  if(studionet.id!==CHAIN_ID || await client.getChainId()!==CHAIN_ID)fail('WRONG_NETWORK','Stable Studionet 61999 required');
}
/** Stable Studio is free; fail closed if the RPC starts quoting a fee. */
export async function assertZeroCost(client:Client):Promise<void>{
  await assertNetwork(client);
  const gasPrice = await client.request({method:'eth_gasPrice'});
  if(BigInt(gasPrice as string)!==0n)fail('REJECTED','Network requires payment; no transaction sent');
}
export function guardedProvider(provider:NonNullable<Provider>,signer:Address):NonNullable<Provider>{
  return new Proxy(provider, {get(target,property){
    if(property==='request')return async (request:Parameters<typeof provider.request>[0])=>{
      if(['eth_sendTransaction','eth_signTransaction','personal_sign','eth_signTypedData_v4'].includes(request.method)){
        if(Number(await target.request({method:'eth_chainId'}))!==CHAIN_ID)fail('WRONG_NETWORK','Wallet moved off Stable Studionet');
        const tx=(request.params as Record<string,unknown>[]|undefined)?.[0];
        if(request.method==='eth_sendTransaction' && (!tx || BigInt(String(tx.value??0))>10n**18n || BigInt(String(tx.gasPrice??-1))!==0n))fail('REJECTED','Only capped StudioNet test GEN fees with zero gas price are permitted');
        const accounts=await target.request({method:'eth_accounts'}) as string[];
        if(lower(accounts[0])!==lower(signer))fail('SIGNER_CHANGED','Wallet account changed before signing');
      }
      return target.request(request);
    };
    const value=Reflect.get(target,property);return typeof value==='function'?value.bind(target):value;
  }});
}
export async function verifySource(client:Client,contract:Address,expectedSha256:string):Promise<string>{
  await assertNetwork(client);
  if(!/^0x[0-9a-fA-F]{40}$/.test(contract)||/^0x0{40}$/i.test(contract))fail('NOT_DEPLOYED','No deployed contract configured');
  if(!/^[0-9a-f]{64}$/.test(expectedSha256))fail('SOURCE_MISMATCH','Missing release source hash');
  const code=await client.getContractCode(contract);
  // SDK 1.1.8 returns contract source as text. Do not normalize line endings or trim.
  const bytes=new TextEncoder().encode(code);
  const actual=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
  if(actual!==expectedSha256)fail('SOURCE_MISMATCH','Deployed bytes differ from this release');
  return actual;
}
export function receiptStatus(raw:unknown):string{
  const r=obj(raw),named=r.statusName,value=r.status;
  const mapped=transactionsStatusNumberToName[String(value) as keyof typeof transactionsStatusNumberToName];
  if(typeof named==='string'&&mapped&&named!==mapped)fail('UNVERIFIED_RECEIPT','Conflicting receipt statuses');
  return typeof named==='string'?named:mapped??String(value);
}
export function checkFinalReceipt(raw:unknown,hash:TxHash):void{
  const r=obj(raw);
  if(receiptStatus(r)!=='FINALIZED')fail('UNVERIFIED_RECEIPT','Receipt is not FINALIZED',hash);
  if(lower(r.hash??r.txId)!==lower(hash))fail('UNVERIFIED_RECEIPT','Receipt hash differs',hash);
  const consensus = obj(r.consensus_data);
  const leaders = Array.isArray(consensus.leader_receipt) ? consensus.leader_receipt.map(obj).filter(row => row.mode === "leader") : [];
  const leader = leaders.at(-1);
  if (leader?.execution_result !== "SUCCESS" ||
      (r.txExecutionResultName !== undefined && r.txExecutionResultName !== "FINISHED_WITH_RETURN")) {
    fail("TX_FAILED", "Successful executor receipt missing", hash);
  }
  if ((r.result_name ?? r.resultName) !== "MAJORITY_AGREE") {
    fail("CONSENSUS_FAILED", "Majority agreement missing", hash);
  }
  if (r.leader_only !== false || r.execution_mode !== "NORMAL") {
    fail("UNVERIFIED_RECEIPT", "Full consensus missing", hash);
  }
}
export function readCreatedId(raw: unknown): string {
  const r = obj(raw);
  const decoded = obj(r.txDataDecoded);
  const leaders = obj(r.consensus_data).leader_receipt;
  const leader = Array.isArray(leaders) ? leaders.map(obj).filter(x => x.mode === 'leader').at(-1) : undefined;
  const returnData = obj(leader?.result);
  const bytes = returnData.raw;
  const value = typeof bytes === 'string' && returnData.status === 'return'
    ? abi.calldata.decode(Uint8Array.from(atob(bytes), c => c.charCodeAt(0)).slice(1))
    : decoded.returnValue;
  if (typeof value !== 'string' || !/^PRISM-\d{3}$/.test(value)) {
    throw new Error('Finalized receipt did not contain a milestone ID');
  }
  return value;
}

export async function studioFees(client: Client, signer: Address) {
  await assertZeroCost(client);
  const config = await client.request({ method: "sim_getFeeConfig", params: [] });
  const floor = BigInt(obj(obj(config).policy).genvmStartBudgetFloor as string);
  const estimate = await client.estimateTransactionFees({
    leaderTimeunitsAllocation: 125n,
    validatorTimeunitsAllocation: 250n,
    executionBudgetPerRound: floor * 8n,
    rotations: [0n],
  });
  if (estimate.feeValue > 10n ** 18n) throw new Error("Test GEN fee exceeds the limit for this operation.");
  if (await client.getBalance({address: signer}) < estimate.feeValue) {
    throw new Error("Insufficient StudioNet test GEN. Use the Studio faucet and try again.");
  }
  return {distribution: estimate.distribution, feeValue: estimate.feeValue};
}

/** Studio's GenVM ABI encodes the method under the empty map key. */
export function readReceiptCall(raw: unknown): {method: string; args: unknown[]} {
  const receipt = obj(raw);
  const encoded = obj(obj(receipt.data).calldata).base64;
  if (typeof encoded !== "string") throw new Error("Missing Studio receipt calldata");
  const call = obj(abi.calldata.decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))));
  const method = call[""] ?? call.method;
  if (typeof method !== "string" || !Array.isArray(call.args)) throw new Error("Malformed Studio receipt calldata");
  return {method, args: call.args};
}
