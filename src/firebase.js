// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app'
import { getAnalytics } from 'firebase/analytics'
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth'
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  query,
  getDocs,
  where,
  updateDoc,
  arrayUnion,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore'
import { arrayRemove } from 'firebase/firestore'
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'

const firebaseConfig = {
  apiKey: 'AIzaSyBKDeWnSlqwsTHx5_j_6oT56ZbGLzkRCqo',
  authDomain: 'scho-87a93.firebaseapp.com',
  projectId: 'scho-87a93',
  storageBucket: 'scho-87a93.firebasestorage.app',
  messagingSenderId: '860166984407',
  appId: '1:860166984407:web:c1af85d3f156e55ec71692',
  measurementId: 'G-5NJW7WT27N',
}

const app = initializeApp(firebaseConfig)
const analytics = getAnalytics(app)

const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

export { auth, db }

export async function signUpWithEmail(email, password, extra = {}) {
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  const user = credential.user
  await createUserProfileIfNotExists(user.uid, { email, ...extra })
  return user
}

export async function signInWithEmail(email, password) {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const user = credential.user
    await setDoc(doc(db, 'users', user.uid), { lastLogin: new Date().toISOString() }, { merge: true })
    return user
  } catch (err) {
    console.error('signInWithEmail error', err.code, err.message)
    throw err
  }
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  // request calendar access
  provider.addScope('https://www.googleapis.com/auth/calendar.events')
  provider.addScope('https://www.googleapis.com/auth/calendar')
  const result = await signInWithPopup(auth, provider)
  const user = result.user
  const credential = GoogleAuthProvider.credentialFromResult(result)
  const accessToken = credential ? credential.accessToken : null
  // store user info into users collection (create or update)
  await setDoc(
    doc(db, 'users', user.uid),
    {
      email: user.email,
      name: user.displayName,
      photoURL: user.photoURL,
      provider: 'google',
      lastLogin: new Date().toISOString(),
    },
    { merge: true }
  )
  return { user, accessToken }
}

// helper to create an event on the user's primary calendar using a given OAuth token
export async function createCalendarEvent(accessToken, {
  summary,
  description = '',
  startDate, // YYYY-MM-DD or ISO
  endDate,   // YYYY-MM-DD or ISO
  attendees = [], // array of {email: string}
}) {
  if (!accessToken) throw new Error('No access token provided')
  const today = new Date().toISOString().split('T')[0]
  const event = {
    summary,
    description,
    start: { date: startDate || today },
    end: { date: endDate || today },
    attendees: attendees.length ? attendees : undefined,
  }
  const resp = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(event),
  })
  if (!resp.ok) {
    const text = await resp.text()
    const err = new Error(`Calendar API error ${resp.status}: ${text}`)
    // attach status so callers can make decisions
    err.status = resp.status
    throw err
  }
  return resp.json()
}

export async function signOutUser() {
  await signOut(auth)
}

export async function createUserProfileIfNotExists(uid, data = {}) {
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, { createdAt: new Date().toISOString(), ...data })
  }
  const updated = await getDoc(ref)
  return updated.exists() ? updated.data() : null
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? snap.data() : null
}

export async function getStudentByUid(uid) {
  const snap = await getDoc(doc(db, 'students', uid))
  return snap.exists() ? snap.data() : null
}

export async function findStudentByEmailGradeClass(email, grade, classNum) {
  const colRef = collection(db, 'students')
  const q = query(colRef, where('email', '==', email), where('grade', '==', grade), where('class', '==', classNum))
  const snaps = await getDocs(q)
  return snaps.docs.length ? { id: snaps.docs[0].id, ...snaps.docs[0].data() } : null
}

export async function addStudentRecord(uid, data = {}) {
  const ref = doc(db, 'students', uid)
  await setDoc(ref, { createdAt: new Date().toISOString(), ...data })
  const snap = await getDoc(ref)
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getTeacherByUid(uid) {
  const snap = await getDoc(doc(db, 'teachers', uid))
  return snap.exists() ? snap.data() : null
}

export async function findTeacherByEmail(email) {
  const colRef = collection(db, 'teachers')
  const q = query(colRef, where('email', '==', email))
  const snaps = await getDocs(q)
  return snaps.docs.length ? { id: snaps.docs[0].id, ...snaps.docs[0].data() } : null
}

export async function addTeacherRecord(uid, data = {}) {
  const ref = doc(db, 'teachers', uid)
  await setDoc(ref, { createdAt: new Date().toISOString(), ...data })
  const snap = await getDoc(ref)
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function addClassroom(teacherUid, data = {}) {
  const colRef = collection(db, 'classrooms')
  const docRef = await addDoc(colRef, { teacherId: teacherUid, ...data, createdAt: new Date().toISOString() })
  const snap = await getDoc(doc(db, 'classrooms', docRef.id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getClassroomsByTeacher(teacherUid) {
  const colRef = collection(db, 'classrooms')
  const q = query(colRef, where('teacherId', '==', teacherUid))
  const snaps = await getDocs(q)
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// delete a classroom along with its assignments & submissions
export async function deleteClassroom(classId) {
  if (!classId) throw new Error('classId required')
  // remove submissions for each assignment first
  const assCol = collection(db, `classrooms/${classId}/assignments`)
  const assSnaps = await getDocs(assCol)
  for (const assDoc of assSnaps.docs) {
    const subCol = collection(db, `classrooms/${classId}/assignments/${assDoc.id}/submissions`)
    const subSnaps = await getDocs(subCol)
    if (!subSnaps.empty) {
      const batch = writeBatch(db)
      subSnaps.forEach((s) => batch.delete(s.ref))
      await batch.commit()
    }
  }
  // delete assignments themselves
  if (!assSnaps.empty) {
    const batch2 = writeBatch(db)
    assSnaps.forEach((a) => batch2.delete(a.ref))
    await batch2.commit()
  }
  // finally delete the classroom doc
  await deleteDoc(doc(db, 'classrooms', classId))
}

export async function findClassroomByCode(code) {
  const colRef = collection(db, 'classrooms')
  const q = query(colRef, where('code', '==', code))
  const snaps = await getDocs(q)
  return snaps.docs.length ? { id: snaps.docs[0].id, ...snaps.docs[0].data() } : null
}

export async function joinClassroom(studentUid, code) {
  const room = await findClassroomByCode(code)
  if (!room) return null
  const ref = doc(db, 'classrooms', room.id)
  await updateDoc(ref, { members: arrayUnion(studentUid) })
  const updated = await getDoc(ref)
  return updated.exists() ? { id: updated.id, ...updated.data() } : null
}

export async function leaveClassroom(studentUid, classId) {
  const ref = doc(db, 'classrooms', classId)
  try {
    await updateDoc(ref, { members: arrayRemove(studentUid) })
    const updated = await getDoc(ref)
    return updated.exists() ? { id: updated.id, ...updated.data() } : null
  } catch (err) {
    console.error('leaveClassroom error', err)
    throw err
  }
}

export async function getClassroomsForStudent(studentUid) {
  const colRef = collection(db, 'classrooms')
  const q = query(colRef, where('members', 'array-contains', studentUid))
  const snaps = await getDocs(q)
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// Assignments: create/list/submit (simple metadata only)
export async function createAssignment(classId, data = {}) {
  const colRef = collection(db, `classrooms/${classId}/assignments`)
  const docRef = await addDoc(colRef, { ...data, createdAt: new Date().toISOString() })
  const snap = await getDoc(doc(db, `classrooms/${classId}/assignments`, docRef.id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function updateAssignment(classId, assignmentId, data = {}) {
  const ref = doc(db, `classrooms/${classId}/assignments`, assignmentId)
  await updateDoc(ref, data)
  const snap = await getDoc(ref)
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function listAssignmentsForClass(classId) {
  const colRef = collection(db, `classrooms/${classId}/assignments`)
  const q = query(colRef)
  const snaps = await getDocs(q)
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function submitAssignment(classId, assignmentId, studentUid, data = {}) {
  const ref = doc(db, `classrooms/${classId}/assignments/${assignmentId}/submissions`, studentUid)
  await setDoc(ref, { studentId: studentUid, ...data, submittedAt: new Date().toISOString() })
  const snap = await getDoc(ref)
  // after recording the submission, try to clear the calendar event if one exists
  try {
    const assRef = doc(db, `classrooms/${classId}/assignments`, assignmentId)
    const assSnap = await getDoc(assRef)
    if (assSnap.exists()) {
      const assData = assSnap.data()
      if (assData.calendarEventId && assData.teacherAccessToken) {
        // attempt deletion; the helper will ignore 404s
        await deleteCalendarEvent(assData.teacherAccessToken, assData.calendarEventId)
        // clear the metadata so we don\'t try again
        await updateDoc(assRef, { calendarEventId: null, teacherAccessToken: null })
      }
    }
  } catch (err) {
    // non‑fatal, just log so we can investigate later
    console.error('auto calendar deletion failed after submission', err)
  }
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function deleteCalendarEvent(accessToken, eventId) {
  if (!accessToken || !eventId) return null
  const resp = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!resp.ok && resp.status !== 404) {
    const text = await resp.text()
    console.error('calendar delete error', resp.status, text)
    throw new Error(`Calendar delete failed ${resp.status}`)
  }
  return true
}

// Upload a file to Firebase Storage and create/update the submission record with the file URL.
export async function uploadSubmissionFile(classId, assignmentId, studentUid, file) {
  if (!file) throw new Error('No file provided')
  const path = `submissions/${classId}/${assignmentId}/${studentUid}/${encodeURIComponent(file.name)}`
  const ref = storageRef(storage, path)
  const snap = await uploadBytes(ref, file)
  const url = await getDownloadURL(ref)
  // include file metadata in submission record
  return await submitAssignment(classId, assignmentId, studentUid, {
    link: url,
    fileName: file.name,
    fileType: file.type || null,
    fileSize: file.size || null,
  })
}

export async function getSubmission(classId, assignmentId, studentUid) {
  const ref = doc(db, `classrooms/${classId}/assignments/${assignmentId}/submissions`, studentUid)
  const snap = await getDoc(ref)
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function listSubmissionsForAssignment(classId, assignmentId) {
  const colRef = collection(db, `classrooms/${classId}/assignments/${assignmentId}/submissions`)
  const q = query(colRef)
  const snaps = await getDocs(q)
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function markSubmissionChecked(classId, assignmentId, studentUid, checked = true) {
  const ref = doc(db, `classrooms/${classId}/assignments/${assignmentId}/submissions`, studentUid)
  try {
    await updateDoc(ref, { checked })
    const snap = await getDoc(ref)
    return snap.exists() ? { id: snap.id, ...snap.data() } : null
  } catch (err) {
    console.error('markSubmissionChecked error', err)
    throw err
  }
}

export async function getClassroomById(classId) {
  const snap = await getDoc(doc(db, 'classrooms', classId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getClassroomMembers(classId) {
  const room = await getClassroomById(classId)
  if (!room || !room.members || room.members.length === 0) return []
  const results = []
  for (const uid of room.members) {
    const sSnap = await getDoc(doc(db, 'students', uid))
    if (sSnap.exists()) results.push({ id: sSnap.id, ...sSnap.data() })
    else results.push({ id: uid, name: null, email: null })
  }
  return results
}

export async function addItemForUser(uid, collectionName, item) {
  const colRef = collection(db, `users/${uid}/${collectionName}`)
  const docRef = await addDoc(colRef, { ...item, createdAt: new Date().toISOString() })
  return docRef.id
}

export async function getItemsForUser(uid, collectionName) {
  const colRef = collection(db, `users/${uid}/${collectionName}`)
  const q = query(colRef)
  const snaps = await getDocs(q)
  return snaps.docs.map((d) => ({ id: d.id, ...d.data() }))
}