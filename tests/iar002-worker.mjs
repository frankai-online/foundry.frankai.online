import {stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const raw=readFileSync(new URL('../apps/worker/src/index.ts',import.meta.url),'utf8')
const source=stripTypeScriptTypes(raw.slice(raw.indexOf('async function finishOperationalJob'),raw.indexOf('console.log(`agent-foundry-worker started')))
const job={id:'j',lock_token:'t',payload:{artifactObjectId:'obj'},attempts:2,max_attempts:2,job_type:'BACKUP_VERIFY'}
const stored={id:'obj',key:'key',sha256:'hash',byteSize:10}
for (const owned of [false,true]){
 const calls=[]
 const client={query:async(sql,args)=>{
   calls.push(sql)
   if(sql.includes('UPDATE operational_jobs')){
     assert.match(sql,/AND locked_by=\$\d AND lock_token=\$\d/)
     assert.deepEqual(args.slice(-3),['j','w','t'])
     return {rowCount:Number(owned)}
   }
   return {rowCount:1}
 }}
 const [finish,processJob]=Function('transaction','workerId',source+';return [finishOperationalJob,processOperationalJob]')(fn=>fn(client),'w')
 await finish(job,stored)
 assert.equal(calls.length,owned?3:1)
 calls.length=0
 await processJob(job)
 assert.doesNotMatch(calls[0],/COMPLETED/)
 assert.equal(calls.length,owned?3:1)
}
console.log('PASS synthetic ownership, audit suppression and backup failure routing')
