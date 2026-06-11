function ConfirmationModal({
  title,
  titleId,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  loading = false,
  isLoading,
  loadingText,
  danger = false,
  children,
}) {
  const isBusy = isLoading ?? loading
  const confirmClassName = danger
    ? 'action-button danger'
    : 'action-button primary'

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId}>{title}</h2>
        <p>{message}</p>
        {children}
        <div className="modal-actions">
          <button
            type="button"
            className={confirmClassName}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy && loadingText ? loadingText : confirmText}
          </button>
          <button
            type="button"
            className="action-button secondary"
            onClick={onCancel}
            disabled={isBusy}
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmationModal
