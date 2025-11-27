import { useState } from 'react'
import FileUpload from './components/FileUpload'
import './index.css'

function App() {
  return (
    <>
      <h1>Large File Upload</h1>
      <div className="card">
        <p>Upload files larger than 5MB</p>
        <FileUpload />
      </div>
    </>
  )
}

export default App
