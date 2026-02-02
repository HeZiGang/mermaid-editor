interface ErrorPanelProps {
  error: { line: number; column: number; message: string } | null
  isVisible: boolean
  onDismiss: () => void
}

function ErrorPanel({ error, isVisible, onDismiss }: ErrorPanelProps) {
  if (!isVisible) {
    return null
  }

  return (
    <div className="error-panel">
      <div className="error-header">
        <span className="error-title">Syntax Error</span>
        <button className="dismiss-button" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
      {error && (
        <div className="error-content">
          <p className="error-location">Line {error.line}, Column {error.column}</p>
          <p className="error-message">{error.message}</p>
        </div>
      )}
    </div>
  )
}

export default ErrorPanel