function Modal({ title, description, onClose, children }) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            {description ? <p className="muted">{description}</p> : null}
          </div>
          <button className="modal-close" onClick={onClose} type="button">
            Close
          </button>
        </div>
        <div className="stack">{children}</div>
      </div>
    </div>
  )
}

export default Modal
