import React from 'react'
import {createRoot} from 'react-dom/client'
import {initializeApp} from 'firebase/app'
import {getAuth, signInWithEmailAndPassword} from 'firebase/auth'
import {getFirestore, doc, getDoc} from 'firebase/firestore'

const cfg: any = (window as any).__FIREBASE_CONFIG__
const app = initializeApp(cfg)
const auth = getAuth(app)
const db = getFirestore(app)

function App() {
  async function login() {
    const cred = await signInWithEmailAndPassword(auth, 'admin@example.com', 'password')
    const role = await getDoc(doc(db, 'roles', cred.user.uid))
    if (!role.exists || role.data().role !== 'admin') alert('Access denied')
  }
  return (
    <div style={{padding: 24}}>
      <h1>WinWay Admin</h1>
      <button onClick={login}>Login</button>
      <p>Only admins can access configuration.</p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
