import test from "node:test";
import assert from "node:assert/strict";
import { assertSafeObjectKey, assertSafeObjectKeySegment, storageConfigFromEnvironment } from "../dist/index.js";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("object keys reject traversal and absolute paths",()=>{
  for(const key of ["../escape","a/../../escape","/absolute","a\\b","a//b"]) {
    assert.throws(()=>assertSafeObjectKey(key));
  }
  assert.equal(assertSafeObjectKey("workspaces/w1/package.json"),"workspaces/w1/package.json");
});

test("release-like key segments are bounded and safe",()=>{
  assert.equal(assertSafeObjectKeySegment("1.2.3"),"1.2.3");
  assert.throws(()=>assertSafeObjectKeySegment("../escape"));
  assert.throws(()=>assertSafeObjectKeySegment("/absolute"));
  assert.throws(()=>assertSafeObjectKeySegment("release%2Fescape"));
});

test("production secret-file credentials are loaded without exposing file contents",()=>{
  const dir=mkdtempSync(join(tmpdir(),"foundry-storage-test-"));
  const accessPath=join(dir,"access");
  const secretPath=join(dir,"secret");
  const previous={...process.env};
  try {
    writeFileSync(accessPath,"file-access\n");
    writeFileSync(secretPath,"file-secret\n");
    delete process.env.OBJECT_STORAGE_ACCESS_KEY;
    delete process.env.OBJECT_STORAGE_SECRET_KEY;
    process.env.OBJECT_STORAGE_ACCESS_KEY_FILE=accessPath;
    process.env.OBJECT_STORAGE_SECRET_KEY_FILE=secretPath;
    process.env.OBJECT_STORAGE_BUCKET="qualification-bucket";
    const config=storageConfigFromEnvironment();
    assert.equal(config.accessKeyId,"file-access");
    assert.equal(config.secretAccessKey,"file-secret");
  } finally {
    for(const key of Object.keys(process.env)) if(!(key in previous)) delete process.env[key];
    for(const [key,value] of Object.entries(previous)) process.env[key]=value;
    rmSync(dir,{recursive:true,force:true});
  }
});
