import { useRef, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import type { Monaco } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'

interface EditorProps {
  code: string
  onChange: (code: string, error?: { line: number; column: number; message: string }) => void
  errorLine?: number
  theme?: 'dark' | 'light'
}

function configureMonaco(monaco: Monaco) {
  monaco.languages.register({ id: 'mermaid' })
  monaco.languages.setMonarchTokensProvider('mermaid', {
    defaultToken: '',
    tokenPostfix: '.mermaid',

    keywords: [
      'graph', 'flowchart', 'stateDiagram', 'stateDiagram-v2',
      'sequenceDiagram', 'classDiagram', 'classDiagram-v2',
      'gantt', 'pie', 'journey', 'mindmap', 'er', 'timeline',
      'TD', 'BT', 'LR', 'RL', 'TB', 'subgraph', 'end', 'style',
      'linkStyle', 'classStyle', 'direction', 'break', 'par',
      'rect', 'circle', 'diamond', 'hexagon', 'inv-diamond',
      'trapezoid', 'inv-trapezoid', 'stadium', 'subroutine',
      'cylindrical', 'rhombus', 'double-circle', 'double-octagon',
      'cloud', 'box', 'start', 'stop', 'terminator'
    ],

    operators: [
      '-->', '---', '->', '-', '==>', '===', '..>', '..|>', '-->|'
    ],

    tokenizer: {
      root: [
        [/@?[a-zA-Z][\w$]*/, { cases: { '@keywords': 'keyword', '@default': 'identifier' } }],
        [/\[\[.*?\]\]/, 'string.link'],
        [/".*?"/, 'string'],
        [/\/\/.*$/, 'comment'],
        [/[{}()]/, 'delimiter.bracket'],
        [/-->|->|==>|<--|<=|<==/, 'operator'],
        [/[0-9]+/, 'number'],
      ]
    }
  })

  monaco.languages.registerCompletionItemProvider('mermaid', {
    provideCompletionItems: () => {
      const suggestions = [
        {
          label: 'graph',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: 'graph TD',
          documentation: 'Create a directed graph'
        },
        {
          label: 'subgraph',
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: 'subgraph ${1:name}\n  $0\nend',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create a subgraph'
        },
        {
          label: 'style',
          kind: monaco.languages.CompletionItemKind.Function,
          insertText: 'style ${1:nodeId} fill:#f9f,stroke:#333,stroke-width:2px',
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Apply style to a node'
        }
      ]
      return { suggestions }
    }
  })
}

function EditorComponent({ code, onChange, errorLine, theme = 'dark' }: EditorProps) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)

  const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs'

  const handleEditorDidMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco
    configureMonaco(monaco)
  }

  const handleEditorChange = (value: string | undefined) => {
    const currentCode = value || ''
    onChange(currentCode)
  }

  useEffect(() => {
    if (editorRef.current && errorLine) {
      editorRef.current.revealLineInCenter(errorLine)
      const decorations = editorRef.current.deltaDecorations(
        [],
        [{
          range: new monacoRef.current!.Range(errorLine, 1, errorLine, 1),
          options: {
            isWholeLine: true,
            glyphMarginClassName: 'error-glyph',
            glyphMarginHoverMessage: { value: 'Syntax error' }
          }
        }]
      )
      return () => {
        editorRef.current?.deltaDecorations(decorations, [])
      }
    }
  }, [errorLine])

  return (
    <div className="editor-container">
      <Editor
        height="100%"
        defaultLanguage="mermaid"
        language="mermaid"
        value={code}
        onMount={handleEditorDidMount}
        onChange={handleEditorChange}
        theme={monacoTheme}
        options={{
          minimap: { enabled: false },
          wordWrap: 'on',
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
          fontSize: 14,
          tabSize: 2,
          insertSpaces: true
        }}
      />
    </div>
  )
}

export default EditorComponent