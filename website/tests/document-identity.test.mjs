import test from 'node:test'
import assert from 'node:assert/strict'
import { readDocId } from '../src/lib/metadata.ts'
import { DOC_ALIASES, canonicalDocPath, docRoute } from '../src/lib/paths.ts'
import { displayIdOf } from '../src/types.ts'
import { emptyPersonal } from '../src/lib/personal.ts'
import { emptyStore, mergeRetiredCollection, parseStore, serializeStore, updatePersonalRecord, updateRecord, progressOf, personalOf } from '../src/lib/progress.ts'

test('display codes and immutable storage IDs must remain independent after numbering changes', () => {
  const header = '---\ndoc_id: PY-01\nread_date: null\nis_read: false\nmastery: null\n---\n'
  assert.equal(readDocId(header, 'BE-01'), 'PY-01')
  assert.equal(readDocId('---\nread_date: null\n---\n', 'CS-01'), 'CS-01')
  assert.throws(() => readDocId('---\ndoc_id: invalid\n---\n', 'BE-01'))
  assert.equal(displayIdOf({ id: 'BE-01', displayId: 'BE-05' }), 'BE-05')
  assert.equal(displayIdOf({ id: 'CS-01' }), 'CS-01')
  const old = { read_date: '2026-12-01', is_read: true, mastery: '熟悉' }
  const source = parseStore(JSON.stringify({ schema_version: 1, documents: { 'BE-01': old } }))
  assert.deepEqual(progressOf(source, 'BE-01'), old)
  assert.equal(progressOf(source, 'PY-01').is_read, false)
})

test('all legacy routes point directly at canonical new files', () => {
  assert.equal(Object.keys(DOC_ALIASES).length, 95)
  assert.equal(canonicalDocPath('docs/02-data/03-redis.md'), 'docs/02-data/05-key-value-storage-and-caching.md')
  assert.equal(canonicalDocPath('docs/03-data/02-postgresql.md'), 'docs/02-data/03-indexes-and-query-optimization.md')
  assert.equal(canonicalDocPath('docs/02-data/08-document-and-graph-databases.md'), 'docs/02-data/09-document-and-graph-databases.md')
  assert.equal(canonicalDocPath('docs/02-python/03-advanced-python.md'), 'docs/03-backend/01-programming-fundamentals.md')
  assert.equal(docRoute('docs/04-backend/01-api-design.md'), '/doc/03-backend/05-api-design.md')
  assert.equal(docRoute('docs/08-agent/09-multi-agent.md'), '/doc/07-agent/09-multi-agent.md')
  for (const [source,target] of Object.entries(DOC_ALIASES)) {
    assert.notEqual(source, target)
    assert.equal(canonicalDocPath(target), target)
  }
})

test('retired collections migrate non-destructively, preserve conflicts and reading state', () => {
  const date = '2026-12-01T00:00:00.000Z'
  const clip = {id:'old-clip',anchor:{quote:'old quote',prefix:'',suffix:'',start:0},color:'yellow',note:'legacy note',created_at:date}
  const retired = {...emptyPersonal(), favorite:true, favorite_at:date, note:'old', annotations:[clip], last_read:date, resume:{heading:'old',percent:70}, review_due:'2026-12-10', review_stage:3}
  const active = {...emptyPersonal(),note:'new',last_read:date,resume:{heading:'new',percent:10}}
  const progress = {read_date:'2026-12-01',is_read:true,mastery:'熟悉'}
  let store=updateRecord(emptyStore(),'PY-03',progressOf(emptyStore(),'PY-03'),progress)
  store=updatePersonalRecord(store,'PY-03',emptyPersonal(),retired)
  store=updatePersonalRecord(store,'PY-01',emptyPersonal(),active)
  const {patch,conflict}=mergeRetiredCollection(active,retired)
  assert.equal(conflict,true)
  assert.equal(patch.note,'new')
  assert.deepEqual(patch.annotations,[clip])
  assert.equal(patch.favorite,true)
  assert.equal(Object.hasOwn(patch,'resume'),false)
  const migrated=updatePersonalRecord(store,'PY-01',active,patch)
  assert.deepEqual(personalOf(migrated,'PY-03'),retired)
  assert.deepEqual(progressOf(migrated,'PY-03'),progress)
  assert.equal(progressOf(migrated,'PY-01').is_read,false)
  assert.deepEqual(personalOf(migrated,'PY-01').resume,active.resume)
  assert.equal(personalOf(migrated,'PY-01').review_due,null)
  assert.deepEqual(mergeRetiredCollection(personalOf(migrated,'PY-01'),retired).patch,patch)
  assert.deepEqual(parseStore(serializeStore(migrated)),migrated)
})
