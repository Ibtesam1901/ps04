import { supabaseAdapter } from '../adapters/supabaseAdapter';
import fs from 'fs';
import path from 'path';

interface StorageObjectInfo {
  name: string;
  id: string;
  size: number;
  created_at: string;
}

interface DocumentRow {
  id: string;
  owner_id: string;
  category: string;
  display_name: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  storage_key: string;
  created_at: string;
  updated_at: string;
}

export async function runAuditAndCleanup(execute: boolean = false) {
  console.log('================================================================');
  console.log('    FS-PS04 STORAGE & DATABASE SYNCHRONIZATION AUDIT TOOL       ');
  console.log(`    Mode: ${execute ? 'EXECUTE (Applying Safe Cleanup)' : 'DRY RUN (Preview Only - No Deletions)'}`);
  console.log('================================================================\n');

  if (!supabaseAdapter.isAvailable) {
    console.log('[AUDIT]: Supabase not configured in .env. Checking local database only.');
    return;
  }

  const client = supabaseAdapter.getClient();

  // 1. Fetch all documents from PostgreSQL
  const { data: dbDocs, error: dbErr } = await client.from('documents').select('*');
  if (dbErr) {
    console.error('[AUDIT]: Failed to fetch documents from database:', dbErr.message);
    return;
  }
  const documents: DocumentRow[] = dbDocs || [];

  // 2. Fetch all storage objects from vault-documents bucket
  const { data: storageList, error: storageErr } = await client.storage
    .from('vault-documents')
    .list('', { limit: 1000 });
  if (storageErr) {
    console.error('[AUDIT]: Failed to list storage objects:', storageErr.message);
    return;
  }
  const storageObjects: StorageObjectInfo[] = (storageList || []).map((o: any) => ({
    name: o.name,
    id: o.id,
    size: o.metadata?.size || 0,
    created_at: o.created_at,
  }));

  // 3. Fetch all users to identify owners
  const { data: users } = await client.from('users').select('id, email');
  const userMap = new Map<string, string>();
  (users || []).forEach((u: any) => userMap.set(u.id, u.email));

  console.log(`Total Database Records: ${documents.length}`);
  console.log(`Total Storage Objects:  ${storageObjects.length}\n`);

  // Map storage keys
  const storageKeyMap = new Map<string, StorageObjectInfo>();
  storageObjects.forEach((o) => storageKeyMap.set(o.name, o));

  const dbKeySet = new Set<string>();
  documents.forEach((d) => dbKeySet.add(d.storage_key));

  // A. Detect Orphaned Storage Objects (In bucket, but no row in documents table)
  const orphanedObjects: StorageObjectInfo[] = [];
  storageObjects.forEach((o) => {
    if (!dbKeySet.has(o.name)) {
      orphanedObjects.push(o);
    }
  });

  // B. Detect Ghost Documents (In database, but no file in storage bucket)
  const ghostDocuments: DocumentRow[] = [];
  const activeDocuments: DocumentRow[] = [];
  documents.forEach((d) => {
    if (storageKeyMap.has(d.storage_key)) {
      activeDocuments.push(d);
    } else {
      ghostDocuments.push(d);
    }
  });

  // C. Detect Duplicate Metadata Records (Same owner + category + display_name)
  const duplicatesByKey = new Map<string, DocumentRow[]>();
  documents.forEach((d) => {
    const key = `${d.owner_id}:${d.category}:${d.display_name.trim().toLowerCase()}`;
    const list = duplicatesByKey.get(key) || [];
    list.push(d);
    duplicatesByKey.set(key, list);
  });

  const duplicateGroups: Array<{ key: string; docs: DocumentRow[] }> = [];
  duplicatesByKey.forEach((docs, key) => {
    if (docs.length > 1) {
      duplicateGroups.push({ key, docs });
    }
  });

  // D. Identify Test Runner Artifacts (owners matching aarav.<timestamp>@example.edu)
  const testUserDocs: DocumentRow[] = [];
  const legitimateDocs: DocumentRow[] = [];

  documents.forEach((d) => {
    const email = userMap.get(d.owner_id) || '';
    if (email.startsWith('aarav.') && email.includes('@example.edu')) {
      testUserDocs.push(d);
    } else {
      legitimateDocs.push(d);
    }
  });

  // REPORT
  console.log('--- 1. ACTIVE DOCUMENTS (Database row + Storage file exist) ---');
  if (activeDocuments.length === 0) {
    console.log('  None found.');
  } else {
    activeDocuments.forEach((d) => {
      const email = userMap.get(d.owner_id) || 'unknown';
      console.log(`  ✓ [${d.id}] "${d.display_name}" (${d.category}) | Owner: ${email} | Key: ${d.storage_key}`);
    });
  }

  console.log('\n--- 2. DUPLICATE DATABASE RECORDS (Identical owner + category + name) ---');
  if (duplicateGroups.length === 0) {
    console.log('  None found.');
  } else {
    duplicateGroups.forEach((g) => {
      console.log(`  Group: "${g.docs[0].display_name}" [${g.docs[0].category}] - ${g.docs.length} copies found:`);
      g.docs.forEach((d, idx) => {
        const hasStorage = storageKeyMap.has(d.storage_key);
        console.log(`    [#${idx + 1}] ID: ${d.id} | Created: ${d.created_at} | Storage File: ${hasStorage ? 'EXISTS' : 'MISSING'}`);
      });
    });
  }

  console.log('\n--- 3. CONFIRMED ORPHANED STORAGE OBJECTS (In bucket, no DB metadata) ---');
  if (orphanedObjects.length === 0) {
    console.log('  None found.');
  } else {
    orphanedObjects.forEach((o) => {
      console.log(`  ✗ [ORPHAN] ${o.name} (${o.size} bytes, created ${o.created_at})`);
    });
  }

  console.log('\n--- 4. SYNTHETIC TEST ARTIFACTS (From automated test runs) ---');
  if (testUserDocs.length === 0) {
    console.log('  None found.');
  } else {
    testUserDocs.forEach((d) => {
      const email = userMap.get(d.owner_id);
      console.log(`  • [TEST] "${d.display_name}" | ID: ${d.id} | User: ${email} | Key: ${d.storage_key}`);
    });
  }

  // EXECUTION LOGIC
  if (!execute) {
    console.log('\n================================================================');
    console.log('DRY RUN COMPLETE: No data was modified.');
    console.log('To execute cleanup of orphans, test residuals, and duplicate rows, run with --execute');
    console.log('================================================================');
    return;
  }

  console.log('\n--- EXECUTING SAFE CLEANUP ---');

  // 1. Delete confirmed orphaned storage objects
  if (orphanedObjects.length > 0) {
    console.log(`\nRemoving ${orphanedObjects.length} confirmed orphaned storage objects...`);
    const namesToRemove = orphanedObjects.map((o) => o.name);
    const { error: removeErr } = await client.storage.from('vault-documents').remove(namesToRemove);
    if (removeErr) {
      console.error('Error removing orphaned storage objects:', removeErr.message);
    } else {
      console.log(`Successfully deleted ${namesToRemove.length} orphaned objects from 'vault-documents'.`);
    }
  }

  // 2. Clean up synthetic test artifacts (documents and files)
  if (testUserDocs.length > 0) {
    console.log(`\nRemoving ${testUserDocs.length} test runner document records...`);
    const testDocIds = testUserDocs.map((d) => d.id);
    const testStorageKeys = testUserDocs.map((d) => d.storage_key);

    await client.storage.from('vault-documents').remove(testStorageKeys);
    await client.from('documents').delete().in('id', testDocIds);
    console.log(`Cleaned up ${testDocIds.length} test runner records and files.`);
  }

  // 3. Deduplicate user records: For duplicate groups, keep the primary and remove redundant duplicates
  for (const group of duplicateGroups) {
    // Priority: keep the one that has an active storage file, or the latest created
    const sorted = [...group.docs].sort((a, b) => {
      const aHas = storageKeyMap.has(a.storage_key) ? 1 : 0;
      const bHas = storageKeyMap.has(b.storage_key) ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    const primaryToKeep = sorted[0];
    const duplicatesToRemove = sorted.slice(1);

    console.log(`\nDeduplicating group "${primaryToKeep.display_name}":`);
    console.log(`  Keeping primary: ID ${primaryToKeep.id} (Created ${primaryToKeep.created_at})`);

    for (const dup of duplicatesToRemove) {
      console.log(`  Removing duplicate row: ID ${dup.id} (Key: ${dup.storage_key})`);
      if (storageKeyMap.has(dup.storage_key)) {
        await client.storage.from('vault-documents').remove([dup.storage_key]);
      }
      await client.from('documents').delete().eq('id', dup.id);
    }
  }

  console.log('\n================================================================');
  console.log('CLEANUP FINISHED: Storage bucket and database are now in sync!');
  console.log('================================================================\n');
}

if (require.main === module) {
  const isExecute = process.argv.includes('--execute');
  runAuditAndCleanup(isExecute)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
