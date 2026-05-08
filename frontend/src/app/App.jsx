import './App.css'
import { Editor } from '@monaco-editor/react'
import { MonacoBinding } from "y-monaco"  //A specific Yjs binding that connects the Monaco Editor instance to a Yjs document, 
// making the editor collaborative.
//yjs-  Used to synchronize state between different clients (users) in real-time, allowing for collaborative editing and other shared interactions.

import { useRef, useMemo, useState, useEffect } from "react"
import * as Y from "yjs"
import { SocketIOProvider } from "y-socket.io" //A provider that connects a Yjs document to a Socket.IO server, enabling real-time synchronization of the document across multiple clients.


function App() {
  const editToRef = useRef(null)
  const [username, setUsername] = useState(() => {
    return new URLSearchParams(window.location.search).get("username") || ""
  }
  )
  const [users, setUsers] = useState([])


  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText("monaco"), [ydoc])

  const handleMount = (editor) => {
    editToRef.current = editor


    new MonacoBinding(
      yText,
      editToRef.current.getModel(),
      new Set([editToRef.current]),
    )

  }

  const handleJoin = (e) => {
    e.preventDefault()
    setUsername(e.target.username.value)
    window.history.pushState({}, "", "username=" + e.target.username.value)
  }

  useEffect(() => {
    if (username) {
      const provider = new SocketIOProvider("/", "monaco", ydoc, { autoConnect: true })

      provider.awareness.setLocalStateField("user", { username })
      provider.awareness.on("change", () => {
        const states = Array.from(provider.awareness.getStates().values())
        setUsers(states.filter(state => state.user && state.user.username).map(state => state.user))
      })

      function handleBeforeUnload() {
        provider.awareness.setLocalStateField("user", null)
      }

      window.addEventListener("beforeunload", handleBeforeUnload)

      return () => {
        monacoBinding.destroy()
        provider.disconnect()
        window.removeEventListener("beforeunload", handleBeforeUnload)
      }
    }
  }, [username]
  )

  if (!username) {
    return (
      <main
        className="h-screen w-full bg-gray-950 flex gap-4 p-4 items-center justify-center" >



        <form
          onSubmit={handleJoin}
          className=" flex flex-col  gap-4">
          <input
            type="text"
            name="username"
            placeholder="Enter your username"
            className="p-2 rounded-lg bg-gray-800 text-white"
          />
          <button
            type="submit"
            className="p-2 rounded-lg bg-amber-50 text-gray-950 font-bold">
            Join
          </button>
        </form>
      </main>
    )
  }

  return (
    <main
      className="h-screen w-full bg-gray-950 flex gap-4 p-4">
      <aside
        className="h-full w-1/4 bg-amber-50 rounded-lg">
        <h2 className="text-2xl font-bold border-b border-gray-300 p-4">Users</h2>
        <ul className="p-4">
          {users.map((user, index) => (
            <li key={index} className="p-2 bg-gray-800 text-white rounded mb-2">{user.username}</li>
          ))}
        </ul>

      </aside>
      <section
        className="h-full w-3/4 bg-gray-700 rounded-lg">
        <Editor
          height="100%"
          language="javascript"
          theme="vs-dark"
          defaultValue="// Enter your code here"
          onMount={handleMount}
        />
      </section>
    </main>
  )
}

export default App
