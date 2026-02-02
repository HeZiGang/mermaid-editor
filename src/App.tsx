import { useState, useCallback, useEffect } from 'react'
import Editor from './components/Editor/Editor'
import Previewer from './components/Previewer/Previewer'
import ErrorPanel from './components/ErrorPanel/ErrorPanel'
import './App.css'

const DEFAULT_DIAGRAM = `graph TD
    A[Start] --> B{Is it working?}
    B -->|Yes| C[Great!]
    B -->|No| D[Debug]
    D --> B`

interface DiagramError {
  line: number
  column: number
  message: string
}

function parseMermaidError(errorMessage: string): DiagramError {
  const lineMatch = errorMessage.match(/line\s+(\d+)/i)
  const colMatch = errorMessage.match(/col\s+(\d+)/i)

  return {
    line: lineMatch ? parseInt(lineMatch[1], 10) : 1,
    column: colMatch ? parseInt(colMatch[1], 10) : 1,
    message: errorMessage || 'Syntax error in diagram'
  }
}

function App() {
  const [code, setCode] = useState(DEFAULT_DIAGRAM)
  const [error, setError] = useState<DiagramError | null>(null)
  const [isErrorVisible, setIsErrorVisible] = useState(false)
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('theme')
    return (savedTheme as 'dark' | 'light') || 'dark'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark')
  }, [])

  const handleCodeChange = useCallback((newCode: string, errorInfo?: DiagramError) => {
    setCode(newCode)
    if (errorInfo) {
      setError(errorInfo)
      setIsErrorVisible(true)
    }
  }, [])

  const handlePreviewerError = useCallback((errorMessage: string) => {
    const errorInfo = parseMermaidError(errorMessage)
    setError(errorInfo)
    setIsErrorVisible(true)
  }, [])

  const handleDismissError = useCallback(() => {
    setIsErrorVisible(false)
  }, [])

  return (
    <div className="app">
      <header className="header">
        <h1>Mermaid Editor</h1>
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5"/>
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>
      </header>
      <main className="main-content">
        <div className="editor-pane">
          <Editor code={code} onChange={handleCodeChange} errorLine={error?.line} theme={theme} />
          <ErrorPanel
            error={error}
            isVisible={isErrorVisible}
            onDismiss={handleDismissError}
          />
        </div>
        <div className="preview-pane">
          <Previewer code={code} onError={handlePreviewerError} theme={theme} />
        </div>
      </main>
    </div>
  )
}

export default App