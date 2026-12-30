import test, { before } from "node:test";
import assert from "node:assert/strict";

const databaseUrl=process.env.DATABASE_URL;
const fixtureEmail="production-claims-fixture@example.com";
const apsSha="a".repeat(64);
const sourceSha="b".repeat(64);
const releaseSha="c".repeat(64);
const packageContent='{"fixture": true}';

async function ensureSyntheticPackage() {
  if(!databaseUrl) return;
  const {Client}=await import("pg");
  const client=new Client({connectionString:databaseUrl});
  await client.connect();
  try {
    const existing=await client.query(
      "SELECT id FROM release_package_records WHERE idempotency_key=$1",
      ["production-claims-fixture-package"],
    );
    if(existing.rowCount) return;

    await client.query("BEGIN");
    const user=(await client.query(
      `INSERT INTO app_users(email,display_name,password_hash)
       VALUES ($1,'Production Claims Fixture','qualification-only')
       ON CONFLICT (email) DO UPDATE SET display_name=EXCLUDED.display_name
       RETURNING id`,
      [fixtureEmail],
    )).rows[0];

    const workspace=(await client.query(
      `INSERT INTO workspaces(slug,name)
       VALUES ('production-claims-fixture','Production Claims Fixture')
       ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name
       RETURNING id`,
    )).rows[0];

    await client.query(
      `INSERT INTO workspace_memberships(workspace_id,user_id,role)
       VALUES ($1,$2,'OWNER')
       ON CONFLICT (workspace_id,user_id) DO NOTHING`,
      [workspace.id,user.id],
    );

    const project=(await client.query(
      `INSERT INTO projects(workspace_id,slug,name)
       VALUES ($1,'default','Production Claims Fixture')
       ON CONFLICT (workspace_id,slug) DO UPDATE SET name=EXCLUDED.name
       RETURNING id`,
      [workspace.id],
    )).rows[0];

    const agent=(await client.query(
      `INSERT INTO agents(registry_id,slug,name,class)
       VALUES ('AGR-PRODUCTION-CLAIMS-FIXTURE','production-claims-fixture','Production Claims Fixture','qualification')
       ON CONFLICT (registry_id) DO UPDATE SET name=EXCLUDED.name
       RETURNING id`,
    )).rows[0];

    const version=(await client.query(
      `INSERT INTO agent_versions(agent_id,version,status,aps_version)
       VALUES ($1,'0.0.1','DRAFT','qualification')
       ON CONFLICT (agent_id,version) DO UPDATE SET aps_version=EXCLUDED.aps_version
       RETURNING id`,
      [agent.id],
    )).rows[0];

    await client.query(
      `INSERT INTO aps_specifications(agent_version_id,document,sha256)
       VALUES ($1,'{"fixture":true}'::jsonb,$2)
       ON CONFLICT (agent_version_id) DO NOTHING`,
      [version.id,apsSha],
    );

    const source=(await client.query(
      `INSERT INTO source_artifacts(
         source_type,title,sha256,rights_status,project_id,created_by_user_id,content_text
       ) VALUES ('PROMPT','Production Claims Fixture',$1,'VERIFIED',$2,$3,'fixture')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [sourceSha,project.id,user.id],
    )).rows[0];

    const transformation=(await client.query(
      `INSERT INTO promptforge_transformations(
         project_id,source_artifact_id,agent_version_id,requested_name,requested_class,
         status,configuration,record,source_sha256,candidate_sha256,created_by_user_id,validation_status
       ) VALUES ($1,$2,$3,'Production Claims Fixture','qualification','REQUIRES_REVIEW',
         '{}'::jsonb,'{}'::jsonb,$4,$5,$6,'PASS')
       RETURNING id`,
      [project.id,source.id,version.id,sourceSha,apsSha,user.id],
    )).rows[0];

    await client.query(
      `INSERT INTO semantic_reviews(
         transformation_id,agent_version_id,candidate_sha256,reviewer_user_id,reviewer_role,decision,rationale
       ) VALUES ($1,$2,$3,$4,'OWNER','APPROVE','qualification fixture approval')`,
      [transformation.id,version.id,apsSha,user.id],
    );

    await client.query(
      `UPDATE lifecycle_readiness
       SET semantic_approval_status='APPROVED',evaluation_readiness_status='READY'
       WHERE agent_version_id=$1`,
      [version.id],
    );
    await client.query(
      "UPDATE agent_versions SET content_sha256=$1,status='CANDIDATE',promoted_at=now() WHERE id=$2",
      [apsSha,version.id],
    );

    const plan=(await client.query(
      `INSERT INTO evaluation_plans(
         agent_version_id,status,aggregate_outcome,created_by_user_id,started_at,completed_at
       ) VALUES ($1,'READY',NULL,$2,now(),NULL)
       RETURNING id`,
      [version.id,user.id],
    )).rows[0];

    await client.query("UPDATE agent_versions SET status='VALIDATED' WHERE id=$1",[version.id]);
    await client.query(
      `UPDATE evaluation_plans
       SET status='COMPLETED',aggregate_outcome='PASS',started_at=now(),completed_at=now()
       WHERE id=$1`,
      [plan.id],
    );
    await client.query("UPDATE agent_versions SET status='EVALUATED' WHERE id=$1",[version.id]);

    const readiness=(await client.query(
      `INSERT INTO certification_readiness_decisions(
         agent_version_id,evaluation_plan_id,reviewer_user_id,reviewer_role,
         decision,rationale,aggregate_outcome
       ) VALUES ($1,$2,$3,'OWNER','ELIGIBLE','qualification fixture readiness','PASS')
       RETURNING id`,
      [version.id,plan.id,user.id],
    )).rows[0];

    await client.query(
      `UPDATE lifecycle_readiness
       SET certification_readiness_status='ELIGIBLE',certification_status='ELIGIBLE'
       WHERE agent_version_id=$1`,
      [version.id],
    );

    const certification=(await client.query(
      `INSERT INTO certification_records(
         agent_version_id,evaluation_plan_id,readiness_decision_id,certifier_user_id,
         certifier_role,decision,rationale,evidence_bundle,canonical_aps_sha256,evaluation_aggregate
       ) VALUES ($1,$2,$3,$4,'OWNER','CERTIFY','qualification fixture certification',
         '{"evidence":["synthetic qualification fixture"]}'::jsonb,$5,'PASS')
       RETURNING id`,
      [version.id,plan.id,readiness.id,user.id,apsSha],
    )).rows[0];

    await client.query(
      `UPDATE lifecycle_readiness
       SET certification_decision_status='CERTIFIED',certification_status='CERTIFIED'
       WHERE agent_version_id=$1`,
      [version.id],
    );
    await client.query("UPDATE agent_versions SET status='CERTIFIED' WHERE id=$1",[version.id]);

    const approval=(await client.query(
      `INSERT INTO release_approval_records(
         agent_version_id,certification_record_id,approver_user_id,approver_role,
         decision,rationale,intended_distribution,rights_status
       ) VALUES ($1,$2,$3,'OWNER','APPROVE','qualification fixture release approval',
         'qualification','VERIFIED')
       RETURNING id`,
      [version.id,certification.id,user.id],
    )).rows[0];

    await client.query(
      `UPDATE lifecycle_readiness
       SET release_approval_status='APPROVED',release_status='ELIGIBLE'
       WHERE agent_version_id=$1`,
      [version.id],
    );

    const release=(await client.query(
      `INSERT INTO releases(agent_version_id,release_version,integrity_sha256)
       VALUES ($1,'0.0.1',$2)
       RETURNING id`,
      [version.id,releaseSha],
    )).rows[0];

    const packageSha=(await client.query(
      "SELECT encode(digest(convert_to($1,'UTF8'),'sha256'),'hex') AS sha",
      [packageContent],
    )).rows[0].sha;

    await client.query(
      `INSERT INTO release_package_records(
         agent_version_id,release_approval_id,release_id,package_sha256,package_location,
         idempotency_key,package_manifest,package_content,historical_content_available,created_by_user_id
       ) VALUES ($1,$2,$3,$4,'fixture://production-claims',$5,
         '{"fixture":true}'::jsonb,$6::jsonb,true,$7)`,
      [version.id,approval.id,release.id,packageSha,"production-claims-fixture-package",packageContent,user.id],
    );

    await client.query(
      `UPDATE lifecycle_readiness SET packaging_status='PACKAGED' WHERE agent_version_id=$1`,
      [version.id],
    );
    await client.query("COMMIT");
  } catch(error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

before(async()=>{ await ensureSyntheticPackage(); });

test("operational reclaim is fenced by a fresh lock token",{skip:!databaseUrl},async()=>{
  const {Client}=await import("pg");
  const client=new Client({connectionString:databaseUrl});
  await client.connect();
  try {
    const inserted=await client.query(`
      INSERT INTO operational_jobs(job_type,payload,status,attempts,max_attempts,locked_at,locked_by,lock_token)
      VALUES ('BACKUP_VERIFY','{}'::jsonb,'RUNNING',1,3,now()-interval '10 minutes','old-worker',gen_random_uuid())
      RETURNING id,lock_token`);
    const id=inserted.rows[0].id;
    const oldToken=inserted.rows[0].lock_token;
    const claim=await client.query(`
      WITH next AS (
        SELECT id FROM operational_jobs
        WHERE (status IN ('QUEUED','RETRY') AND available_at<=now())
           OR (status='RUNNING' AND locked_at < now()-($2::text||' seconds')::interval)
        FOR UPDATE SKIP LOCKED LIMIT 1
      )
      UPDATE operational_jobs j
      SET status='RUNNING',locked_at=now(),locked_by=$1,lock_token=gen_random_uuid(),attempts=j.attempts+1
      FROM next WHERE j.id=next.id
      RETURNING j.lock_token`,["new-worker","300"]);
    assert.equal(claim.rowCount,1);
    const newToken=claim.rows[0].lock_token;
    assert.notEqual(newToken,oldToken);
    const staleFinish=await client.query(
      "UPDATE operational_jobs SET status='COMPLETED' WHERE id=$1 AND locked_by=$2 AND lock_token=$3",
      [id,"old-worker",oldToken],
    );
    assert.equal(staleFinish.rowCount,0);
    const currentFinish=await client.query(
      "UPDATE operational_jobs SET status='COMPLETED',locked_at=NULL,locked_by=NULL,lock_token=NULL WHERE id=$1 AND locked_by=$2 AND lock_token=$3",
      [id,"new-worker",newToken],
    );
    assert.equal(currentFinish.rowCount,1);
    await client.query("DELETE FROM operational_jobs WHERE id=$1",[id]);
  } finally { await client.end(); }
});

test("registration effect claim rejects simultaneous different keys",{skip:!databaseUrl},async()=>{
  const {Client}=await import("pg");
  const a=new Client({connectionString:databaseUrl});
  const b=new Client({connectionString:databaseUrl});
  await Promise.all([a.connect(),b.connect()]);
  try {
    let pub=await a.query("SELECT id FROM publication_records ORDER BY published_at LIMIT 1");
    if(!pub.rowCount) {
      const packageRow=await a.query("SELECT id FROM release_package_records ORDER BY created_at LIMIT 1");
      const user=await a.query("SELECT id FROM app_users ORDER BY created_at LIMIT 1");
      pub=await a.query(
        `INSERT INTO publication_records(
           release_package_record_id,channel,published_by_user_id,idempotency_key,publication_payload,status
         ) VALUES ($1,'claim-test',$2,'claim-publication-key','{}'::jsonb,'PUBLISHED') RETURNING id`,
        [packageRow.rows[0].id,user.rows[0].id],
      );
    }
    const publicationId=pub.rows[0].id;
    await a.query("DELETE FROM frankai_registration_attempts WHERE publication_record_id=$1",[publicationId]);
    const results=await Promise.allSettled([
      a.query("INSERT INTO frankai_registration_attempts(publication_record_id,idempotency_key,request_payload) VALUES ($1,$2,'{}'::jsonb)",[publicationId,"concurrent-key-a"]),
      b.query("INSERT INTO frankai_registration_attempts(publication_record_id,idempotency_key,request_payload) VALUES ($1,$2,'{}'::jsonb)",[publicationId,"concurrent-key-b"]),
    ]);
    assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
    assert.equal(results.filter(x=>x.status==="rejected" && x.reason?.code==="23505").length,1);
    await a.query("DELETE FROM frankai_registration_attempts WHERE publication_record_id=$1",[publicationId]);
  } finally { await Promise.all([a.end(),b.end()]); }
});

test("new package inserts cannot self-declare unavailable historical content",{skip:!databaseUrl},async()=>{
  const {Client}=await import("pg");
  const client=new Client({connectionString:databaseUrl});
  await client.connect();
  try {
    const row=await client.query(`
      SELECT rp.agent_version_id,rp.release_approval_id,rp.release_id,rp.created_by_user_id
      FROM release_package_records rp ORDER BY rp.created_at LIMIT 1`);
    assert.equal(row.rowCount>0,true,"synthetic package required");
    await assert.rejects(
      client.query(`
        INSERT INTO release_package_records(
          agent_version_id,release_approval_id,release_id,package_sha256,package_location,
          idempotency_key,package_manifest,package_content,historical_content_available,created_by_user_id
        ) VALUES ($1,$2,$3,$4,'test://negative',$5,'{}'::jsonb,NULL,false,$6)`,
        [row.rows[0].agent_version_id,row.rows[0].release_approval_id,row.rows[0].release_id,
          "b".repeat(64),"negative-unavailable-key",row.rows[0].created_by_user_id],
      ),
      /historical_content_available=false is reserved/,
    );
  } finally { await client.end(); }
});
