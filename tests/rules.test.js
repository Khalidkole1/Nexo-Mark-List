const { test, before, after, beforeEach } = require('node:test');
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc, deleteDoc } = require('firebase/firestore');

let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-tasklane', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const as = uid => env.authenticatedContext(uid).firestore();
const task = (o = {}) => ({ listId: 'l1', title: 'Buy milk', completed: false, due: '2026-12-31', order: 1, ...o });
const taskRef = (db, uid, id = 't1') => doc(db, 'users', uid, 'tasks', id);
const listRef = (db, uid, id = 'l1') => doc(db, 'users', uid, 'lists', id);

test('owner can create, read, complete, edit and delete a task', async () => {
  const db = as('alice');
  await assertSucceeds(setDoc(taskRef(db, 'alice'), task()));
  await assertSucceeds(getDoc(taskRef(db, 'alice')));
  await assertSucceeds(updateDoc(taskRef(db, 'alice'), { completed: true }));
  await assertSucceeds(updateDoc(taskRef(db, 'alice'), { title: 'Buy oat milk', due: '2027-01-02' }));
  await assertSucceeds(deleteDoc(taskRef(db, 'alice')));
});
test('owner can create and rename a list', async () => {
  const db = as('alice');
  await assertSucceeds(setDoc(listRef(db, 'alice'), { name: 'Work' }));
  await assertSucceeds(updateDoc(listRef(db, 'alice'), { name: 'Home' }));
});
test('another signed-in user cannot read or write my data', async () => {
  await env.withSecurityRulesDisabled(async c => { await setDoc(taskRef(c.firestore(), 'alice'), task()); });
  const bob = as('bob');
  await assertFails(getDoc(taskRef(bob, 'alice')));
  await assertFails(setDoc(taskRef(bob, 'alice', 't2'), task()));
  await assertFails(deleteDoc(taskRef(bob, 'alice')));
});
test('signed-out users are denied', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(taskRef(db, 'alice')));
  await assertFails(setDoc(taskRef(db, 'alice'), task()));
});
test('invalid task data is rejected', async () => {
  const db = as('alice');
  await assertFails(setDoc(taskRef(db, 'alice'), task({ title: '' })));
  await assertFails(setDoc(taskRef(db, 'alice'), task({ title: 'x'.repeat(121) })));
  await assertFails(setDoc(taskRef(db, 'alice'), task({ completed: 'yes' })));
  await assertFails(setDoc(taskRef(db, 'alice'), { title: 'No list', completed: false }));
});
test('list name length is validated', async () => {
  await assertFails(setDoc(listRef(as('alice'), 'alice'), { name: 'x'.repeat(61) }));
});
test('paths outside users/{uid} are denied', async () => {
  await assertFails(setDoc(doc(as('alice'), 'other', 'x'), { a: 1 }));
});

/* ---------- list sharing ---------- */
const ctx = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
const A = () => ctx('alice', 'alice@x.com'), B = () => ctx('bob', 'bob@x.com');
const shareRef = (db, em = 'bob@x.com') => doc(db, 'shares', 'l1__' + em);
const invite = (o = {}) => ({ ownerUid: 'alice', listId: 'l1', listName: 'Work', ownerName: 'Alice', ownerEmail: 'alice@x.com', memberEmail: 'bob@x.com', role: 'view', status: 'pending', ...o });
async function seed(share) {
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(listRef(db, 'alice'), { name: 'Work' }); await setDoc(taskRef(db, 'alice'), task());
    if (share) await setDoc(shareRef(db), invite(share));
  });
}
const aliceTask = (db, id = 't1') => taskRef(db, 'alice', id);

test('owner can share a list; others cannot share lists they do not own', async () => {
  await seed();
  await assertSucceeds(setDoc(shareRef(A()), invite()));
  await assertFails(setDoc(shareRef(B(), 'carol@x.com'), invite({ ownerUid: 'bob', memberEmail: 'carol@x.com' })));
  await assertFails(setDoc(shareRef(B(), 'carol@x.com'), invite({ memberEmail: 'carol@x.com' })));
});
test('invitee can accept, but not change the role while accepting; strangers cannot accept', async () => {
  await seed(invite());
  await assertFails(updateDoc(shareRef(ctx('eve', 'eve@x.com')), { status: 'accepted' }));
  await assertFails(updateDoc(shareRef(B()), { status: 'accepted', role: 'edit' }));
  await assertSucceeds(updateDoc(shareRef(B()), { status: 'accepted' }));
});
test('a pending invitation gives no access', async () => {
  await seed({});
  await assertFails(getDoc(aliceTask(B())));
  await assertFails(getDoc(listRef(B(), 'alice')));
});
test('view-only member can read but not modify', async () => {
  await seed({ status: 'accepted', role: 'view' });
  await assertSucceeds(getDoc(aliceTask(B()))); await assertSucceeds(getDoc(listRef(B(), 'alice')));
  await assertFails(setDoc(aliceTask(B(), 't2'), task()));
  await assertFails(updateDoc(aliceTask(B()), { completed: true }));
  await assertFails(deleteDoc(aliceTask(B())));
  await assertFails(updateDoc(listRef(B(), 'alice'), { name: 'Hacked' }));
});
test('edit member can add, edit, complete, reorder and delete tasks but not manage the list', async () => {
  await seed({ status: 'accepted', role: 'edit' });
  await assertSucceeds(setDoc(aliceTask(B(), 't2'), task()));
  await assertSucceeds(updateDoc(aliceTask(B()), { title: 'Edited' }));
  await assertSucceeds(updateDoc(aliceTask(B()), { completed: true }));
  await assertSucceeds(updateDoc(aliceTask(B()), { order: 5 }));
  await assertSucceeds(deleteDoc(aliceTask(B())));
  await assertFails(setDoc(aliceTask(B(), 't3'), task({ listId: 'other' })));
  await assertFails(updateDoc(listRef(B(), 'alice'), { name: 'Renamed' }));
  await assertFails(deleteDoc(listRef(B(), 'alice')));
});
test('owner can change permissions; members cannot change their own', async () => {
  await seed({ status: 'accepted', role: 'view' });
  await assertFails(updateDoc(shareRef(B()), { role: 'edit' }));
  await assertSucceeds(updateDoc(shareRef(A()), { role: 'edit' }));
  await assertSucceeds(updateDoc(aliceTask(B()), { completed: true }));
  await assertSucceeds(updateDoc(shareRef(A()), { role: 'view' }));
  await assertFails(updateDoc(aliceTask(B()), { completed: false }));
});
test('revoking access removes it immediately', async () => {
  await seed({ status: 'accepted', role: 'edit' });
  await assertFails(deleteDoc(shareRef(ctx('eve', 'eve@x.com'))));
  await assertSucceeds(deleteDoc(shareRef(A())));
  await assertFails(getDoc(aliceTask(B()))); await assertFails(setDoc(aliceTask(B(), 't2'), task()));
});
test('a member can leave a shared list', async () => {
  await seed({ status: 'accepted' });
  await assertSucceeds(deleteDoc(shareRef(B())));
});
test('uninvited users and unverified emails are denied', async () => {
  await seed({ status: 'accepted', role: 'edit' });
  const eve = ctx('eve', 'eve@x.com');
  await assertFails(getDoc(aliceTask(eve))); await assertFails(getDoc(listRef(eve, 'alice'))); await assertFails(getDoc(shareRef(eve)));
  const fakeBob = ctx('mallory', 'bob@x.com', false);
  await assertFails(getDoc(aliceTask(fakeBob))); await assertFails(updateDoc(aliceTask(fakeBob), { completed: true }));
  await assertFails(getDoc(aliceTask(env.unauthenticatedContext().firestore())));
});

/* ---------- advanced task fields ---------- */
test('priority, tags, subtasks and recurrence fields are accepted when valid', async () => {
  const db = as('alice');
  await assertSucceeds(setDoc(taskRef(db, 'alice'), task({ priority: 'urgent', category: 'Work', tags: ['a', 'b'], subtasks: [{ t: 'x', d: false }], repeat: 'weekly', notes: 'n' })));
});
test('invalid priority, too many tags/subtasks and unknown repeat are rejected', async () => {
  const db = as('alice');
  await assertFails(setDoc(taskRef(db, 'alice'), task({ priority: 'critical' })));
  await assertFails(setDoc(taskRef(db, 'alice'), task({ tags: Array(9).fill('t') })));
  await assertFails(setDoc(taskRef(db, 'alice'), task({ subtasks: Array(21).fill({ t: 'x', d: false }) })));
  await assertFails(setDoc(taskRef(db, 'alice'), task({ repeat: 'hourly' })));
});
