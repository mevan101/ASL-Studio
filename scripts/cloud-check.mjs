// Checks firestore.rules in the Firebase emulator (needs Java):
// npx firebase-tools emulators:exec --project demo-asl "node scripts/cloud-check.mjs"
import assert from 'node:assert/strict'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, inMemoryPersistence, initializeAuth } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore/lite'

const person = async (name) => {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-asl' }, name)
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const uid = name === 'nobody' ? 'nobody' : (await createUserWithEmailAndPassword(auth, `${name}${Date.now()}@example.com`, 'long enough')).user.uid
  return { db, uid, page: (id = uid) => doc(db, 'learners', id) }
}
const no = (what, p) => assert.rejects(p, (e) => e.code === 'permission-denied', what)
const [ann, bob, nobody] = await Promise.all(['ann', 'bob', 'nobody'].map(person))
const good = () => ({ profile: '{}', at: serverTimestamp() })

await setDoc(ann.page(), good())
assert.equal((await getDoc(ann.page())).data().profile, '{}')
for (const x of [bob, nobody]) {
  await no('reading', getDoc(x.page(ann.uid)))
  await no('writing', setDoc(x.page(ann.uid), good()))
  await no('deleting', deleteDoc(x.page(ann.uid)))
  await no('listing', getDocs(collection(x.db, 'learners')))
  await no('elsewhere', setDoc(doc(x.db, 'other', 'x'), good()))
}
await no('listing', getDocs(collection(ann.db, 'learners')))
await no('extra fields', setDoc(ann.page(), { ...good(), admin: true }))
await no('missing fields', setDoc(ann.page(), { profile: '{}' }))
await no('wrong type', setDoc(ann.page(), { ...good(), profile: 5 }))
await no('too big', setDoc(ann.page(), { ...good(), profile: 'x'.repeat(200_000) }))
await no('own clock', setDoc(ann.page(), { profile: '{}', at: Timestamp.fromMillis(5) }))
await deleteDoc(ann.page())
console.log('Rules hold: only the owner gets in, and only with a page of the right shape.')
process.exit(0)
